// Процедурные модели YOZMAZ: 8 оригинальных фишек-персонажей, кубики с настоящими точками, рамки.
// Никаких внешних файлов: геометрия Three.js + сел-шейдинг (toon.js). Контур рисуется в board3d.js через outline().
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toonMat } from './toon.js';

const V3 = THREE.Vector3;
export const glow = (c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c) });

export { TOKEN_NAMES } from './tokens.js';

/* ---------- фишки ----------
   У каждой своя пропорция (рост/голова/плечи) и один главный аксессуар — читаются силуэтом.
   color — цвет игрока: куртка и акценты. Лицо смотрит в +Z. Верх подставки y=.045 */
const SPEC = [
  { body: [.108, .30], head: .15, hy: .50 },   // 0 дирижёр: высокий, узкий
  { body: [.12, .26], head: .14, hy: .46 },    // 1 кролик: средний
  { body: [.15, .22], head: .16, hy: .44 },    // 2 радист: широкий
  { body: [.12, .27], head: .145, hy: .47 },   // 3 киношник
  { body: [.13, .2], head: .15, hy: .42 },     // 4 газетчик: низкий, коренастый
  { body: [.16, .24], head: .155, hy: .45 },   // 5 клоун: пышный
  { body: [.13, .25], head: .15, hy: .46 },    // 6 курортник
  { body: [.115, .29], head: .14, hy: .49 },   // 7 швейцар
];
export function makeToken(kind, color) {
  const k = kind % 8, sp = SPEC[k], M = toonMat;
  const jacket = M(color), cream = M(0xfbf1d2), ink = M(0x17120e), gold = M(0xe8b01c), red = M(0xd9341f), teal = M(0x4a9aa0), skin = M(0xf6e7c6);
  const g = new THREE.Group(), add = (geo, mat, x, y, z, o = {}) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (o.s) m.scale.set(...o.s); if (o.r) m.rotation.set(...o.r); m.castShadow = true; g.add(m); return m;
  };
  // подставка-пуговица
  add(new THREE.CylinderGeometry(.205, .225, .045, 32), ink, 0, .0225, 0);
  add(new THREE.CylinderGeometry(.185, .185, .02, 32), M(color), 0, .052, 0);
  // тело — «колокол» с прямой ножкой; резиновые руки-перчатки и белые туфли
  const [br, bh] = sp.body, bt = .06;
  const prof = [[.001, bt], [br * 1.05, bt], [br * 1.0, bt + bh * .25], [br * .78, bt + bh * .8], [br * .55, bt + bh], [.001, bt + bh]].map(([x, y]) => new THREE.Vector2(x, y));
  add(new THREE.LatheGeometry(prof, 28), jacket, 0, 0, 0);
  const top = bt + bh;
  [-1, 1].forEach(s => { add(new THREE.SphereGeometry(.05, 14, 10), cream, s * (br + .04), bt + bh * .55, .03); add(new THREE.SphereGeometry(.058, 14, 10), cream, s * br * .6, .08, br * .8, { s: [1.1, .6, 1.5] }); });
  // голова: гладкая сфера + крупные «чернильные» глаза + рот
  const hy = sp.hy, hr = sp.head;
  add(new THREE.SphereGeometry(hr, 28, 20), k === 5 ? cream : skin, 0, hy, 0, { s: [1, .94, 1] });
  [-1, 1].forEach(s => {
    add(new THREE.SphereGeometry(hr * .2, 14, 10), ink, s * hr * .36, hy + hr * .1, hr * .9, { s: [.85, 1.25, .5] });
    add(new THREE.SphereGeometry(hr * .06, 8, 6), cream, s * hr * .36 - hr * .04, hy + hr * .2, hr * 1.0);
  });
  add(new THREE.TorusGeometry(hr * .26, hr * .035, 6, 14, Math.PI), ink, 0, hy - hr * .3, hr * .93, { r: [0, 0, Math.PI] });
  const headTop = hy + hr * .9;
  switch (k) {
    case 0: // дирижёр: цилиндр, бабочка, палочка
      add(new THREE.CylinderGeometry(.19, .19, .02, 28), ink, 0, headTop + .01, 0);
      add(new THREE.CylinderGeometry(.1, .108, .2, 24), ink, 0, headTop + .12, 0);
      add(new THREE.CylinderGeometry(.11, .11, .04, 24), red, 0, headTop + .05, 0);
      add(new THREE.BoxGeometry(.1, .05, .03), red, 0, bt + bh - .01, br * .8);
      add(new THREE.CylinderGeometry(.008, .008, .26, 6), cream, .2, bt + bh * .75 + .1, .05, { r: [0, 0, -.5] });
      break;
    case 1: // кролик: длинные уши с розовой серединой, кепка не нужна
      [-1, 1].forEach(s => { add(new THREE.CapsuleGeometry(.038, .26, 6, 12), cream, s * .06, headTop + .2, 0, { r: [0, 0, -s * .12] }); add(new THREE.CapsuleGeometry(.018, .2, 4, 8), M(0xe9a3a0), s * .06, headTop + .2, .03, { r: [0, 0, -s * .12] }); });
      add(new THREE.SphereGeometry(.04, 10, 8), M(0xe9a3a0), 0, hy - hr * .05, hr * 1.0);
      add(new THREE.BoxGeometry(.13, .07, .02), gold, 0, bt + bh * .6, br * .95);   // билетик на груди
      break;
    case 2: // радист: наушники и антенна
      add(new THREE.TorusGeometry(hr * 1.03, .014, 8, 24, Math.PI), ink, 0, hy, 0, { r: [0, 0, 0] });
      [-1, 1].forEach(s => add(new THREE.CylinderGeometry(.05, .05, .035, 16), red, s * hr * 1.02, hy, 0, { r: [0, 0, Math.PI / 2] }));
      add(new THREE.CylinderGeometry(.006, .006, .28, 6), ink, .06, headTop + .14, 0, { r: [0, 0, .15] });
      add(new THREE.SphereGeometry(.022, 8, 6), red, .04, headTop + .28, 0);
      break;
    case 3: // киношник: берет и две катушки
      add(new THREE.SphereGeometry(hr * 1.02, 22, 10, 0, 6.283, 0, 1.2), ink, 0, hy + .01, 0, { s: [1, .75, 1] });
      [-1, 1].forEach(s => add(new THREE.CylinderGeometry(.065, .065, .02, 18), cream, s * .07, headTop + .09, 0, { r: [Math.PI / 2, 0, 0] }));
      add(new THREE.CylinderGeometry(.012, .012, .03, 6), ink, 0, headTop + .06, 0);
      break;
    case 4: // газетчик: кепка с козырьком и газета под мышкой
      add(new THREE.SphereGeometry(hr * 1.06, 24, 10, 0, 6.283, 0, 1.25), teal, 0, hy + .015, 0, { s: [1, .8, 1] });
      add(new THREE.CylinderGeometry(.11, .11, .015, 18, 1, false, -1.57, 3.14), ink, 0, hy + hr * .35, hr * .7, { r: [.2, 0, 0] });
      add(new THREE.BoxGeometry(.12, .015, .17), cream, br + .06, bt + bh * .55, .02, { r: [0, 0, .5] });
      break;
    case 5: // клоун: колпак, красный нос, гофрированный воротник
      add(new THREE.ConeGeometry(.1, .22, 20), red, 0, headTop + .1, 0, { r: [0, 0, .12] });
      add(new THREE.SphereGeometry(.035, 10, 8), gold, .02, headTop + .22, 0);
      add(new THREE.SphereGeometry(.036, 12, 10), red, 0, hy - hr * .05, hr * 1.02);
      add(new THREE.TorusGeometry(br * .62, .03, 8, 22), cream, 0, bt + bh, 0, { r: [Math.PI / 2, 0, 0] });
      break;
    case 6: // курортник: соломенная шляпа и очки
      add(new THREE.CylinderGeometry(.24, .24, .014, 32), M(0xe8c868), 0, headTop - .01, 0);
      add(new THREE.CylinderGeometry(.1, .11, .09, 24), M(0xe8c868), 0, headTop + .04, 0);
      add(new THREE.CylinderGeometry(.113, .113, .03, 24), red, 0, headTop + .015, 0);
      [-1, 1].forEach(s => add(new THREE.CylinderGeometry(.04, .04, .012, 14), ink, s * hr * .36, hy + hr * .08, hr * 1.0, { r: [Math.PI / 2, 0, 0] }));
      break;
    case 7: // швейцар: котелок и пышные усы
      add(new THREE.SphereGeometry(hr * .9, 22, 10, 0, 6.283, 0, 1.4), ink, 0, headTop - .06, 0, { s: [1, .85, 1] });
      add(new THREE.CylinderGeometry(.17, .17, .014, 26), ink, 0, headTop - .06, 0);
      [-1, 1].forEach(s => add(new THREE.SphereGeometry(.05, 10, 8), ink, s * .05, hy - hr * .17, hr * .96, { s: [1.3, .5, .6] }));
      add(new THREE.CylinderGeometry(.012, .012, .08, 6), gold, br * .7, bt + bh * .7, br * .7);
      break;
  }
  return g;
}

