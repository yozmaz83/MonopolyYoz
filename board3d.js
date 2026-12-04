// Three.js-сцена YOZMAZ MONOPOLY: настольная игра на театральной сцене. Игровая логика живёт на сервере; здесь только отрисовка.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HEX, SKY, PAL } from './style.js';
import { SIZE, EDGE_PLANE, CORNER_PLANE, tileLayout, slotOffset } from './layout.js';
import { tileCanvas, centerCanvas, deckCanvas } from './textures.js';
import { toonify, toonMat, outline, makeTree, makeCoins, makeLamp, makeCity, makeHouse, makeCottage, makeWindmill, makeCloud, makeHill, makeCurtain } from './toon.js';
import { makeToken, makeDie, makeDeck, frameGeo, glow, FACE_NORMAL } from './models.js';

const TH = 0.14;      // высота клеток
const PLAT = 0.12;    // верх центральной платформы
const UP = new THREE.Vector3(0, 1, 0);
const wrap = a => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
const ease = u => (u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);

// шрифты системные: достаточно дождаться document.fonts, но не дольше 0.8 с
async function fonts() { try { if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 800))]); } catch (e) { /* не критично */ } }
const loadImg = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });

// живописный задник: плоские слои холмов, лучи, облака, тушевой контур (рисуется один раз)
function backdropCanvas() {
  const w = 1024, h = 400, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#7fb3b8'); sky.addColorStop(.7, '#e9e0b0'); sky.addColorStop(1, '#f3dfa0'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.save(); g.translate(w * .62, h * .72); for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? 'rgba(255,244,190,.35)' : 'rgba(255,244,190,0)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 900, i * Math.PI / 10, (i + 1) * Math.PI / 10); g.fill(); } g.restore();
  g.lineWidth = 5; g.strokeStyle = '#17120e'; g.lineJoin = 'round';
  [['#a9c7a0', .55, 5, 0], ['#7fa07a', .68, 3, 1.7], ['#5f8a55', .8, 2.2, 3.1]].forEach(([c, y, f, ph]) => {
    g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * y + Math.sin(x / w * f * 3.14 + ph) * 32 + Math.sin(x / 41 + ph) * 5); g.lineTo(w, h); g.closePath(); g.fill(); g.stroke();
  });
  g.fillStyle = '#fbf1d2'; [[170, 90], [560, 60], [840, 110]].forEach(([x, y]) => { g.beginPath(); [[0, 0, 34], [38, 8, 26], [-38, 10, 24], [10, -14, 24]].forEach(([dx, dy, r]) => g.arc(x + dx, y + dy, r, 0, 7)); g.fill(); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// деревянный пол сцены
function stageCanvas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#6a4326' : '#744a2a'; g.fillRect(0, i * 32, 256, 32); g.fillStyle = '#17120e'; g.fillRect(0, i * 32, 256, 3); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); return t;
}

export async function createBoard3D(opt) {
  const { canvas, D, onTile, onFail } = opt, quality = opt.quality || 'auto';
  const stage = canvas.parentElement;
  const reduce = opt.reduce === true || (opt.reduce !== false && matchMedia('(prefers-reduced-motion:reduce)').matches);
  const mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 700;
  const low = quality === 'low' || (quality === 'auto' && (mobile && (navigator.hardwareConcurrency || 4) <= 4));   // слабое устройство: без теней, ниже разрешение
  const mark = await loadImg('/brand/mark-ink.png');
  const speed = reduce ? 0.05 : 1;
  await fonts();

  /* ---------- рендерер ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(low ? 1 : Math.min(window.devicePixelRatio || 1, mobile ? 1.75 : 2));
  renderer.shadowMap.enabled = !low; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; onFail && onFail(); });
  let lost = false;

  const scene = new THREE.Scene();
  const sky = document.createElement('canvas'); sky.width = 16; sky.height = 512;
  { const g = sky.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); SKY.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, 16, 512); }
  const skyTex = new THREE.CanvasTexture(sky); skyTex.colorSpace = THREE.SRGBColorSpace; scene.background = skyTex;
  scene.fog = new THREE.Fog(HEX.fog, 40, 110);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 140);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = !reduce; controls.dampingFactor = .08; controls.enablePan = false;
  controls.rotateSpeed = .7; controls.zoomSpeed = .8; controls.minPolarAngle = .15; controls.maxPolarAngle = 1.3;
  controls.target.set(0, 0, .2);
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };
  canvas.style.touchAction = 'none';       // один палец вращает, два — масштаб

  /* ---------- свет ---------- */
  scene.add(new THREE.HemisphereLight(HEX.hemiSky, HEX.hemiGround, 1.5));
  const key = new THREE.DirectionalLight(HEX.key, 2.2); key.position.set(5, 12, 7); key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);   // три ступени света делает toon-рампа, тень — одна, чёткая
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 2, far: 34 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; scene.add(key);

  /* ---------- пол и основание ---------- */
  const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: stageCanvas(), roughness: 1, metalness: 0 }));
  ground.position.y = -.5; ground.receiveShadow = true; scene.add(ground);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(90, 34), new THREE.MeshBasicMaterial({ map: backdropCanvas(), fog: false }));
  back.position.set(0, 10, -30); scene.add(back);
  [-1, 1].forEach(s => { const c = makeCurtain(); c.position.set(s * 21, -.5, -24); c.scale.x = s; scene.add(c); });

  const baseMat = new THREE.MeshStandardMaterial({ color: HEX.wood, roughness: .9 });
  const lower = new THREE.Mesh(new RoundedBoxGeometry(SIZE + 1.0, .3, SIZE + 1.0, 6, .2), baseMat); lower.position.y = -.35;
  const upper = new THREE.Mesh(new RoundedBoxGeometry(SIZE + .5, .2, SIZE + .5, 6, .12), baseMat); upper.position.y = -.1;
  lower.castShadow = lower.receiveShadow = upper.receiveShadow = true; scene.add(lower, upper); outline(lower, .03); outline(upper, .025);

  /* ---------- клетки ---------- */
  const tileMat = new THREE.MeshStandardMaterial({ color: HEX.paper, roughness: .9 });
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const texScale = mobile ? .75 : 1;
  const tiles = [], pickables = [];
  for (let i = 0; i < 40; i++) {
    const L = tileLayout(i), g = new THREE.Group(); g.position.set(L.x, 0, L.z);
    const body = new THREE.Mesh(new RoundedBoxGeometry(L.sx - .04, TH, L.sz - .04, 3, .035), tileMat);
    body.position.y = TH / 2; body.castShadow = body.receiveShadow = true; outline(body, .014);
    const tex = new THREE.CanvasTexture(tileCanvas(i, D, texScale));
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = aniso;
    const pw = L.corner ? CORNER_PLANE : EDGE_PLANE;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(pw, CORNER_PLANE).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: tex, roughness: .85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    plane.position.y = TH + .002; plane.rotation.y = L.rotY; plane.receiveShadow = true;
    body.userData.i = plane.userData.i = i; pickables.push(body, plane);
    g.add(body, plane); scene.add(g);
    tiles.push({ g, L, frame: null, key: '', lift: 0, bump: 1 });
  }

  /* ---------- центр: платформа, логотип, колоды ---------- */
  const plat = new THREE.Mesh(new RoundedBoxGeometry(8.0, PLAT, 8.0, 4, .05), baseMat);
  plat.position.y = PLAT / 2; plat.receiveShadow = true; scene.add(plat); outline(plat, .03);
  const ltex = new THREE.CanvasTexture(centerCanvas(mobile ? 768 : 1024, mark)); ltex.colorSpace = THREE.SRGBColorSpace; ltex.anisotropy = aniso;
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 7.8).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: ltex, roughness: .85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  logo.position.y = PLAT + .001; logo.receiveShadow = true; scene.add(logo);
  const mkDeck = (kind, col, x, z, ry) => {
    const t = new THREE.CanvasTexture(deckCanvas(kind)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
    const d = makeDeck(t, col); d.position.set(x, PLAT, z); d.rotation.y = ry; scene.add(d); outline(d, .012);
  };
  mkDeck('ch', PAL.orange, -2.5, -1.6, -.35);
  mkDeck('cc', PAL.teal, 2.5, 1.6, .35);

  /* ---------- декор стола: город, деревья, монеты, фонарь ---------- */
  const props = new THREE.Group(); scene.add(props);
  const put = (o, x, z, ry = 0, k = 1, y = -.5) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.multiplyScalar(k); props.add(o); return o; };
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const WALL = [0xf1d9a0, 0xe9a38a, 0xa9d0c6, 0xe8c26a, 0xf0e1b6], ROOF = [0xd9341f, 0x2f5f9a, 0xe07a24, 0x4a9aa0, 0x7a4a2b];
  [[-9, -14, 4.2, 0x7fa04a], [2, -16, 5, 0x93a85a], [10, -13, 3.8, 0x7fa04a], [-15, -6, 3.5, 0x93a85a], [15, -4, 3.8, 0x7fa04a]].forEach(([x, z, r, c]) => put(makeHill(r, c), x, z));
  put(makeCity(), 0, -8.2); put(makeWindmill(), 7.6, -8.4, -.4, 1.5);
  put(makeCoins(9), -3.2, 7.4); put(makeCoins(6), -2.5, 7.7); put(makeCoins(12), -2.7, 7.0); put(makeLamp(), 3.6, 7.4);
  for (let i = 0, N = low ? 22 : 46; i < N; i++) {
    const a = rnd() * 6.283, r = 9.6 + rnd() * 6, x = Math.sin(a) * r * 1.05, z = Math.cos(a) * r, q = rnd();
    if (Math.abs(z + 8.2) < 1.6 && Math.abs(x) < 4.6) continue;
    if (q < .55) put(makeTree(.9 + rnd() * .7, rnd() < .3 ? 1 : 0), x, z, rnd() * 6);
    else if (q < .88) put(makeCottage(WALL[i % 5], ROOF[(i * 3) % 5], .8 + rnd() * .5), x, z, a + 3.14);
    else put(makeLamp(), x, z);
  }
  for (let i = 0; i < 6; i++) put(makeCloud(), -16 + i * 6.5 + rnd() * 2, -11 - rnd() * 5, 0, 1 + rnd(), 4.5 + rnd() * 2);

  /* ---------- анимации (твины) ---------- */
  const tweens = new Set();
  const tween = (dur, fn) => new Promise(res => { tweens.add({ t: 0, dur: Math.max(.001, dur * speed), fn, res }); });

  /* ---------- фигурки ---------- */
  const tokens = new Map();
  const slotPos = (idx, slot) => { const L = tileLayout(idx), o = slotOffset(idx, slot); return new THREE.Vector3(L.x + o[0], TH, L.z + o[1]); };
  const ringG = new THREE.RingGeometry(.2, .25, 48).rotateX(-Math.PI / 2);
  let activeId = null;

  function addToken(id, slot, color, idx) {
    if (tokens.has(id)) return;
    const inner = new THREE.Group(); inner.add(makeToken(slot, color));
    const group = new THREE.Group(); group.add(inner); toonify(inner); outline(inner, .018); group.scale.setScalar(.88);
    const marker = new THREE.Mesh(new THREE.OctahedronGeometry(.075), glow(0xe8b01c)); marker.scale.y = 1.5; marker.position.y = .86; marker.visible = false; group.add(marker);
    group.position.copy(slotPos(idx, slot)); scene.add(group);
    tokens.set(id, { group, inner, marker, idx, slot, color, faceTo: 0 });
  }
  const showToken = (id, v) => { const T = tokens.get(id); if (T) T.group.visible = v; };

  // предвосхищение: короткое приседание перед первым прыжком (резиновая пластика)
  async function windup(id) {
    const T = tokens.get(id); if (!T) return;
    await tween(.14, u => { const k = Math.sin(u * Math.PI / 2); T.inner.scale.set(1 + .14 * k, 1 - .22 * k, 1 + .14 * k); });
  }
  async function hop(id, to) {
    const T = tokens.get(id); if (!T) return;
    const from = T.group.position.clone(), dest = slotPos(to, T.slot);
    if (dest.distanceToSquared(from) > 1e-4) T.faceTo = Math.atan2(dest.x - from.x, dest.z - from.z);
    await tween(.17, u => {
      const s = Math.sin(Math.PI * u);
      T.group.position.set(from.x + (dest.x - from.x) * u, TH + s * .26, from.z + (dest.z - from.z) * u);
      T.inner.scale.set(1 - s * .08, 1 + s * .14, 1 - s * .08);
    });
    T.group.position.copy(dest); T.inner.scale.set(1, 1, 1); T.idx = to;
  }
  async function jump(id, to) {
    const T = tokens.get(id); if (!T) return;
    const from = T.group.position.clone(), dest = slotPos(to, T.slot);
    T.faceTo = Math.atan2(dest.x - from.x, dest.z - from.z);
    await tween(.75, u => {
      const e = ease(u);
      T.group.position.set(from.x + (dest.x - from.x) * e, TH + Math.sin(Math.PI * u) * 1.4, from.z + (dest.z - from.z) * e);
      T.inner.rotation.y = u * Math.PI * 2;
    });
    T.inner.rotation.y = 0; T.group.position.copy(dest); T.idx = to; land(id);
  }
  function land(id) {
    const T = tokens.get(id); if (!T) return;
    tiles[T.idx].bump = 0;
    tween(.55, u => { const s = Math.sin(u * Math.PI * 2.4) * Math.pow(1 - u, 1.6); T.inner.scale.set(1 + .2 * s, 1 - .28 * s, 1 + .2 * s); })
      .then(() => T.inner.scale.set(1, 1, 1));
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(T.color), transparent: true, toneMapped: false, depthWrite: false });
    const r = new THREE.Mesh(ringG, m); r.position.set(T.group.position.x, TH + .01, T.group.position.z); scene.add(r);
    tween(.6, u => { r.scale.setScalar(1 + u * 2.6); m.opacity = (1 - u) * .9; }).then(() => { scene.remove(r); m.dispose(); });
  }

  /* ---------- подсветка хода и владельцы ---------- */
  const frames = new Map();
  const frameFor = (L, t) => { const k = `${L.sx}x${L.sz}:${t}`; if (!frames.has(k)) frames.set(k, frameGeo(L.sx - .06, L.sz - .06, t)); return frames.get(k); };
  const turnMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xd9341f), transparent: true, opacity: .9, toneMapped: false, depthWrite: false });
  const turnFrame = new THREE.Mesh(frameFor(tiles[0].L, .07), turnMat); turnFrame.visible = false; scene.add(turnFrame);
  const ownMats = new Map();
  const ownMat = c => { if (!ownMats.has(c)) ownMats.set(c, glow(c, 2)); return ownMats.get(c); };

  function setActive(id, idx) {
    activeId = id;
    tokens.forEach((T, k) => { T.marker.visible = k === id; });
    if (idx >= 0 && id) {
      const L = tiles[idx].L; turnFrame.geometry = frameFor(L, .07); turnFrame.position.set(L.x, TH + .012, L.z); turnFrame.visible = true;
    } else turnFrame.visible = false;
  }
  function setOwners(owner, players) {
    for (let i = 0; i < 40; i++) {
      const o = owner[i], p = o ? players.find(x => x.id === o) : null, k = p ? p.c : '', T = tiles[i];
      if (T.key === k) continue;
      T.key = k;
      if (T.frame) { T.g.remove(T.frame); T.frame = null; }
      if (T.house) { T.g.remove(T.house); T.house = null; }
      if (p) { const f = new THREE.Mesh(frameFor(T.L, .055), ownMat(p.c)); f.position.y = TH + .006; T.g.add(f); T.frame = f;
        const h = makeHouse(p.c); h.position.set(T.L.sx / 2 - .17, TH, T.L.sz / 2 - .17); T.g.add(h); T.house = h; h.scale.setScalar(.01);
        tween(.4, u => h.scale.setScalar(Math.max(.01, ease(u) * 1.0))); }
    }
  }

  /* ---------- кубики ---------- */
  const dieRest = [new THREE.Vector3(-.55, PLAT + .31, .9), new THREE.Vector3(.6, PLAT + .31, .55)];
  const dice = dieRest.map(p => { const mesh = makeDie(.62); mesh.position.copy(p); scene.add(mesh); outline(mesh, .014); return { mesh, gen: 0 }; });
  let diceKey = '';
  function setDice(vals, animate) {
    const key = vals.join(',');
    if (key === diceKey) return;
    diceKey = key;
    vals.forEach((raw, k) => {
      const v = Math.min(6, Math.max(1, (raw | 0) || 1)), D = dice[k], gen = ++D.gen, rest = dieRest[k];
      const qFin = new THREE.Quaternion().setFromAxisAngle(UP, Math.random() * Math.PI * 2)
        .multiply(new THREE.Quaternion().setFromUnitVectors(FACE_NORMAL[v], UP));
      if (!animate) { D.mesh.position.copy(rest); D.mesh.quaternion.copy(qFin); return; }
      const a = Math.random() * Math.PI * 2, off = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(1.6 + k * .3);
      const axis = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize();
      const turns = (4 + Math.random() * 2) * Math.PI, qs = new THREE.Quaternion();
      tween(1.3 + k * .15, u0 => {
        if (gen !== D.gen) return;
        // 0–12%: кубик чуть приподнимается и «замахивается», дальше бросок с отскоками и мягкой остановкой
        if (u0 < .12) { const w = Math.sin(u0 / .12 * Math.PI / 2); D.mesh.position.set(rest.x, rest.y + .35 * w, rest.z); D.mesh.quaternion.copy(qFin).multiply(qs.setFromAxisAngle(axis, .5 * w)); return; }
        const u = (u0 - .12) / .88;
        const f = 1 - u, bounce = 1.5 * f * f * Math.abs(Math.cos(2.5 * Math.PI * u)), slide = 1 - (1 - u) * (1 - u);
        D.mesh.position.set(rest.x + off.x * (1 - slide), rest.y + bounce, rest.z + off.z * (1 - slide));
        qs.setFromAxisAngle(axis, turns * Math.pow(f, 1.4)); D.mesh.quaternion.copy(qs).multiply(qFin);
      });
    });
  }

  /* ---------- камера ---------- */
  let fit = 20, homed = false, moved = false;
  controls.addEventListener('start', () => { moved = true; });
  const home = () => camera.position.setFromSphericalCoords(fit, .92, 0).add(controls.target);
  function resetView() {
    const p0 = camera.position.clone(), t0 = controls.target.clone(), t1 = new THREE.Vector3(0, 0, .2);
    const p1 = new THREE.Vector3().setFromSphericalCoords(fit, .92, 0).add(t1);
    moved = false;
    tween(.8, u => { const e = ease(u); camera.position.lerpVectors(p0, p1, e); controls.target.lerpVectors(t0, t1, e); });
  }

  /* ---------- наезд камеры на клетку (dz сдвигает клетку вверх по экрану, чтобы её не закрывала карточка) ---------- */
  function focus(i, dz = 0) {
    const L = tiles[i].L, p0 = camera.position.clone(), t0 = controls.target.clone();
    const dir = p0.clone().sub(t0).setY(0).normalize().multiplyScalar(dz);
    const t1 = new THREE.Vector3(L.x * .5, 0, L.z * .5).add(dir);
    const p1 = t1.clone().add(p0.clone().sub(t0).setLength(fit * .75)); moved = true;
    tween(.7, u => { const e = ease(u); camera.position.lerpVectors(p0, p1, e); controls.target.lerpVectors(t0, t1, e); });
  }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const vf = THREE.MathUtils.degToRad(camera.fov), hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
    fit = (SIZE / 2 + .7) / Math.tan(Math.min(vf, hf) / 2) * 1.12;
    controls.minDistance = fit * .4; controls.maxDistance = fit * 1.25;
    if (!homed || !moved) { home(); homed = true; }
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  /* ---------- нажатия по клеткам ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let hover = -1, down = null;
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    return hit ? hit.object.userData.i : -1;
  }
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointercancel', () => { down = null; });
  canvas.addEventListener('pointerup', e => {
    if (!down) return;
    const moved2 = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
    if (moved2 < 6 && dt < 500) { const i = pick(e); if (i >= 0 && onTile) onTile(i); }
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || e.buttons) return;
    hover = pick(e); canvas.style.cursor = hover >= 0 ? 'pointer' : 'grab';
  });
  canvas.addEventListener('pointerleave', () => { hover = -1; });

  /* ---------- цикл ---------- */
  let time = 0, last = performance.now();
  function update(dt) {
    time += dt;
    for (const tw of tweens) {
      tw.t += dt; const u = Math.min(1, tw.t / tw.dur); tw.fn(u);
      if (u >= 1) { tweens.delete(tw); tw.res(); }
    }
    tiles.forEach((T, i) => {
      let off = hover === i ? .06 : 0;
      if (T.bump < 1) { T.bump = Math.min(1, T.bump + dt / .5); off += Math.sin(T.bump * Math.PI) * .05 * (1 - T.bump); }
      T.lift += (off - T.lift) * Math.min(1, dt * 16); T.g.position.y = T.lift;
    });
    tokens.forEach((T, id) => {
      T.group.rotation.y += wrap(T.faceTo - T.group.rotation.y) * Math.min(1, dt * 10);
      if (id === activeId) { T.marker.position.y = .86 + Math.sin(time * 3) * .05; T.marker.rotation.y += dt * 2; }
    });
    if (!reduce) props.children.forEach((o, i) => { const u = o.userData; if (u.sway) o.rotation.z = Math.sin(time * 1.3 + i) * .035; if (u.drift) { o.position.x += dt * .25; if (o.position.x > 22) o.position.x = -22; } if (u.spin) u.spin.rotation.z -= dt * .9; });
    if (turnFrame.visible && !reduce) turnMat.opacity = .55 + .35 * Math.sin(time * 4);
  }
  function frame(now) {
    if (lost) return;
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (document.hidden || !stage.clientWidth) return;
    update(dt); controls.update(); renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);

  toonify(scene);
  return { addToken, showToken, setActive, setOwners, windup, hop, jump, land, setDice, resetView, focus, resize };
}
