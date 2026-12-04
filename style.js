// Единая палитра YOZMAZ для 3D и canvas. CSS-токены в css/yozmaz.css совпадают (менять парами).
export const INK = '#17120e', PAPER = '#f1e3bb', PAPER_2 = '#e4cf98', CREAM = '#fbf1d2', SOFT = '#6e5532';
export const PAL = { mustard: '#e8b01c', red: '#d9341f', teal: '#4a9aa0', blue: '#2f5f9a', green: '#5f8a45', orange: '#e07a24', sky: '#bcd9d8', plum: '#7a4a6a' };
export const HEX = { ink: 0x17120e, paper: 0xf1e3bb, wood: 0x6a4224, grass: 0x8aa845, fog: 0xe8dcab, key: 0xffe2b0, hemiSky: 0xfff0d6, hemiGround: 0x7a5a42 };
// живописное небо: бирюза → тёплый крем
export const SKY = [[0, '#7fb3b8'], [.5, '#cfe0cf'], [1, '#f3dfa0']];
// сел-шейдинг: три чёткие ступени, тени тёплые, без серого
export const TOON_RAMP = [[128, 98, 90], [205, 178, 150], [255, 255, 255]];
export const LINE = 1.3;
// шрифты: только системные, без внешних загрузок
export const F_TITLE = "'Rockwell Extra Bold','Rockwell','Cooper Black','Arial Black',Impact,Georgia,serif";
export const F_COND = "Impact,'Haettenschweiler','Franklin Gothic Medium','Arial Narrow Bold','Arial Narrow',sans-serif";
export const F_BODY = "system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
// печатная фактура: неподвижное зерно, тёплое пятно по краям, редкие царапины, двойная тушевая рамка (рамка слегка «гуляет»)
export function printFinish(g, w, h, seed = 7, frame = true) {
  const r = rng(seed * 997 + w);
  g.save();
  const wash = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .75);
  wash.addColorStop(0, 'rgba(120,70,20,0)'); wash.addColorStop(1, 'rgba(120,70,20,.2)');
  g.fillStyle = wash; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(23,18,14,.07)';
  for (let i = 0, n = w * h / 120; i < n; i++) g.fillRect(r() * w, r() * h, 1 + r() * 1.4, 1 + r() * 1.4);
  g.strokeStyle = 'rgba(23,18,14,.09)'; g.lineWidth = 1;
  for (let i = 0; i < 2; i++) { const x = r() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - .5) * 14, h); g.stroke(); }
  if (frame) { g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.lineWidth = 2; g.strokeRect(11, 11, w - 22, h - 22); }
  g.restore();
}
