import * as THREE from 'three';
import { TOON_RAMP, HEX, LINE } from './style.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------- сел-шейдинг: три ступени света + тушь по контуру ---------- */
const ramp = new THREE.DataTexture(new Uint8Array(TOON_RAMP.flatMap(c => [...c, 255])), 3, 1);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
export const toonMat = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...o });

const cache = new Map();
export function toonify(root) {            // заменяет все PBR-материалы в поддереве на toon
  root.traverse(o => {
    const m = o.material;
    if (!o.isMesh || !m || !m.isMeshStandardMaterial) return;
    if (!cache.has(m)) cache.set(m, new THREE.MeshToonMaterial({ color: m.color, map: m.map, gradientMap: ramp, side: m.side, transparent: m.transparent, opacity: m.opacity,
      polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits }));
    o.material = cache.get(m);
  });
}

const hulls = new WeakMap(), oMats = new Map();
function hullGeo(g) {                      // сглаженные нормали, чтобы контур не рвался на рёбрах кубов
  if (!hulls.has(g)) { const c = g.clone(); c.deleteAttribute('normal'); c.deleteAttribute('uv'); const h = mergeVertices(c, 1e-3); h.computeVertexNormals(); hulls.set(g, h); }
  return hulls.get(g);
}
function oMat(t, c) {
  const k = t + ':' + c;
  if (!oMats.has(k)) {
    const m = new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide });
    m.customProgramCacheKey = () => 'outline';
    m.onBeforeCompile = s => {
      s.uniforms.uT = { value: t };
      s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(normal) * uT;');
    };
    oMats.set(k, m);
  }
  return oMats.get(k);
}
export function outline(root, t = .02, c = HEX.ink) {
  const list = []; root.traverse(o => { if (o.isMesh && !o.userData.ol && o.material && !o.material.isMeshBasicMaterial) list.push(o); });
  list.forEach(o => { const h = new THREE.Mesh(hullGeo(o.geometry), oMat(t * LINE, c)); h.userData.ol = true; h.raycast = () => {}; o.add(h); });
}

/* ---------- декор стола ---------- */
function part(g, geo, color, x, y, z, ry = 0) { const m = new THREE.Mesh(geo, toonMat(color)); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; g.add(m); return m; }
const done = (g, t = .02) => { outline(g, t); return g; };

export function makeTree(s = 1, fall = 0) {
  const g = new THREE.Group();
  part(g, new THREE.CylinderGeometry(.07, .09, .36, 8), 0x7a4e2d, 0, .18, 0);
  [[.44, .55], [.34, .78], [.23, 1.0]].forEach(([r, y], i) => part(g, new THREE.ConeGeometry(r, .5, 8), fall ? (i % 2 ? 0xe39a2a : 0xcf6a22) : (i % 2 ? 0x4f9c3f : 0x3a8a37), 0, y, 0));
  g.scale.setScalar(s); g.userData.sway = 1; return done(g);
}
export function makeCoins(n = 8) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) part(g, new THREE.CylinderGeometry(.21, .21, .06, 20), i % 2 ? 0xf2b51d : 0xe0a21a, (i % 3 - 1) * .012, .03 + i * .062, (i % 2) * .012);
  return done(g, .014);
}
export function makeLamp() {
  const g = new THREE.Group();
  part(g, new THREE.CylinderGeometry(.04, .06, 1.1, 8), 0x2b2b28, 0, .55, 0);
  part(g, new THREE.SphereGeometry(.16, 14, 10), 0xffe9a8, 0, 1.18, 0);
  return done(g);
}
export function makeCity() {
  const g = new THREE.Group();
  [[-2.4, .9, .8, 0xd9b38c, 0xc8372d], [-1.0, 1.3, .9, 0xa9d6ea, 0x1f4e9c], [.5, .7, .8, 0xe8c26a, 0x8a5a3c], [1.9, 1.1, .85, 0xd6859f, 0x2d9a57], [3.2, .8, .7, 0xcfe0c6, 0xe8872b]].forEach(([x, h, w, wall, roof]) => {
    part(g, new THREE.BoxGeometry(w, h, w), wall, x, h / 2, 0);
    part(g, new THREE.ConeGeometry(w * .78, .4, 4), roof, x, h + .2, 0, Math.PI / 4);
  });
  return done(g, .022);
}
export function makeHouse(color) {         // маркер «куплено» на клетке
  const g = new THREE.Group();
  part(g, new THREE.BoxGeometry(.17, .12, .17), 0xf3ecd8, 0, .06, 0);
  part(g, new THREE.ConeGeometry(.14, .11, 4), color, 0, .175, 0, Math.PI / 4);
  return done(g, .008);
}

export function makeCottage(wall, roof, s = 1) {
  const g = new THREE.Group();
  part(g, new THREE.BoxGeometry(1, .62, .8), wall, 0, .31, 0);
  part(g, new THREE.ConeGeometry(.78, .5, 4), roof, 0, .87, 0, Math.PI / 4);
  part(g, new THREE.BoxGeometry(.16, .34, .03), 0x5a3a1c, 0, .17, .41);
  part(g, new THREE.BoxGeometry(.14, .3, .14), 0x8a5a3c, .3, 1.0, -.1);
  g.scale.setScalar(s * .8); return done(g, .03);
}
export function makeWindmill() {
  const g = new THREE.Group();
  part(g, new THREE.CylinderGeometry(.32, .5, 1.5, 10), 0xf1e2b8, 0, .75, 0);
  part(g, new THREE.ConeGeometry(.42, .5, 10), 0xc4301f, 0, 1.75, 0);
  const hub = new THREE.Group(); hub.position.set(0, 1.35, .45); g.add(hub);
  for (let i = 0; i < 4; i++) { const b = part(hub, new THREE.BoxGeometry(.16, 1.3, .04), 0xf8ecc8, 0, 0, 0); b.geometry.translate(0, .65, 0); b.rotation.z = i * Math.PI / 2; }
  part(hub, new THREE.SphereGeometry(.1, 8, 8), 0x1a120b, 0, 0, .04);
  g.userData.spin = hub; return done(g, .028);
}
export function makeCloud() {
  const g = new THREE.Group();
  [[0, 0, 0, .7], [.7, -.1, .1, .55], [-.7, -.12, 0, .5], [.2, .25, 0, .5]].forEach(([x, y, z, r]) => part(g, new THREE.SphereGeometry(r, 14, 10), 0xfaf1d4, x, y, z).castShadow = false);
  g.userData.drift = 1; return done(g, .035);
}
export function makeHill(r, c) {
  const g = new THREE.Group(); part(g, new THREE.SphereGeometry(r, 26, 14), c, 0, 0, 0).scale.y = .38; return done(g, .05);
}

// театральный занавес-драпировка у края сцены: складки из вертикальных цилиндров, золотая кисть
export function makeCurtain() {
  const g = new THREE.Group(), h = 26;
  for (let k = 0; k < 7; k++) {
    const r = .75 + (k % 2) * .15, c = part(g, new THREE.CylinderGeometry(r, r, h * (1 - k * .045), 10, 1, false, 0, Math.PI), k % 2 ? 0xc22f1c : 0xd9341f, -k * 1.15, h * (1 - k * .045) / 2, k * .12);
    c.rotation.y = Math.PI / 2 * 3; c.castShadow = false;
  }
  part(g, new THREE.SphereGeometry(.42, 12, 10), 0xe8b01c, -7.4, 3.4, .5).castShadow = false;
  part(g, new THREE.CylinderGeometry(.08, .08, 1.6, 6), 0xe8b01c, -7.4, 4.6, .5).castShadow = false;
  return done(g, .05);
}
