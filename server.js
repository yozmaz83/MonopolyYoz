const express = require('express'), http = require('http'), path = require('path'), crypto = require('crypto');
const { Server } = require('socket.io');
const S = require('./board');

const app = express();
// Three.js отдаётся из node_modules (npm install ставит версию из package.json)
const T3 = path.join(__dirname, 'node_modules', 'three');
app.use('/vendor/three', express.static(path.join(T3, 'build'), { maxAge: '1d' }));
app.use('/vendor/three-addons', express.static(path.join(T3, 'examples', 'jsm'), { maxAge: '1d' }));
app.use('/data', express.static(path.join(__dirname, 'data'), { maxAge: 0 }));
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_, r) => r.send('ok'));
const srv = http.createServer(app), io = new Server(srv);

const rooms = {};
const id = () => crypto.randomBytes(12).toString('hex');
const d6 = () => crypto.randomInt(1, 7);
const clean = s => String(s || '').replace(/[<>]/g, '').trim().slice(0, 16);
const HP = new Set(['brown', 'lb', 'pk', 'or', 'rd', 'yl', 'gn', 'db']);
const SZ = {}; S.forEach(s => SZ[s[1]] = (SZ[s[1]] || 0) + 1);
const COL = ['#c4301f', '#26468c', '#eebd2a', '#4a8f3c', '#7b4fa0', '#e07b1f', '#2f8f9a', '#2a1b10'];
const LAST = S.length - 1;
const CH = [['Студия выплачивает дивиденды $50', 50], ['Штраф за превышение скорости $15', -15], ['Пройдите на СТАРТ', 'go'], ['Отправляйтесь в тюрьму', 'jail'], [`Пройдите на «${S[LAST][0]}»`, LAST], ['Вернитесь на 3 клетки назад', 'b3']];
const CC = [['Ошибка кассира в вашу пользу. Получите $200', 200], ['Плата за лечение $50', -50], ['Пройдите на СТАРТ', 'go'], ['Отправляйтесь в тюрьму', 'jail'], ['Наступил срок вклада. Получите $100', 100], ['Оплатите больничные расходы $100', -100]];

const cur = r => r.pl[r.turn];
const log = (r, t) => { r.log.push(t); r.ln = (r.ln || 0) + 1; if (r.log.length > 40) r.log.shift(); };
const newCode = () => { let c; do c = crypto.randomBytes(3).toString('hex').toUpperCase(); while (rooms[c]); return c; };
const owned = (r, t, o) => Object.keys(r.owner).filter(i => S[i][1] === t && r.owner[i] === o).length;

function pub(r) {
  return {
    code: r.code, started: r.started, host: r.host, turn: r.started ? cur(r).id : null, phase: r.phase,
    dice: r.dice, ev: r.ev || null, owner: r.owner, winner: r.winner, log: r.log, chat: r.chat,
    pl: r.pl.map(p => ({ id: p.id, name: p.name, c: p.c, pos: p.pos, money: p.money, jail: p.jail, out: p.out, on: p.on,
      n: Object.values(r.owner).filter(o => o === p.id).length }))
  };
}
const push = r => { r.t = Date.now(); io.to(r.code).emit('state', pub(r)); };

function move(r, p, n) { if (p.pos + n >= 40) { p.money += 200; log(r, `${p.name} проходит СТАРТ (+$200)`); } p.pos = (p.pos + n) % 40; }
function jail(r, p) { p.pos = 10; p.jail = 1; r.again = false; log(r, `${p.name} отправляется в тюрьму`); }

function pay(r, p, amt, to) {
  if (p.money >= amt) { p.money -= amt; if (to) to.money += amt; return true; }
  log(r, `${p.name} банкрот: не хватает $${amt}`);
  if (to) to.money += p.money;
  p.money = 0; p.out = true;
  for (const i in r.owner) if (r.owner[i] === p.id) { if (to) r.owner[i] = to.id; else delete r.owner[i]; }
  const alive = r.pl.filter(x => !x.out);
  if (alive.length === 1) { r.winner = alive[0].id; r.phase = 'over'; log(r, `${alive[0].name} побеждает в игре!`); }
  return false;
}

