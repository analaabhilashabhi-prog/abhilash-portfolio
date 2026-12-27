/*
 * The poses of the hero's orb (Sculpture.tsx). The orb is one body made of fourteen pieces that melt
 * into each other where they touch. A piece is a rounded block or a rounded disc (a ball is a block
 * of no size), so any pose can flow into any other:
 *   0  the orb itself
 *   1  S&OP: the year seen from above, twelve months standing in a ring; demand travels round it as
 *      a wave, and the plan at the centre rides at their level
 *   2  Data Analytics: a bar chart coming toward the viewer, its trend a line over the bars, and a
 *      bead that reads along it
 *   3  Automation: three gears, truly meshed, driving each other
 *   4  AI Enablement: a core joined to six nodes, a thought running out along one arm at a time
 */
export const PIECES = 14;

export type Piece = {
  p: [number, number, number];          // centre
  r: number;                            // rounding
  h: [number, number, number];          // half size, before rounding
  disc: number;                         // 0 block, 1 disc facing the viewer
  q: [number, number, number, number];  // turn
};
export type Pose = {
  count: number;    // pieces in use once settled
  melt: number;     // how far apart pieces start to join
  wobble: number;   // how much the surface moves
  yaw: number; pitch: number;
  bores: [number, number, number][]; // x, y, radius of the holes through the gears
};

/* The cursor as the forms feel it: across the panel, and how present it is. */
export type Touch = { x: number; on: number };

export const makePieces = (): Piece[] =>
  Array.from({ length: PIECES }, () => ({ p: [0, 0, 0], r: 0.1, h: [0, 0, 0], disc: 0, q: [0, 0, 0, 1] }));

const NO_BORE: [number, number, number] = [0, 0, -0.4];
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

function set(o: Piece, x: number, y: number, z: number, r: number, hx = 0, hy = 0, hz = 0, angle = 0, disc = 0) {
  o.p[0] = x; o.p[1] = y; o.p[2] = z; o.r = r;
  o.h[0] = hx; o.h[1] = hy; o.h[2] = hz; o.disc = disc;
  o.q[0] = 0; o.q[1] = 0; o.q[2] = Math.sin(angle / 2); o.q[3] = Math.cos(angle / 2);
}
/* Pieces a pose has no use for wait inside one it does. */
function tuck(out: Piece[], from: number, hosts: number) {
  for (let i = from; i < PIECES; i++) {
    const a = out[i % hosts];
    set(out[i], a.p[0], a.p[1], a.p[2], Math.min(0.04, a.r));
  }
}

function orb(out: Piece[], t: number): Pose {
  const breath = 0.012 * Math.sin(t * 1.25);
  set(out[0], 0, 0, 0, 0.74 + breath);
  // two slow muscles under the skin
  set(out[1], Math.cos(t * 0.43) * 0.3, Math.sin(t * 0.57) * 0.26, Math.sin(t * 0.39) * 0.3, 0.5);
  set(out[2], Math.cos(t * 0.31 + 2.4) * 0.3, Math.sin(t * 0.47 + 1.7) * 0.3, Math.cos(t * 0.53) * 0.26, 0.5);
  // now and then a drop leaves the body, arcs over it and is taken back
  const T = t / 7, n = Math.floor(T), u = T - n;
  const out_ = Math.sin(Math.PI * smooth((u - 0.4) / 0.55)), a = n * 2.4 + 0.5 + u * 2.2;
  const d = 0.45 + 0.68 * out_;
  set(out[3], Math.cos(a) * d, Math.sin(a) * d * 0.85, 0.25, 0.09);
  for (let i = 4; i < PIECES; i++) set(out[i], 0, 0, 0, 0.3);
  return { count: 4, melt: 0.26, wobble: 0.03, yaw: Math.sin(t * 0.2) * 0.3, pitch: 0.05, bores: [NO_BORE, NO_BORE, NO_BORE] };
}

/* How much a place answers the cursor: `x` is where it stands across the panel. */
const near = (touch: Touch, x: number, reach: number) => touch.on * Math.exp(-(((touch.x - x) / reach) ** 2));

function year(out: Piece[], t: number, touch: Touch): Pose {
  const yaw = t * 0.16, R = 0.86, base = -0.42;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R;
    // one season and a smaller one inside it, both going round
    const wave = 0.5 + 0.5 * Math.sin(a - t * 0.8), minor = 0.5 + 0.5 * Math.sin(2 * a + t * 0.5 + 1);
    const across = x * Math.cos(yaw) + z * Math.sin(yaw);
    const h = 0.14 + 0.5 * wave * wave * (3 - 2 * wave) + 0.08 * minor + 0.16 * near(touch, across, 0.3);
    sum += h;
    // a slab standing on the ring, its face to the centre
    const o = out[1 + i];
    set(o, x, base + h / 2, z, 0.035, 0.055, h / 2 - 0.035, 0.125);
    o.q[1] = Math.sin(-a / 2); o.q[2] = 0; o.q[3] = Math.cos(a / 2);
  }
  set(out[0], 0, base + sum / 12 + 0.06 + 0.05 * Math.sin(t * 0.8), 0, 0.34);
  set(out[13], out[0].p[0], out[0].p[1], 0, 0.1);
  return { count: 13, melt: 0.05, wobble: 0, yaw, pitch: 0.74 + 0.06 * Math.sin(t * 0.3), bores: [NO_BORE, NO_BORE, NO_BORE] };
}

