// Раскладка 40 клеток на плоскости XZ. Ось Y — вверх, камера смотрит с +Z.
// Клетка 0 (СТАРТ) — правый нижний угол, дальше против часовой стрелки по экрану
// (вдоль нижней стороны влево) — так же, как в 2D-версии.
export const CORNER = 1.6;                  // сторона угловой клетки
export const EDGE = 0.9;                    // ширина обычной клетки
export const SIZE = 2 * CORNER + 9 * EDGE;  // сторона всей доски = 11.3
export const EDGE_PLANE = EDGE - 0.11;      // размер текстуры внутри клетки (с рамкой)
export const CORNER_PLANE = CORNER - 0.11;

const H = SIZE / 2;

// q: 0 — низ, 1 — лево, 2 — верх, 3 — право
// rotY — поворот текстуры так, чтобы «верх» текста смотрел к центру доски
export function tileLayout(i) {
  const k = i % 10, q = Math.floor(i / 10) % 4, corner = k === 0;
  if (corner) {
    const x = (q === 0 || q === 3 ? 1 : -1) * (H - CORNER / 2);
    const z = (q === 0 || q === 1 ? 1 : -1) * (H - CORNER / 2);
    return { x, z, sx: CORNER, sz: CORNER, rotY: 0, corner, q, k };
  }
  const m = CORNER + EDGE * (k - 0.5);      // расстояние от внешнего края до центра клетки
  const c = H - CORNER / 2;                 // центр ряда по «глубине»
  if (q === 0) return { x: H - m, z: c, sx: EDGE, sz: CORNER, rotY: 0, corner, q, k };
  if (q === 1) return { x: -c, z: H - m, sx: CORNER, sz: EDGE, rotY: -Math.PI / 2, corner, q, k };
  if (q === 2) return { x: -H + m, z: -c, sx: EDGE, sz: CORNER, rotY: Math.PI, corner, q, k };
  return { x: c, z: -H + m, sx: CORNER, sz: EDGE, rotY: Math.PI / 2, corner, q, k };
}

// Смещение фигурки внутри клетки (до 8 игроков на одной клетке)
const SLOT = [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1.2], [0, 1.2], [-1.2, 0], [1.2, 0]];
export function slotOffset(i, slot) {
  const L = tileLayout(i), s = SLOT[slot % 8], k = L.corner ? 0.34 : 0.2;
  return [s[0] * k, s[1] * k];
}