function land(r, p) {
  const s = S[p.pos], t = s[1]; r.pending = null;
  if (HP.has(t) || t === 'rr' || t === 'ut') {
    const o = r.owner[p.pos];
    if (o === undefined) { r.pending = p.pos; log(r, `${p.name} попадает на «${s[0]}» ($${s[2]})`); }
    else if (o !== p.id) {
      const ow = r.pl.find(x => x.id === o); let rent;
      if (t === 'rr') rent = 25 * 2 ** (owned(r, 'rr', o) - 1);
      else if (t === 'ut') rent = (r.dice[0] + r.dice[1]) * (owned(r, 'ut', o) === 2 ? 10 : 4);
      else { rent = +s[3]; if (owned(r, t, o) === SZ[t]) rent *= 2; }
      log(r, `${p.name} платит ренту $${rent} игроку ${ow.name} («${s[0]}»)`);
      pay(r, p, rent, ow);
    }
  } else if (t === 'tax') { log(r, `${p.name} платит налог $${s[2]} («${s[0]}»)`); pay(r, p, +s[2], null); }
  else if (t === 'gj') jail(r, p);
  else if (t === 'cc' || t === 'ch') {
    const deck = t === 'cc' ? CC : CH, [txt, e] = deck[crypto.randomInt(deck.length)];
    log(r, `${p.name} берёт карту: ${txt}`);
    if (e === LAST) { p.pos = LAST; land(r, p); }
    else if (typeof e === 'number' && e > 0) p.money += e;
    else if (typeof e === 'number') pay(r, p, -e, null);
    else if (e === 'go') { p.pos = 0; p.money += 200; }
    else if (e === 'jail') jail(r, p);
    else if (e === 'b3') { p.pos = (p.pos + 37) % 40; land(r, p); }
  }
}

function next(r) {
  r.dbl = 0; r.again = false; r.pending = null;
  do r.turn = (r.turn + 1) % r.pl.length; while (cur(r).out);
  r.phase = 'roll'; log(r, `Ходит ${cur(r).name}`);
}
function fin(r) {
  if (r.phase === 'over') return;
  const p = cur(r);
  if (p.out) return next(r);
  r.phase = r.pending != null ? 'buy' : (r.again ? 'roll' : 'end');
}

const A = {
  roll(r, p) {
    if (r.phase !== 'roll') return;
    const a = d6(), b = d6(), dbl = a === b; r.dice = [a, b]; r.again = false;
    if (p.jail) {
      if (dbl) { p.jail = 0; log(r, `${p.name}: дубль — выход из тюрьмы`); }
      else if (p.jail >= 3) { log(r, `${p.name} платит $50 и выходит из тюрьмы`); p.jail = 0; if (!pay(r, p, 50, null)) return fin(r); }
      else { p.jail++; log(r, `${p.name} ${a}+${b} — остаётся в тюрьме`); r.phase = 'end'; return; }
      move(r, p, a + b); land(r, p); return fin(r);
    }
    r.dbl = dbl ? r.dbl + 1 : 0;
    if (r.dbl === 3) { log(r, `${p.name}: три дубля подряд`); jail(r, p); r.phase = 'end'; return; }
    log(r, `${p.name}: выпало ${a}+${b}`);
    move(r, p, a + b); land(r, p);
    r.again = dbl && !p.jail && !p.out; fin(r);
  },
  buy(r, p) {
    if (r.phase !== 'buy') return;
    const i = r.pending, pr = +S[i][2]; if (p.money < pr) return;
    p.money -= pr; r.owner[i] = p.id; log(r, `${p.name} покупает «${S[i][0]}» за $${pr}`);
    r.pending = null; r.phase = r.again ? 'roll' : 'end';
  },
  pass(r, p) {
    if (r.phase !== 'buy') return;
    log(r, `${p.name} отказывается от «${S[r.pending][0]}»`); r.pending = null; r.phase = r.again ? 'roll' : 'end';
  },
  jailpay(r, p) {
    if (r.phase !== 'roll' || !p.jail || p.money < 50) return;
    p.money -= 50; p.jail = 0; log(r, `${p.name} платит $50 и выходит из тюрьмы`);
  },
  end(r) { if (r.phase === 'end') next(r); }
};

