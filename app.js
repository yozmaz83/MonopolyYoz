// YOZMAZ MONOPOLY — клиент. Сервер остаётся единственным источником правды; здесь только показ состояния и отправка действий.
import { emblemSVG, cellEmblem, cellColor, cellLabel } from './emblems.js';
import { buildRules } from './rules.js';
import { TOKEN_NAMES } from './tokens.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const sleep = t => new Promise(r => setTimeout(r, t));
const el = (tag, cls, txt, css) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (css) e.style.cssText = css; return e; };
const m = n => '$' + Number(n).toLocaleString('en-US');
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* приватный режим */ } }, del(k) { try { localStorage.removeItem(k); } catch (e) { /* ничего */ } } };
const wide = matchMedia('(min-width:900px),(orientation:landscape) and (max-height:520px)');

/* ---------- данные поля: единый источник data/board.json ---------- */
let D;
try {
  D = await (await fetch('/data/board.json', { cache: 'no-cache' })).json();
  const errs = window.BoardValidate ? window.BoardValidate(D) : [];
  if (errs.length) throw new Error(errs.join('; '));
} catch (e) {
  $('#lobby').replaceChildren(el('div', 'card', 'Не удалось загрузить данные поля: ' + e.message + '. Обновите страницу.'));
  throw e;
}
const S = D.cells.map(c => [c.name, c.type, c.price, c.rent]);
const isOwnable = t => !!D.groups[t] || t === 'rr' || t === 'ut';

/* ---------- настройки и профиль (только локально) ---------- */
const DEF = { motion: 'system', quality: 'auto', grain: true };
let settings = { ...DEF, ...store.get('yz.settings', {}) };
function applySettings() {
  document.body.classList.toggle('rm', settings.motion === 'reduce');
  document.body.classList.toggle('mo-full', settings.motion === 'full');
  document.body.classList.toggle('nograin', !settings.grain);
}
applySettings();
const reduceFlag = () => (settings.motion === 'reduce' ? true : settings.motion === 'full' ? false : undefined);
let started3D = false, wonShown = '';

function seg(root, title, key, opts, hint) {
  const f = el('div', 'field'); f.append(el('span', null, title));
  const row = el('div', 'seg'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', title);
  opts.forEach(([v, t]) => { const b = el('button', null, t); b.type = 'button'; b.setAttribute('aria-pressed', settings[key] === v); b.onclick = () => { settings[key] = v; store.set('yz.settings', settings); applySettings(); renderAllSettings(); }; row.append(b); });
  f.append(row); if (hint) f.append(el('p', 'note', hint)); root.append(f);
}
function renderSettings(root) {
  root.replaceChildren();
  seg(root, 'Анимации', 'motion', [['system', 'Как в системе'], ['reduce', 'Меньше'], ['full', 'Полные']], 'Меньше — без прыжков, пружинистых появлений и дрожания; фишки перемещаются почти мгновенно.');
  seg(root, 'Качество сцены', 'quality', [['auto', 'Авто'], ['high', 'Высокое'], ['low', 'Экономное']], 'Экономное: без теней, меньше декора, обычное разрешение. Применяется при следующей загрузке сцены.');
  seg(root, 'Плёночное зерно', 'grain', [[true, 'Включено'], [false, 'Выключено']]);
  if (started3D) { const b = el('button', 'btn alt', 'Перезагрузить сцену'); b.type = 'button'; b.onclick = () => location.reload(); root.append(b); }
  const r = el('button', 'ghost', 'Сбросить настройки'); r.type = 'button'; r.onclick = () => { settings = { ...DEF }; store.set('yz.settings', settings); applySettings(); renderAllSettings(); }; root.append(r);
  root.append(el('p', 'note', 'Звука в этой версии нет. Настройки не отправляются на сервер.'));
}
const renderAllSettings = () => { renderSettings($('#settings-body')); renderSettings($('#mt-set')); };

/* ---------- маскот: показываем только если файл на месте ---------- */
let mascotOK = false;
const mascotImg = new Image(); mascotImg.onload = () => { mascotOK = true; $$('[data-mascot]').forEach(n => { n.classList.add('has'); n.replaceChildren(mascotImg.cloneNode()); n.querySelector('img').alt = 'Кот-маскот'; }); };
mascotImg.src = '/brand/mascot.png';
$$('[data-mascot]').forEach(n => { n.textContent = 'Здесь будет кот-маскот: положите файл public/brand/mascot.png'; });
function say(text) { if (!mascotOK) return; const b = $('#mas'); b.replaceChildren(el('img'), el('span', null, text)); b.firstChild.src = mascotImg.src; b.firstChild.alt = ''; b.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => (b.hidden = true), 3200); }

