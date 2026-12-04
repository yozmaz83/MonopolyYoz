// Сценарий двух игроков через настоящий server.js. Express/Socket.IO подменены в памяти,
// поэтому тест идёт без сети; игровая логика, события и payload — настоящие.
const Module = require('module'), crypto = require('crypto'), assert = require('assert');
const queue = []; const realInt = crypto.randomInt;
crypto.randomInt = (a, b) => (queue.length ? queue.shift() : realInt(a, b));
const handlers = { conn: null }, rooms = {}; const socks = [];
class FakeIO { constructor() { this.hold = null; } on(ev, f) { handlers.conn = f; }
  to(code) { return { emit: (ev, d) => (rooms[code] || []).forEach(s => s.got.push([ev, JSON.parse(JSON.stringify(d))])) }; } }
const fakeExpress = () => ({ use() {}, get() {} }); fakeExpress.static = () => 0;
const orig = Module._load;
Module._load = function (req, ...a) {
  if (req === 'express') return fakeExpress;
  if (req === 'socket.io') return { Server: FakeIO };
  if (req === 'http') return { createServer: () => ({ listen() {} }) };
  return orig.call(this, req, ...a);
};
const origSI = global.setInterval; global.setInterval = () => 0;
require('../server.js'); Module._load = orig; global.setInterval = origSI;

function client() {
  const h = {}, s = { got: [], data: {}, join(c) { (rooms[c] = rooms[c] || []).includes(s) || rooms[c].push(s); }, on(ev, f) { h[ev] = f; } };
  handlers.conn(s); socks.push(s);
  s.call = (ev, p) => { let r; h[ev](p, x => (r = x)); return r; };
  s.send = (ev, p) => h[ev](p);
  s.state = () => { for (let i = s.got.length - 1; i >= 0; i--) if (s.got[i][0] === 'state') return s.got[i][1]; };
  s.drop = () => h.disconnect();
  return s;
}
const S = require('../board');
const A = client(), B = client();
const ra = A.call('create', { name: 'Анна' }); assert(ra.ok && ra.code && ra.pid && ra.secret, 'создание комнаты');
assert.strictEqual(B.call('join', { code: 'ZZZZZZ', name: 'x' }).err, 'Комната не найдена');
const rb = B.call('join', { code: ra.code.toLowerCase(), name: 'Борис' }); assert(rb.ok, 'вход по коду (регистр не важен)');
A.send('act', { type: 'roll' }); assert.strictEqual(A.state().started, false, 'до старта броски игнорируются');
B.send('start'); assert.strictEqual(B.state().started, false, 'старт только у хозяина');
A.send('start'); let st = A.state(); assert(st.started && st.phase === 'roll' && st.turn === ra.pid, 'матч начался');
const money = id => A.state().pl.find(p => p.id === id).money, pos = id => A.state().pl.find(p => p.id === id).pos;
const roll = (cl, a, b, ...extra) => { queue.push(a, b, ...extra); cl.send('act', { type: 'roll' }); };
const act = (cl, t) => cl.send('act', { type: t });
let ok = 0; const check = (c, m) => { assert(c, m); ok++; console.log('  ✓', m); };

B.send('act', { type: 'roll' }); check(A.state().turn === ra.pid && A.state().dice[0] === 0, 'чужой ход игнорируется');
roll(A, 1, 2); st = A.state(); check(pos(ra.pid) === 3 && st.phase === 'buy', 'бросок 1+2: свободная клетка → фаза покупки');
act(A, 'buy'); check(A.state().owner[3] === ra.pid && money(ra.pid) === 1440, 'покупка «' + S[3][0] + '» за $60');
act(A, 'end'); check(A.state().turn === rb.pid, 'ход перешёл ко второму игроку');
roll(B, 1, 2); check(pos(rb.pid) === 3 && money(rb.pid) === 1496 && money(ra.pid) === 1444, 'аренда $4 чужой клетке без полного набора');
act(B, 'end');
roll(A, 2, 2, 0); check(pos(ra.pid) === 7 && A.state().phase === 'roll' && money(ra.pid) === 1494, 'дубль + «Шанс» (+$50), право на повторный бросок');
roll(A, 1, 1); check(pos(ra.pid) === 9 && A.state().phase === 'buy', 'второй дубль: свободная клетка');
act(A, 'pass'); check(!(9 in A.state().owner) && A.state().phase === 'roll', 'отказ от покупки, бросок после дубля сохраняется');
roll(A, 3, 4); check(pos(ra.pid) === 16, 'обычный бросок 3+4'); act(A, 'pass'); act(A, 'end');
roll(B, 1, 3, 3); check(pos(rb.pid) === 10, 'карта «В тюрьму» отправляет на клетку 10');
check(pos(rb.pid) === 10 && A.state().pl[1].jail === 1, 'игрок в тюрьме'); act(B, 'end');
roll(A, 1, 2); act(A, 'pass'); act(A, 'end');
roll(B, 1, 2); check(pos(rb.pid) === 10 && A.state().pl[1].jail === 2, 'без дубля остаётся в тюрьме'); act(B, 'end');
roll(A, 1, 2); act(A, 'pass'); act(A, 'end');
const m0 = money(rb.pid); act(B, 'jailpay'); check(money(rb.pid) === m0 - 50 && A.state().pl[1].jail === 0, 'выход из тюрьмы за $50');
roll(B, 3, 3); check(pos(rb.pid) === 16 && A.state().phase === 'buy', 'после выхода — обычный ход'); act(B, 'pass'); check(A.state().phase === 'roll', 'дубль даёт новый бросок после отказа'); roll(B, 1, 2); act(B, 'pass'); act(B, 'end');
// переподключение
B.drop(); check(A.state().pl[1].on === false, 'отключение отмечено');
const B2 = client(); check(B2.call('resume', { code: ra.code, pid: rb.pid, secret: 'bad' }).err === 'Сессия истекла', 'неверный секрет отклонён');
check(B2.call('resume', { code: ra.code, pid: rb.pid, secret: rb.secret }).ok && A.state().pl[1].on, 'возобновление сессии по секрету');
// чат
B2.send('chat', { text: 'Привет <b>' }); check(A.state().chat.at(-1).t === 'Привет b' && A.state().chat.at(-1).n === 'Борис', 'чат очищает < >');
// партия до конца: ходит «бот» (первый покупает всё, второй отказывается) со случайными кубиками
let turns = 0; const c = { [ra.pid]: A, [rb.pid]: B2 };
while (A.state().phase !== 'over' && turns++ < 20000) {
  const s = A.state(), cl = c[s.turn];
  if (s.phase === 'roll') cl.send('act', { type: 'roll' });
  else if (s.phase === 'buy') cl.send('act', { type: s.turn === ra.pid && s.pl[0].money >= +S[s.pl[0].pos][2] ? 'buy' : 'pass' });
  else cl.send('act', { type: 'end' });
}
st = A.state(); check(st.phase === 'over' && st.winner, 'партия дошла до банкротства и победы за ' + turns + ' действий');
const loser = st.pl.find(p => p.out); check(loser && loser.money === 0 && st.winner !== loser.id, 'банкрот обнулён, победитель другой');
act(c[st.winner], 'roll'); check(A.state().phase === 'over', 'после победы действия игнорируются');
if (process.env.DBG) console.log(JSON.stringify(A.state().pl), A.state().log.slice(-8));
console.log('scenario.test: OK, проверок', ok); process.exit(0);