/* ---------- кубик ---------- противоположные грани дают 7: 1/6 (вверх/вниз), 2/5 (+z/−z), 3/4 (+x/−x) */
export const FACE_NORMAL = { 1: new V3(0, 1, 0), 6: new V3(0, -1, 0), 2: new V3(0, 0, 1), 5: new V3(0, 0, -1), 3: new V3(1, 0, 0), 4: new V3(-1, 0, 0) };
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
export function makeDie(size = .62) {
  const g = new THREE.Group(), half = size / 2;
  const cube = new THREE.Mesh(new RoundedBoxGeometry(size, size, size, 4, size * .14), toonMat(0xfbf1d2)); cube.castShadow = cube.receiveShadow = true; g.add(cube);
  const pipG = new THREE.CylinderGeometry(size * .085, size * .085, size * .03, 20).rotateX(Math.PI / 2), pm = toonMat(0x17120e), Z = new V3(0, 0, 1);
  for (let v = 1; v <= 6; v++) {
    const n = FACE_NORMAL[v], a = Math.abs(n.y) > .9 ? new V3(1, 0, 0) : new V3(0, 1, 0);
    const u = a.clone().cross(n).normalize(), w = n.clone().cross(u), q = new THREE.Quaternion().setFromUnitVectors(Z, n);
    PIPS[v].forEach(([x, y]) => { const p = new THREE.Mesh(pipG, v === 1 ? toonMat(0xd9341f) : pm); p.position.copy(n).multiplyScalar(half - size * .004).addScaledVector(u, x * size * .24).addScaledVector(w, y * size * .24); p.quaternion.copy(q); if (v === 1) p.scale.set(1.5, 1.5, 1); g.add(p); });
  }
  return g;
}

/* ---------- колода карт ---------- */
export function makeDeck(texture, color) {
  const g = new THREE.Group(), N = 7;
  for (let k = 0; k < N; k++) { const c = new THREE.Mesh(new RoundedBoxGeometry(1.1, .03, 1.58, 2, .012), toonMat(color)); c.position.y = .015 + k * .03; c.rotation.y = (k % 2 ? 1 : -1) * k * .012; c.castShadow = c.receiveShadow = true; g.add(c); }
  const top = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.45).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: texture, roughness: .9 }));
  top.position.y = N * .03 + .002; top.rotation.y = (N - 1) % 2 ? .06 : -.06; g.add(top);
  return g;
}

/* ---------- рамка на плоскости XZ ---------- */
export function frameGeo(w, d, t) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, -d / 2); s.lineTo(w / 2, -d / 2); s.lineTo(w / 2, d / 2); s.lineTo(-w / 2, d / 2); s.closePath();
  const h = new THREE.Path();
  h.moveTo(-w / 2 + t, -d / 2 + t); h.lineTo(-w / 2 + t, d / 2 - t); h.lineTo(w / 2 - t, d / 2 - t); h.lineTo(w / 2 - t, -d / 2 + t); h.closePath();
  s.holes.push(h);
  return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
}