io.on('connection', sock => {
  const reply = (cb, o) => typeof cb === 'function' && cb(o);
  const mk = (r, name) => {
    const p = { id: id(), secret: id(), name: clean(name) || 'Игрок', c: COL[r.pl.length], pos: 0, money: 1500, jail: 0, out: false, on: false, lc: 0 };
    r.pl.push(p); return p;
  };
  const enter = (r, p) => { sock.join(r.code); sock.data = { code: r.code, pid: p.id }; p.on = true; push(r); };
  const ctx = () => { const r = rooms[sock.data && sock.data.code]; return r ? [r, r.pl.find(p => p.id === sock.data.pid)] : []; };

  sock.on('create', ({ name } = {}, cb) => {
    const r = { code: newCode(), started: false, pl: [], owner: {}, log: [], chat: [], turn: 0, phase: 'lobby', dice: [0, 0], dbl: 0, again: false, pending: null, winner: null };
    rooms[r.code] = r; const p = mk(r, name); r.host = p.id; enter(r, p);
    reply(cb, { ok: 1, code: r.code, pid: p.id, secret: p.secret });
  });
  sock.on('join', ({ code, name } = {}, cb) => {
    const r = rooms[String(code || '').toUpperCase()];
    if (!r) return reply(cb, { err: 'Комната не найдена' });
    if (r.started) return reply(cb, { err: 'Игра уже началась' });
    if (r.pl.length >= 8) return reply(cb, { err: 'Комната заполнена' });
    const p = mk(r, name); enter(r, p);
    reply(cb, { ok: 1, code: r.code, pid: p.id, secret: p.secret });
  });
  sock.on('resume', ({ code, pid, secret } = {}, cb) => {
    const r = rooms[code], p = r && r.pl.find(x => x.id === pid && x.secret === secret);
    if (!p) return reply(cb, { err: 'Сессия истекла' });
    enter(r, p); reply(cb, { ok: 1 });
  });
  sock.on('start', () => {
    const [r, p] = ctx();
    if (!r || r.started || !p || r.host !== p.id || r.pl.length < 2) return;
    r.started = true; r.turn = 0; r.phase = 'roll'; log(r, `Игра началась — первым ходит ${cur(r).name}`); push(r);
  });
  sock.on('act', ({ type } = {}) => {
    const [r, p] = ctx();
    if (!r || !p || !r.started || r.phase === 'over' || cur(r).id !== p.id || !Object.hasOwn(A, type)) return;
    const l0 = r.ln || 0; A[type](r, p);
    if (type === 'roll' && (r.ln || 0) > l0) r.ev = { n: (r.ev ? r.ev.n : 0) + 1, pid: p.id, pos: p.pos, lines: r.log.slice(-(r.ln - l0)).filter(x => !x.startsWith('Ходит ')) };
    push(r);
  });
  sock.on('chat', ({ text } = {}) => {
    const [r, p] = ctx(); const t = String(text || '').replace(/[<>]/g, '').trim().slice(0, 200);
    if (!r || !p || !t || Date.now() - p.lc < 1000) return;
    p.lc = Date.now(); r.chat.push({ n: p.name, c: p.c, t }); if (r.chat.length > 40) r.chat.shift(); push(r);
  });
  sock.on('disconnect', () => { const [r, p] = ctx(); if (p) { p.on = false; push(r); } });
});

setInterval(() => { for (const c in rooms) if (!rooms[c].pl.some(p => p.on) && Date.now() - rooms[c].t > 6 * 3600e3) delete rooms[c]; }, 600e3);
srv.listen(process.env.PORT || 3000, '0.0.0.0', () => console.log('YOZMAZ MONOPOLY on', process.env.PORT || 3000));
