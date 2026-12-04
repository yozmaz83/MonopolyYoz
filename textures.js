// 2D-текстуры (canvas): клетки, центр доски, колоды. Данные берутся из data/board.json (один источник).
import { INK, PAPER, CREAM, SOFT, PAL, printFinish, F_TITLE, F_COND, F_BODY } from './style.js';
import { drawEmblem, cellEmblem } from './emblems.js';
const COND = s => `${s}px ${F_COND}`, TITLE = s => `${s}px ${F_TITLE}`, BODY = s => `600 ${s}px ${F_BODY}`;

export const EDGE_TEX = { w: 288, h: 544 };   // пропорции = EDGE_PLANE : CORNER_PLANE
export const CORNER_TEX = { w: 512, h: 512 };

function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function dots(g, x, y, w, h, step = 14, col = 'rgba(23,18,14,.16)') { g.fillStyle = col; for (let j = y + step / 2; j < y + h; j += step) for (let i = x + ((((j - y) / step) | 0) % 2 ? step : step / 2); i < x + w; i += step) { g.beginPath(); g.arc(i, j, 2.2, 0, 7); g.fill(); } }

// перенос слов по ширине; длинные названия сжимаются, затем режутся по словам — ничего не выходит за край
export function fitLines(g, text, maxW, maxLines, size, min = 22) {
  for (let s = size; s >= min; s -= 2) {
    g.font = COND(s); const lines = []; let cur = '';
    for (const w of text.split(' ')) { const t = cur ? cur + ' ' + w : w; if (!cur || g.measureText(t).width <= maxW) cur = t; else { lines.push(cur); cur = w; } }
    if (cur) lines.push(cur);
    if (lines.length <= maxLines && lines.every(l => g.measureText(l).width <= maxW)) return { lines, size: s };
  }
  g.font = COND(min); const words = text.split(' '), per = Math.ceil(words.length / maxLines), lines = [];
  for (let i = 0; i < words.length; i += per) lines.push(words.slice(i, i + per).join(' '));
  return { lines, size: min, squeeze: Math.min(1, ...lines.map(l => maxW / g.measureText(l).width)) };
}
function textBlock(g, text, cx, cy, maxW, maxLines, size, color = INK) {
  const f = fitLines(g, text.toUpperCase(), maxW, maxLines, size, 22), lh = f.size * 1.08;
  g.font = COND(f.size); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color;
  f.lines.forEach((l, j) => { const y = cy + (j - (f.lines.length - 1) / 2) * lh; if (f.squeeze < 1) { g.save(); g.translate(cx, y); g.scale(f.squeeze, 1); g.fillText(l, 0, 0); g.restore(); } else g.fillText(l, cx, y); });
}
const lum = c => { const n = parseInt(c.slice(1), 16); return (((n >> 16) & 255) * .3 + ((n >> 8) & 255) * .59 + (n & 255) * .11) / 255; };

