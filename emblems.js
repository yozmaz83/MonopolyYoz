// Единый набор нарисованных эмблем YOZMAZ (viewBox 0 0 100 100). Один источник для canvas-текстур
// (через Path2D) и для интерфейса (через SVG). Все рисунки оригинальные.
// Заливка: a=цвет группы, p=бумага, i=тушь, y=горчица, r=киноварь, t=бирюза, n=без заливки. w — толщина линии (по умолчанию 3.6).
export const EMB = {
  ticket: [['M10 30H90V43a7 7 0 0 0 0 14V70H10V57a7 7 0 0 0 0-14Z', 'y'], ['M64 30V70', 'n', 3, '4 5'], ['M37 40l3.5 7 7.5 1-5.5 5 1.5 7.5-7-4-7 4 1.5-7.5-5.5-5 7.5-1Z', 'r', 2.4]],
  radio: [['M70 36 90 10', 'n', 4], ['M12 36H88V82H12Z', 'a'], ['M20 44H56V74H20Z', 'p'], ['M26 52H50M26 58H50M26 64H50', 'n', 2.2], ['M72 60m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'p']],
  lyre: [['M30 14C14 42 26 80 50 82 74 80 86 42 70 14', 'n', 7], ['M30 14C14 42 26 80 50 82 74 80 86 42 70 14', 'n', 2.4, '', 'y'], ['M42 24V70M50 22V76M58 24V70', 'n', 2.4], ['M36 86H64', 'n', 6]],
  film: [['M12 40H88V84H12Z', 'p'], ['M10 22 20 14 86 26 82 40 12 40Z', 'i'], ['M24 20 34 38M44 22 54 38M64 25 74 38', 'n', 4.5, '', 'p'], ['M50 62m-12 0a12 12 0 1 0 24 0a12 12 0 1 0-24 0', 'a'], ['M46 56 58 62 46 68Z', 'p', 2]],
  news: [['M14 14H76V86H14Z', 'p'], ['M76 30H90V80a6 6 0 0 1-6 6H76', 'p'], ['M22 24H68V40H22Z', 'i'], ['M22 50H68M22 60H68M22 70H52', 'n', 3], ['M58 66h10v10H58Z', 'a', 2.4]],
  sun: [['M50 50m-18 0a18 18 0 1 0 36 0a18 18 0 1 0-36 0', 'y'], ['M50 10V22M50 78V90M10 50H22M78 50H90M22 22l8 8M70 70l8 8M78 22l-8 8M30 70l-8 8', 'n', 4.5], ['M8 88q10-8 21 0t21 0 21 0 21 0', 'n', 4, '', 't']],
  hotel: [['M20 30H80V90H20Z', 'a'], ['M14 30 50 12 86 30Z', 'i'], ['M28 42h10v10H28ZM45 42h10v10H45ZM62 42h10v10H62ZM28 60h10v10H28ZM62 60h10v10H62Z', 'p', 2.4], ['M42 90V74H58V90Z', 'y', 2.6], ['M50 12V2', 'n', 3]],
  tower: [['M38 88V40L50 22 62 40V88Z', 'a'], ['M28 88V58H38M72 88V58H62', 'a'], ['M50 22V6', 'n', 3.4], ['M44 48h12M44 58h12M44 68h12', 'n', 2.6, '', 'p'], ['M20 88H80', 'n', 5]],
  train: [['M16 34H72V76H16Z', 'i'], ['M72 48H88V76H72Z', 'r'], ['M24 40H44V56H24Z', 'p', 2.4], ['M20 22H34V34H20Z', 'a'], ['M28 82m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'y'], ['M62 82m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'y'], ['M10 94H92', 'n', 4]],
  bolt: [['M58 6 24 56H46L38 94 76 38H54Z', 'y']],
  drop: [['M50 8C58 30 78 46 78 64a28 28 0 0 1-56 0C22 46 42 30 50 8Z', 't'], ['M38 62q0 12 10 14', 'n', 3.4, '', 'p']],
  chest: [['M14 46H86V84H14Z', 't'], ['M14 46C14 22 86 22 86 46Z', 'y'], ['M14 46H86', 'n', 4], ['M43 40H57V58H43Z', 'p', 2.6]],
  q: [['M32 34C32 10 70 10 70 34 70 52 50 52 50 68', 'n', 9], ['M32 34C32 10 70 10 70 34 70 52 50 52 50 68', 'n', 3.2, '', 'y'], ['M50 86m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0', 'y']],
  coin: [['M50 50m-38 0a38 38 0 1 0 76 0a38 38 0 1 0-76 0', 'y'], ['M50 50m-27 0a27 27 0 1 0 54 0a27 27 0 1 0-54 0', 'n', 2.4], ['M50 28V72M60 38C54 30 38 32 40 42 42 54 60 48 60 60 60 70 44 70 38 62', 'n', 4]],
  gem: [['M28 18H72L92 42 50 88 8 42Z', 't'], ['M8 42H92M28 18 38 42 50 88 62 42 72 18', 'n', 2.6]],
  arrow: [['M8 38H56V16L94 50 56 84V62H8Z', 'r']],
  bars: [['M16 14H84V86H16Z', 'p'], ['M32 14V86M50 14V86M68 14V86', 'n', 6]],
  curtain: [['M10 10H90V22H10Z', 'i'], ['M12 22C26 40 22 70 14 90H44C40 66 40 40 44 22Z', 'r'], ['M88 22C74 40 78 70 86 90H56C60 66 60 40 56 22Z', 'r']],
  cuffs: [['M30 54m-22 0a22 22 0 1 0 44 0a22 22 0 1 0-44 0', 'n', 8], ['M70 54m-22 0a22 22 0 1 0 44 0a22 22 0 1 0-44 0', 'n', 8], ['M44 54H56', 'n', 6, '', 'y']],
  star: [['M50 6l13 28 30 3-22 21 6 30-27-15-27 15 6-30L7 37l30-3Z', 'y']],
  dice: [['M16 16H84V84H16Z', 'p'], ['M32 32m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M68 68m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M50 50m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M68 32m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M32 68m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0', 'i', 1]],
};
const FILL = { p: '#f3e5bd', i: '#17120e', y: '#e8b01c', r: '#d9341f', t: '#4a9aa0', n: 'none' };
const fillOf = (f, a) => (f === 'a' ? a : FILL[f]);
// canvas: g — контекст, (x,y) — центр, size — сторона квадрата, accent — цвет группы
export function drawEmblem(g, name, x, y, size, accent = '#d9341f', ink = '#17120e') {
  const parts = EMB[name]; if (!parts) return;
  g.save(); g.translate(x - size / 2, y - size / 2); g.scale(size / 100, size / 100);
  g.lineJoin = g.lineCap = 'round';
  for (const [d, f, w = 3.6, dash = '', stroke] of parts) {
    const p = new Path2D(d), fc = fillOf(f, accent);
    if (fc !== 'none') { g.fillStyle = fc; g.fill(p); }
    g.strokeStyle = stroke ? fillOf(stroke, accent) : ink; g.lineWidth = w; g.setLineDash(dash ? dash.split(' ').map(Number) : []); g.stroke(p);
  }
  g.restore();
}
// DOM: возвращает строку SVG
export function emblemSVG(name, accent = '#d9341f', cls = '') {
  const parts = EMB[name]; if (!parts) return '';
  const body = parts.map(([d, f, w = 3.6, dash = '', stroke]) =>
    `<path d="${d}" fill="${fillOf(f, accent)}" stroke="${stroke ? fillOf(stroke, accent) : '#17120e'}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`).join('');
  return `<svg class="emb ${cls}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${body}</svg>`;
}
// какая эмблема у клетки (общая логика для текстур поля и карточек интерфейса)
export function cellEmblem(c, D) {
  if (D.groups[c.type]) return D.groups[c.type].emblem;
  if (c.type === 'tax' && /роскош/i.test(c.name)) return 'gem';
  if (c.type === 'ut') return /электро|искр/i.test(c.name) ? 'bolt' : 'drop';
  return D.types[c.type].emblem;
}
export const cellColor = (c, D) => (D.groups[c.type] || D.types[c.type]).color;
export const cellLabel = (c, D) => (D.groups[c.type] || D.types[c.type]).label;