/* ---------- вкладки, правила, профиль, о проекте ---------- */
$$('[data-emb]').forEach(n => { n.innerHTML = emblemSVG(n.dataset.emb, '#e8b01c'); });
const TABS = ['play', 'rules', 'profile', 'settings', 'about'];
function tab(name) { TABS.forEach(t => { $('#v-' + t).hidden = t !== name; }); $$('#nav [data-tab]').forEach(b => (b.getAttribute('data-tab') === name ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'))); scrollTo(0, 0); if (name === 'profile') drawProfile(); }
$$('#nav [data-tab]').forEach(b => (b.onclick = () => tab(b.dataset.tab)));
buildRules(D, $('#rules-body')); buildRules(D, $('#mt-rules')); renderAllSettings();
{
  const a = $('#about-body'), p = (t) => a.append(el('p', null, t));
  p('YOZMAZ MONOPOLY — онлайн-настолка для 2–8 игроков: бросайте кубики, покупайте театры, радиостанции и киностудии, берите деньги за прохождение СТАРТа и разоряйте соперников. Все названия вымышленные.');
  p('Стиль — нарисованный эфир начала 1930-х: тушь, ограниченная палитра, ступенчатые тени и афиши на сцене. Все рисунки (эмблемы, карточки, фишки) созданы для этого проекта.');
  a.append(el('h3', null, 'Фишки'));
  const ul = el('ul'); TOKEN_NAMES.forEach((n, i) => ul.append(el('li', null, (i + 1) + '. ' + n))); a.append(ul);
  p('Игра работает на Node.js, Express, Socket.IO и Three.js. Сервер сам решает, что выпало на кубиках и сколько денег у каждого; браузер только показывает. Комнаты живут в памяти сервера.');
}
const pname = $('#pname'); pname.value = store.get('yz.name', '') || '';
pname.oninput = () => { store.set('yz.name', pname.value.trim().slice(0, 16)); $('#nm').value = pname.value; };
$('#nm').value = pname.value; $('#nm').oninput = () => { store.set('yz.name', $('#nm').value.trim().slice(0, 16)); pname.value = $('#nm').value; };
function drawProfile() { const s = store.get('yz.stats', { g: 0, w: 0 }); $('#s-games').textContent = s.g; $('#s-wins').textContent = s.w; $('#s-rate').textContent = s.g ? Math.round(s.w / s.g * 100) : '—'; }
let armed = 0;
$('#preset').onclick = () => { if (!armed) { armed = 1; $('#preset').textContent = 'Точно сбросить? Нажмите ещё раз'; setTimeout(() => { armed = 0; $('#preset').textContent = 'Сбросить профиль'; }, 4000); return; } armed = 0; store.del('yz.name'); store.del('yz.stats'); pname.value = ''; $('#nm').value = ''; $('#preset').textContent = 'Сбросить профиль'; drawProfile(); };

/* ---------- сеть ---------- */
const sock = io();
let me = store.get('nm', null), st = null, built = false, shown = {}, chain = {}, first = true, lastEv = 0, cur = null, V3 = null, v3 = 'idle', wasMine = false, lastTurn = null, lastCk = null, unread = 0, last = '', counted = '';
const prevM = {};
const net = (t, bad) => { const n = $('#net'); if (!t) { n.hidden = true; return; } n.textContent = t; n.classList.toggle('bad', !!bad); n.hidden = false; };
const show = v => { $('#app').hidden = v === 'game'; $('#game').hidden = v !== 'game'; document.body.classList.toggle('play', v === 'game'); $('#lobby').hidden = v === 'wait'; $('#wait').hidden = v !== 'wait'; if (v !== 'game') tab(TABS.find(t => !$('#v-' + t).hidden) || 'play'); };
const busy = (b, on) => { b.disabled = on; b.classList.toggle('busy', on); };
function ask(btn, ev, payload) {
  $('#err').textContent = ''; busy(btn, true);
  const t = setTimeout(() => { busy(btn, false); $('#err').textContent = 'Сервер не отвечает. Проверьте связь и повторите.'; }, 7000);
  sock.emit(ev, payload, r => { clearTimeout(t); busy(btn, false); if (!r || !r.ok) { $('#err').textContent = (r && r.err) || 'Ошибка'; return; } me = { code: r.code, pid: r.pid, secret: r.secret }; store.set('nm', me); });
}
$('#cr').onclick = () => ask($('#cr'), 'create', { name: $('#nm').value });
$('#jn').onclick = () => ask($('#jn'), 'join', { code: $('#cd2').value.trim(), name: $('#nm').value });
$('#cd2').onkeydown = e => { if (e.key === 'Enter') $('#jn').click(); };
sock.on('connect', () => { net(''); sock.emit('resume', me || {}, r => { if (!r || !r.ok) { if (me) { me = null; store.del('nm'); st = null; show('lobby'); $('#err').textContent = 'Сессия истекла — создайте комнату или войдите по коду.'; } } }); });
sock.on('disconnect', () => net('Связь потеряна — переподключаемся…', true));
sock.on('connect_error', () => net('Нет связи с сервером — пробуем снова…', true));
sock.on('state', s => { st = s; handle(); });
const qp = new URLSearchParams(location.search).get('r'); if (qp) $('#cd2').value = qp.toUpperCase().slice(0, 6);
$('#st').onclick = () => sock.emit('start');
$('#cp').onclick = () => { const u = location.origin + '/?r=' + st.code; const done = () => { $('#cp').textContent = 'Скопировано'; setTimeout(() => ($('#cp').textContent = 'Скопировать ссылку'), 1600); }; if (navigator.clipboard) navigator.clipboard.writeText(u).then(done, () => { $('#wn').textContent = u; }); else $('#wn').textContent = u; };
const act = t => { if (t === 'roll') closeDeed(); sock.emit('act', { type: t }); };

/* меню игры */
let menuTab = 'log';
function openMenu(t = menuTab) { $('#menu').hidden = false; mtab(t); $('#menu [role=tab][aria-selected=true]').focus(); }
function closeMenu() { $('#menu').hidden = true; $('#mb').focus(); }
function mtab(t) { menuTab = t; $$('#menu [data-mt]').forEach(b => b.setAttribute('aria-selected', b.dataset.mt === t)); ['log', 'chat', 'rules', 'set'].forEach(k => ($('#mt-' + k).hidden = k !== t)); if (t === 'chat') { unread = 0; updMb(); $('#lgc').scrollTop = 1e5; } }
const updMb = () => { $('#mb').textContent = unread ? 'Меню · ' + unread : 'Меню'; };
$$('#menu [data-mt]').forEach(b => (b.onclick = () => mtab(b.dataset.mt)));
$('#mb').onclick = () => openMenu(); $('#mx').onclick = closeMenu;
$('#menu').onclick = e => { if (e.target.id === 'menu') closeMenu(); };
const chat = () => { const v = $('#ci').value.trim(); if (v) sock.emit('chat', { text: v }); $('#ci').value = ''; };
$('#cs').onclick = chat; $('#ci').onkeydown = e => { if (e.key === 'Enter') chat(); };
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#menu').hidden) closeMenu(); else if (cur) closeDeed(); } });
$('#rv').onclick = () => closeDeed();

/* ---------- 3D: создаётся при первом показе игры ---------- */
const gl2 = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } })();
const STUB = { addToken() {}, showToken() {}, setActive() {}, setOwners() {}, windup: async () => {}, hop: async () => {}, jump: async () => {}, land() {}, setDice() {}, resetView() {}, focus() {}, resize() {} };
function ensure3D() {
  if (v3 !== 'idle') return; v3 = 'load'; started3D = true;
  const fail = () => { V3 = STUB; v3 = 'fail'; handle(); };
  if (!gl2) return void queueMicrotask(fail);
  import('./board3d.js').then(b => b.createBoard3D({ canvas: $('#cv'), D, quality: settings.quality, reduce: reduceFlag(), onTile: i => openDeed(i), onFail: fail })).then(b => { V3 = b; v3 = 'ok'; handle(); }).catch(e => { console.warn(e); fail(); });
}