function chart(out: Piece[], t: number, touch: Touch): Pose {
  const base = -0.68, yaw = -0.62 + Math.sin(t * 0.28) * 0.16, gap = 0.37;
  // the reader glides along the line and back, never stopping
  const at = 2 - 2.15 * Math.cos(t * 0.62);
  const rest = [0.3, 0.54, 0.46, 0.78, 1.02];
  const x = (i: number) => (i - 2) * gap;
  const h: number[] = [];
  for (let i = 0; i < 5; i++) {
    h[i] = rest[i] + 0.06 * Math.sin(t * 0.7 + i * 1.3) + 0.1 * Math.exp(-(((i - at) / 0.75) ** 2)) + 0.2 * near(touch, x(i) * Math.cos(yaw), 0.22);
    set(out[i], x(i), base + h[i] / 2, 0, 0.05, 0.1, h[i] / 2 - 0.05, 0.13);
  }
  const line = (i: number) => base + h[i] + 0.27;
  for (let i = 0; i < 4; i++) {
    const dx = gap, dy = line(i + 1) - line(i);
    set(out[5 + i], x(i) + dx / 2, line(i) + dy / 2, 0, 0.026, Math.hypot(dx, dy) / 2, 0, 0, Math.atan2(dy, dx));
  }
  const u = Math.min(4, Math.max(0, at)), k = Math.min(3, Math.floor(u)), f = u - k;
  set(out[9], x(k) + gap * f, line(k) + (line(k + 1) - line(k)) * f, 0, 0.088);
  tuck(out, 10, 5);
  return { count: 10, melt: 0.05, wobble: 0, yaw, pitch: 0.3 + Math.sin(t * 0.37) * 0.07, bores: [NO_BORE, NO_BORE, NO_BORE] };
}

function gears(out: Piece[], t: number): Pose {
  const S = 0.94, ax = -0.24, ay = -0.1, gap = 0.9;
  const spin = t * 0.42;
  const wheel = (first: number, bars: number, cx: number, cy: number, hub: number, tip: number, w: number, angle: number) => {
    set(out[first], cx * S, cy * S, 0, 0.035, (hub - 0.035) * S, (hub - 0.035) * S, 0.1, angle, 1);
    for (let i = 0; i < bars; i++)
      set(out[first + 1 + i], cx * S, cy * S, 0, 0.03, (tip - 0.03) * S, (w - 0.03) * S, 0.06, angle + (i * Math.PI) / bars);
  };
  // ten teeth drive two wheels of six; each small wheel is phased so a gap meets every tooth
  const small = (dir: number) => dir + Math.PI + Math.PI / 6 - (spin - dir) * (10 / 6);
  const d1 = -0.56, d2 = 1.02;
  const bx = ax + Math.cos(d1) * gap, by = ay + Math.sin(d1) * gap;
  const cx = ax + Math.cos(d2) * gap, cy = ay + Math.sin(d2) * gap;
  wheel(0, 5, ax, ay, 0.47, 0.62, 0.075, spin);
  wheel(6, 3, bx, by, 0.24, 0.385, 0.07, small(d1));
  wheel(10, 3, cx, cy, 0.24, 0.385, 0.07, small(d2));
  return {
    count: 14, melt: 0.035, wobble: 0, yaw: 0.5 + Math.sin(t * 0.33) * 0.16, pitch: 0.14,
    bores: [[ax * S, ay * S, 0.2], [bx * S, by * S, 0.095], [cx * S, cy * S, 0.095]],
  };
}

const ARMS: [number, number, number][] = [
  [0.86, 0.3, 0.35], [-0.72, 0.62, 0.2], [-0.82, -0.42, 0.3], [0.5, -0.8, 0.25], [0.24, 0.86, -0.4], [-0.1, -0.35, -0.92],
];
function mind(out: Piece[], t: number): Pose {
  const beat = 0.95, f = t / beat, n = Math.floor(f), u = f - n;
  const active = ((n * 5) % 6 + 6) % 6, before = (((n - 1) * 5) % 6 + 6) % 6;
  // the core draws in, then sends
  set(out[0], 0, 0, 0, 0.32 + 0.035 * Math.exp(-u * 6) - 0.02 * smooth((u - 0.7) / 0.3));
  const run = smooth(u / 0.72);
  for (let i = 0; i < 6; i++) {
    const a = ARMS[i], w = t * 0.6 + i * 1.9;
    const x = a[0] + 0.05 * Math.sin(w), y = a[1] + 0.05 * Math.cos(w * 1.1), z = a[2] + 0.05 * Math.sin(w * 0.8);
    const lit = i === active ? smooth((u - 0.62) / 0.2) : i === before ? Math.exp(-u * 3.2) : 0;
    set(out[1 + i], x, y, z, 0.145 + (i % 3) * 0.018 + 0.055 * lit);
    const l = Math.hypot(x, y, z), o = out[7 + i];
    set(o, x / 2, y / 2, z / 2, 0.03, l / 2);
    // turn the x axis onto the arm
    const qw = 1 + x / l, m = Math.hypot(qw, z / l, y / l) || 1;
    o.q[0] = 0; o.q[1] = -z / l / m; o.q[2] = y / l / m; o.q[3] = qw / m;
    if (i === active) set(out[13], x * run, y * run, z * run, 0.085);
  }
  return { count: 14, melt: 0.13, wobble: 0.006, yaw: t * 0.28, pitch: 0.12 + Math.sin(t * 0.4) * 0.1, bores: [NO_BORE, NO_BORE, NO_BORE] };
}

/* What it pulls itself into between two poses: a tight ball, every piece in it. */
export function gathered(out: Piece[]) {
  for (let i = 0; i < PIECES; i++) {
    const a = i * 2.39996, y = 1 - (2 * (i + 0.5)) / PIECES, r = Math.sqrt(1 - y * y);
    set(out[i], Math.cos(a) * r * 0.2, y * 0.2, Math.sin(a) * r * 0.2, 0.36);
  }
}

export const POSES: ((out: Piece[], t: number, touch: Touch) => Pose)[] = [orb, year, chart, gears, mind];
