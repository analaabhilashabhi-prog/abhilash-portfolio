/*
 * Dots: small pictures drawn in dots on a faint grid of their own: a sunflower spiral that
 * turns, an infinity loop with two lights running round it, a dial whose ticks turn, a diamond
 * a wave crosses and an orb rippling from its middle out. Each returns SVG markup filled with
 * currentColor. --d on a dot is its place in the ripple (0..1+); the motion is in telemyr.css.
 */

const SIZE = 28;
const C = SIZE / 2;
const SPACING = 2.4;
const R_FAINT = 0.32;
const R_MAX = 1.12;

const GRID: [number, number][] = [];
for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) GRID.push([C + SPACING * i, C + SPACING * j]);

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const num = (v: number) => {
  const s = v.toFixed(2).replace(/\.?0+$/, '');
  return s === '-0' || s === '' ? '0' : s;
};
const dot = (x: number, y: number, r: number, d: number | null = null, cls = '') =>
  `<circle${cls ? ` class="${cls}"` : ''} cx="${num(x)}" cy="${num(y)}" r="${num(r)}"${d === null ? '' : ` style="--d:${num(d)}"`}/>`;
const dist = (x: number, y: number) => Math.hypot(x - C, y - C);

/* The faint grid, leaving room round the shape's own dots ([x, y, gap]). */
const faint = (keep: [number, number, number][] = []) =>
  GRID.filter(([x, y]) => !keep.some(([a, b, gap]) => Math.hypot(x - a, y - b) < gap))
    .map(([x, y]) => dot(x, y, R_FAINT, null, 'is-off'))
    .join('');

/* A shape on the grid itself, a dot's size carrying the shade. */
const halftone = (value: (x: number, y: number) => number, delay: (x: number, y: number) => number, rmax = R_MAX) =>
  GRID.map(([x, y]) => {
    const v = clamp(value(x, y));
    return v < 0.07 ? dot(x, y, R_FAINT, null, 'is-off') : dot(x, y, R_FAINT + (rmax - R_FAINT) * v ** 0.75, delay(x, y));
  }).join('');

const SHAPES = {
  spiral() {
    const count = 60;
    const R = 10.2;
    const c = R / Math.sqrt(count);
    const golden = Math.PI * (3 - Math.sqrt(5));
    const seeds: string[] = [];
    const keep: [number, number, number][] = [];
    for (let k = 1; k <= count; k++) {
      const r = c * Math.sqrt(k);
      const a = k * golden;
      const x = C + r * Math.cos(a);
      const y = C + r * Math.sin(a);
      const t = r / R;
      const size = 0.22 + 0.78 * t ** 0.9;
      seeds.push(dot(x, y, size, t));
      keep.push([x, y, size + 0.9]);
    }
    return faint(keep) + `<g class="dots__spin dots__spin--slow">${seeds.join('')}</g>`;
  },
  infinity() {
    const a = 10.8;
    const sy = 1.65;
    const raw: [number, number][] = [];
    for (let k = 0; k < 2000; k++) {
      const t = (2 * Math.PI * k) / 2000;
      const s = 1 + Math.sin(t) ** 2;
      raw.push([C + (a * Math.cos(t)) / s, C + (sy * a * Math.sin(t) * Math.cos(t)) / s]);
    }
    const len = [0];
    for (let i = 1; i < raw.length; i++) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    const total = len[len.length - 1];
    const count = 34;
    const out: string[] = [];
    const keep: [number, number, number][] = [];
    let j = 0;
    for (let k = 0; k < count; k++) {
      const target = (total * k) / count;
      while (j < len.length - 1 && len[j + 1] < target) j++;
      const [x, y] = raw[j];
      const cross = Math.exp(-(dist(x, y) ** 2) / 18);
      out.push(dot(x, y, 0.6 + 0.15 * cross, k / count));
      keep.push([x, y, 1.6]);
    }
    return faint(keep) + `<g class="dots__run">${out.join('')}</g>`;
  },
  dial() {
    const RING = 10.3;
    const INNER = 5.3;
    const parts = [dot(C, C, 1.35, 0)];
    const keep: [number, number, number][] = [[C, C, 3]];
    const ring: string[] = [];
    for (let k = 0; k < 12; k++) {
      const ang = (2 * Math.PI * k) / 12;
      const x = C + INNER * Math.cos(ang);
      const y = C + INNER * Math.sin(ang);
      parts.push(dot(x, y, 0.78, 0.45));
      keep.push([x, y, 1.9]);
    }
    for (let k = 0; k < 30; k++) {
      const ang = (2 * Math.PI * k) / 30 - Math.PI / 2;
      const x = C + RING * Math.cos(ang);
      const y = C + RING * Math.sin(ang);
      ring.push(dot(x, y, k % 5 === 0 ? 0.85 : 0.5, k / 30));
      keep.push([x, y, 1.9]);
    }
    const hand = (-62 * Math.PI) / 180;
    ring.push(dot(C + RING * Math.cos(hand), C + RING * Math.sin(hand), 1.3, 0));
    return faint(keep) + parts.join('') + `<g class="dots__spin">${ring.join('')}</g>`;
  },
  diamond() {
    const h = 11.6;
    return halftone(
      (x, y) => {
        const m = Math.abs(x - C) / h + Math.abs(y - C) / h;
        return m > 1.001 ? 0 : 0.25 + 0.75 * (1 - m) ** 0.7;
      },
      (x, y) => (((x - C) / h + (y - C) / h + 2) / 4) * 1.6,
    );
  },
  orb() {
    const R = 11.6;
    return halftone(
      (x, y) => {
        const q = dist(x, y) / R;
        return q >= 1 ? 0 : (1 - q * q) ** 0.85;
      },
      (x, y) => dist(x, y) / R,
      1.2,
    );
  },
};

export type DotShape = keyof typeof SHAPES;
const cache: Partial<Record<DotShape, string>> = {};

export function dotsSvg(shape: DotShape): string {
  cache[shape] ??= `<svg viewBox="0 0 ${SIZE} ${SIZE}" aria-hidden="true" focusable="false">${SHAPES[shape]()}</svg>`;
  return cache[shape]!;
}