function handle() {
  const s = st; if (!s) return;
  if (!s.started) return showWait(s);
  show('game'); ensure3D();
  if (v3 === 'load' || v3 === 'idle') return;
  const ld = $('#ld');
  if (v3 === 'fail') { ld.classList.remove('off'); ld.classList.add('bad'); ld.textContent = 'Доска в 3D недоступна на этом устройстве (нужен браузер с WebGL2). Игра продолжается: все действия и карточки клеток работают.'; ld.style.pointerEvents = 'none'; } else ld.classList.add('off');
  render(s);
}
function showWait(s) {
  show('wait'); $('#wcode').textContent = s.code;
  $('#wlist').replaceChildren(...s.pl.map((p, i) => { const w = el('span', 'who', p.name + (p.id === s.host ? ' ★' : ''), '--c:' + p.c); w.append(el('small', null, TOKEN_NAMES[i % 8])); return w; }));
  const host = me && me.pid === s.host; $('#st').hidden = !host; $('#st').disabled = s.pl.length < 2;
  $('#wn').textContent = host ? (s.pl.length < 2 ? 'Нужен минимум 2 игрока.' : 'Все на месте? Начинайте.') : 'Ждём, пока хозяин комнаты начнёт игру…';
}
async function anim(id, to) {
  const d = (to - shown[id] + 40) % 40; if (!d) return;
  if (d > 12) { shown[id] = to; await V3.jump(id, to); return; }
  await V3.windup(id);
  while (shown[id] !== to) { shown[id] = (shown[id] + 1) % 40; await V3.hop(id, shown[id]); }
  V3.land(id);
}