function drawCorner(g, i, t, T, w, h) {
  const ang = [-1, 1, 3, -3][(i / 10) | 0] * Math.PI / 4, col = T.color;
  g.fillStyle = PAPER; g.fillRect(0, 0, w, h); dots(g, 20, 20, w - 40, h - 40, 18, 'rgba(23,18,14,.07)');
  g.save(); g.translate(w / 2, h / 2); g.rotate(ang); g.textAlign = 'center'; g.textBaseline = 'middle';
  const put = (s, y, sz, c = INK, f = COND) => { g.fillStyle = c; g.font = f(sz); g.fillText(s, 0, y); };
  g.fillStyle = col; g.beginPath(); g.arc(0, -40, 118, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 8; g.stroke();
  drawEmblem(g, T.emblem, 0, -40, 150, col);
  if (t === 'go') { put('СТАРТ', 136, 92); put('получите $200', 190, 34, SOFT, BODY); }
  else if (t === 'jail') { put('ТЮРЬМА', 136, 78); put('просто визит', 188, 34, SOFT, BODY); }
  else if (t === 'fp') { put('АНТРАКТ', 136, 78); put('отдых', 188, 34, SOFT, BODY); }
  else { put('В ТЮРЬМУ', 136, 78); put('минуя СТАРТ', 188, 34, SOFT, BODY); }
  g.restore();
}

function band(g, w, hgt, col, kind) {
  g.fillStyle = col; g.fillRect(0, 0, w, hgt);
  if (kind === 'ch') { g.fillStyle = 'rgba(23,18,14,.18)'; for (let x = -hgt; x < w; x += 44) { g.beginPath(); g.moveTo(x, hgt); g.lineTo(x + 22, hgt); g.lineTo(x + 22 + hgt, 0); g.lineTo(x + hgt, 0); g.closePath(); g.fill(); } }
  else if (kind === 'cc') { g.fillStyle = PAPER; for (let x = 18; x < w; x += 36) { g.beginPath(); g.arc(x, hgt, 15, Math.PI, 0); g.fill(); } }
  else dots(g, 0, 0, w, hgt, 16, 'rgba(255,248,220,.22)');
  g.fillStyle = INK; g.fillRect(0, hgt, w, 6);
}

function drawProperty(g, c, G, w, h) {
  band(g, w, 104, G.color, 'p');
  textBlock(g, c.name, w / 2, 214, w * .88, 3, 58);
  g.fillStyle = PAPER; g.beginPath(); g.arc(w / 2, 376, 62, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke();
  drawEmblem(g, G.emblem, w / 2, 376, 104, G.color);
  g.font = COND(62); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText('$' + c.price, w / 2, h - 62);
}
function drawSpecial(g, c, T, w, h) {
  band(g, w, 60, T.color, c.type);
  const bg = c.type === 'rr' || c.type === 'tax' ? INK : PAPER;
  g.fillStyle = bg; g.beginPath(); g.arc(w / 2, 188, 82, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  drawEmblem(g, cellEmblem(c, { groups: {}, types: { [c.type]: T } }), w / 2, 188, 118, T.color, bg === INK ? CREAM : INK);
  textBlock(g, c.name, w / 2, 354, w * .88, 3, 50);
  if (c.price && c.type !== 'cc' && c.type !== 'ch') { g.font = COND(60); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText('$' + c.price, w / 2, h - 56); }
}

// D = { cells, groups, types } из data/board.json
export function tileCanvas(i, D, scale = 1) {
  const c = D.cells[i], corner = i % 10 === 0, { w, h } = corner ? CORNER_TEX : EDGE_TEX;
  const cv = document.createElement('canvas'); cv.width = Math.round(w * scale); cv.height = Math.round(h * scale);
  const g = cv.getContext('2d'); g.scale(scale, scale); g.fillStyle = PAPER; g.fillRect(0, 0, w, h);
  if (corner) drawCorner(g, i, c.type, D.types[c.type], w, h);
  else if (D.groups[c.type]) drawProperty(g, c, D.groups[c.type], w, h);
  else drawSpecial(g, c, D.types[c.type], w, h);
  printFinish(g, w, h, i);
  return cv;
}

// центр доски: афиша в рамке, лучи, знак пользователя и название
export function centerCanvas(size = 1024, mark = null) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const g = cv.getContext('2d'), c = size / 2;
  g.fillStyle = '#efe0b0'; g.fillRect(0, 0, size, size);
  g.save(); g.translate(c, c); for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#e6d49c' : '#f2e5ba'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, size, i * Math.PI / 12, (i + 1) * Math.PI / 12); g.closePath(); g.fill(); } g.restore();
  g.save(); g.translate(c, c); g.rotate(-Math.PI / 4);
  g.fillStyle = PAL.red; g.fillRect(-size, -size * .12, size * 2, size * .24);
  g.fillStyle = INK; g.fillRect(-size, -size * .12 - 7, size * 2, 7); g.fillRect(-size, size * .12, size * 2, 7);
  dots(g, -size, -size * .12, size * 2, size * .24, 22, 'rgba(255,240,200,.18)');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = TITLE(size * .125); g.lineJoin = 'round'; g.lineWidth = size * .014; g.strokeStyle = INK; g.fillStyle = CREAM;
  g.strokeText('YOZMAZ', 0, -size * .028); g.fillText('YOZMAZ', 0, -size * .028);
  g.font = COND(size * .078); g.strokeText('MONOPOLY', 0, size * .062); g.fillText('MONOPOLY', 0, size * .062);
  g.restore();
  if (mark) { const m = size * .17; [[.17, .83], [.83, .17]].forEach(([a, b]) => { g.fillStyle = PAPER; g.beginPath(); g.arc(size * a, size * b, m * .75, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.drawImage(mark, size * a - m / 2, size * b - m / 2, m, m * mark.height / mark.width); }); }
  printFinish(g, size, size, 3);
  return cv;
}

// колоды: «Шанс» — скошенный угол и косые полосы; «Казна» — волнистый верх
export function deckCanvas(kind) {
  const D = kind === 'ch' ? { t: 'ШАНС', col: PAL.orange, e: 'q' } : { t: 'КАЗНА', col: PAL.teal, e: 'chest' };
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 372;
  const g = cv.getContext('2d'); g.fillStyle = D.col; rr(g, 0, 0, 256, 372, 18); g.fill();
  g.fillStyle = PAPER; rr(g, 14, 14, 228, 344, 10); g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
  band(g, 256, 70, D.col, kind); g.save(); g.globalCompositeOperation = 'destination-over'; g.restore();
  drawEmblem(g, D.e, 128, 190, 130, D.col);
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = COND(52); g.fillText(D.t, 128, 318);
  printFinish(g, 256, 372, kind === 'ch' ? 5 : 6, false);
  return cv;
}