/* ---------- карточка клетки ---------- */
function openDeed(i, lines) { cur = { i, lines }; deed(i, lines); $('#deed').classList.add('o'); V3 && V3.focus(i, wide.matches ? 0 : 3.2); }
function closeDeed() { cur = null; $('#deed').classList.remove('o'); V3 && V3.resetView(); }
function deed(i, lines) {
  const c = D.cells[i], t = c.type, d = $('#deed'), own = isOwnable(t), col = cellColor(c, D);
  const sc = d.scrollTop; d.replaceChildren(); d.style.setProperty('--s', col); d.style.setProperty('--k', ['lb', 'yl', 'fp'].includes(t) ? '#17120e' : '#fbf1d2');
  const o = st && st.owner[i], ow = o && st.pl.find(x => x.id === o);
  const h = el('div', 'dh'); h.insertAdjacentHTML('afterbegin', emblemSVG(cellEmblem(c, D), col));
  const hb = el('div'); hb.append(el('small', null, (own ? 'Свидетельство на владение · ' : '') + cellLabel(c, D)), el('h2', null, c.name)); h.append(hb);
  const x = el('button', 'dx', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Закрыть карточку'); x.onclick = closeDeed; d.append(h, x);
  const ls = (lines || []).slice(-3), cl = ls.find(z => z.includes('берёт карту: '));
  if (cl) d.append(el('p', 'cardtx', cl.split('берёт карту: ')[1]));
  if (ls.length) { const p = el('p', 'res'); p.append(el('b', null, 'Что произошло: '), document.createTextNode(ls.join(' · '))); d.append(p); }
  const r = (k, v, hl) => { const w = el('div', 'rw' + (hl ? ' hl' : '')); w.append(el('span', null, k), el('b', null, v)); d.append(w); };
  if (own) { const w = el('div', 'rw'), bb = el('b'); if (ow) bb.append(el('i', 'dot', '', 'background:' + ow.c)); bb.append(document.createTextNode(ow ? ow.name : 'Свободна, у банка')); w.append(el('span', null, 'Владелец'), bb); d.append(w); }
  if (D.groups[t]) { r('Цена', m(c.price)); r('Рента', m(c.rent), 1); r('Рента с полным набором цвета', m(c.rent * 2)); }
  else if (t === 'rr') { r('Цена', m(c.price)); [25, 50, 100, 200].forEach((v, k) => r('Рента, дорог у владельца: ' + (k + 1), m(v), ow && S.filter((q, j) => q[1] === 'rr' && st.owner[j] === o).length === k + 1)); }
  else if (t === 'ut') { r('Цена', m(c.price)); r('Одно предприятие', '4 × сумма кубиков'); r('Оба предприятия', '10 × сумма кубиков'); }
  else if (t === 'tax') r('Заплатить', m(c.price), 1);
  else if (!cl) d.append(el('p', 'res', D.types[t].text));
  if (own) {
    const mem = S.map((q, k) => k).filter(k => S[k][1] === t), cnt = ow ? mem.filter(k => st.owner[k] === o).length : 0;
    d.append(el('p', 'hh', 'Набор: ' + (ow ? ow.name + ' владеет ' + cnt + ' из ' + mem.length : 'ни одна не куплена')));
    mem.forEach(k => { const q = st.owner[k], p = q && st.pl.find(z => z.id === q), bt = el('button', 'mem' + (k === i ? ' cur' : '')); bt.type = 'button'; bt.append(el('i', 'dot', '', 'background:' + (p ? p.c : 'transparent')), el('span', null, S[k][0]), el('em', null, m(S[k][2]))); bt.onclick = () => openDeed(k); d.append(bt); });
  }
  d.scrollTop = sc;
}
function openAssets(id) {
  const p = st.pl.find(x => x.id === id), d = $('#deed'); cur = null; d.replaceChildren(); d.style.setProperty('--s', '#34231a'); d.style.setProperty('--k', '#fbf1d2');
  const h = el('div', 'dh'), hb = el('div'); hb.append(el('small', null, m(p.money) + ' на руках'), el('h2', null, p.name)); h.append(hb);
  const x = el('button', 'dx', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Закрыть'); x.onclick = closeDeed; d.append(h, x);
  const own = Object.keys(st.owner).filter(k => st.owner[k] === id).map(Number).sort((a, b) => a - b);
  if (!own.length) d.append(el('p', 'res', 'Пока ничего не куплено.'));
  own.forEach(k => { const bt = el('button', 'mem'); bt.type = 'button'; bt.append(el('i', 'dot', '', 'background:' + cellColor(D.cells[k], D)), el('span', null, S[k][0]), el('em', null, m(S[k][2]))); bt.onclick = () => openDeed(k); d.append(bt); });
  d.classList.add('o');
}

/* ---------- афиша события («номер») ---------- */
const EVENTS = [
  [/банкрот/i, 'БАНКРОТ!', 'cuffs', '#2f5f9a'], [/платит рент/i, 'РЕНТА!', 'coin', '#d9341f'], [/налог/i, 'НАЛОГ!', 'gem', '#17120e'],
  [/берёт карту/i, 'СЮРПРИЗ!', null, '#e07a24'], [/тюрьм/i, 'В ТЮРЬМУ!', 'bars', '#2f5f9a']
];
let bnT = 0;
function banner(title, emb, bg, sub) {
  const b = $('#bn'); b.style.setProperty('--bg', bg); b.innerHTML = emblemSVG(emb, '#e8b01c'); const w = el('div'); w.append(el('b', null, title)); if (sub) w.append(el('small', null, sub)); b.append(w);
  b.classList.remove('s'); void b.offsetWidth; b.classList.add('s'); clearTimeout(bnT); bnT = setTimeout(() => b.classList.remove('s'), 2300);
}
$('#bn').onclick = () => $('#bn').classList.remove('s');
function announce(e, s) {
  const j = e.lines.join(' '), hit = EVENTS.find(x => x[0].test(j)), sub = e.lines[e.lines.length - 1];
  if (hit) { const emb = hit[2] || (S[e.pos][1] === 'cc' ? 'chest' : 'q'); banner(hit[1], emb, S[e.pos][1] === 'cc' && !hit[2] ? '#4a9aa0' : hit[3], sub); say(hit[1] === 'РЕНТА!' ? 'Аренда — дело святое!' : 'Занавес, номер!'); }
  else if (s.dice[0] === s.dice[1]) banner('ДУБЛЬ!', 'dice', '#d19a14', 'Бросайте ещё раз');
}

/* ---------- отрисовка состояния ---------- */
function render(s) {
  const rolled = JSON.stringify(s.dice) !== last; last = JSON.stringify(s.dice);
  if (!built) { built = true; lastEv = s.ev ? s.ev.n : 0; }
  $('#rc').textContent = 'КОМНАТА ' + s.code;
  const turnChanged = s.turn !== lastTurn; if (turnChanged) { lastTurn = s.turn; if (cur) closeDeed(); }
  const ck = s.chat.length ? s.chat.length + s.chat[s.chat.length - 1].t : ''; if (ck !== lastCk) { if (lastCk !== null && (menuTab !== 'chat' || $('#menu').hidden)) unread++; lastCk = ck; updMb(); }
  V3.setOwners(s.owner, s.pl);
  const ap = s.pl.find(x => x.id === s.turn && !x.out && !s.winner); V3.setActive(ap ? ap.id : null, ap ? ap.pos : -1);
  s.pl.forEach(p => {
    if (!(p.id in shown)) { V3.addToken(p.id, s.pl.indexOf(p), p.c, p.pos); shown[p.id] = p.pos; }
    V3.showToken(p.id, !p.out);
    chain[p.id] = (chain[p.id] || Promise.resolve()).then(async () => { if (rolled && !first) await sleep(1300); await anim(p.id, p.pos); }).catch(console.warn);
  });
  const rd = $('#rd');
  if (s.dice[0] > 0) { const tx = s.dice[0] + ' + ' + s.dice[1] + (s.dice[0] === s.dice[1] ? ' · дубль' : ''); if (rolled && !first) { rd.classList.remove('o'); setTimeout(() => { rd.textContent = tx; rd.classList.add('o'); }, 1100); } else { rd.textContent = tx; rd.classList.add('o'); } }
  V3.setDice(s.dice, rolled && !first && s.dice[0] > 0); first = false;
  if (s.ev && s.ev.n > lastEv) { lastEv = s.ev.n; const e = s.ev; chain[e.pid] = (chain[e.pid] || Promise.resolve()).then(() => { openDeed(e.pos, e.lines); announce(e, s); }).catch(console.warn); }
  else if (cur) deed(cur.i, cur.lines);
  const cp = s.pl.find(p => p.id === s.turn), mine = !!(me && s.turn === me.pid), w = s.pl.find(p => p.id === s.winner), t = $('#turn');
  t.style.setProperty('--c', cp ? cp.c : '#999'); t.textContent = w ? 'Победил ' + w.name : mine ? 'Ваш ход' : 'Ходит ' + (cp ? cp.name : '');
  if (mine && !wasMine) { if (navigator.vibrate) navigator.vibrate(40); say('Ваш выход!'); } wasMine = mine;
  $('#msg').textContent = s.log[s.log.length - 1] || '';
  const pl = $('#pls'); pl.replaceChildren(...s.pl.map((p, i) => {
    const pm = prevM[p.id], ch = pm != null && pm !== p.money ? (p.money > pm ? ' up' : ' dn') : ''; prevM[p.id] = p.money;
    const d = el('button', 'pc' + (p.id === s.turn && !w ? ' on' : '') + (p.out ? ' out' : p.on ? '' : ' off') + ch, null, '--c:' + p.c); d.type = 'button'; d.setAttribute('role', 'listitem'); d.title = TOKEN_NAMES[i % 8];
    d.append(el('b', null, p.name + (me && p.id === me.pid ? ' (вы)' : '')), el('strong', null, m(p.money)), el('small', null, p.out ? 'банкрот' : p.jail ? 'в тюрьме' : !p.on ? 'не в сети' : p.n ? 'владений: ' + p.n : 'пока ничего'));
    d.setAttribute('aria-label', p.name + ', ' + m(p.money) + (p.out ? ', банкрот' : '') + ', нажмите, чтобы увидеть владения'); d.onclick = () => openAssets(p.id); return d;
  }));
  if (turnChanged) { const on = pl.querySelector('.on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  const a = $('#acts'); a.replaceChildren();
  const btn = (tp, txt, c) => { const b = el('button', 'btn' + (c ? ' ' + c : ''), txt); b.type = 'button'; b.onclick = () => act(tp); a.append(b); return b; };
  if (w) {
    if (counted !== s.code) { counted = s.code; const g = store.get('yz.stats', { g: 0, w: 0 }); g.g++; if (me && w.id === me.pid) g.w++; store.set('yz.stats', g); }
    const b = el('button', 'btn', 'В меню'); b.type = 'button'; b.onclick = () => { me = null; store.del('nm'); location.href = '/'; }; a.append(b);
    if (wonShown !== s.code) { wonShown = s.code; banner('ПОБЕДА!', 'star', '#d9341f', w.name + ' разорил всех и забирает город'); say('Аплодисменты!'); }
  } else if (!mine) a.append(el('span', 'wt', 'Ждём ход: ' + (cp ? cp.name : '') + '…'));
  else if (s.phase === 'roll') { btn('roll', 'Бросить кубики'); if (cp.jail && cp.money >= 50) btn('jailpay', 'Выйти за $50', 'alt'); }
  else if (s.phase === 'buy') { const pr = +S[cp.pos][2], b = btn('buy', 'Купить · ' + m(pr)); btn('pass', 'Отказаться', 'no'); if (cp.money < pr) { b.disabled = true; a.append(el('span', 'wt', 'Не хватает ' + m(pr - cp.money))); } }
  else if (s.phase === 'end') btn('end', 'Закончить ход', 'alt');
  $('#lgl').replaceChildren(...s.log.slice(-30).map(x => el('p', null, x))); $('#lgl').scrollTop = 1e5;
  $('#lgc').replaceChildren(...s.chat.slice(-30).map(x => { const p = el('p'); p.append(el('b', null, x.n + ': ', 'color:' + x.c), document.createTextNode(x.t)); return p; })); $('#lgc').scrollTop = 1e5;
}
// стартовый экран, если сохранённой сессии нет
if (!me) show('lobby');
