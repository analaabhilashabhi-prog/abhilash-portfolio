import { useEffect, useRef } from 'react';

/*
 * The hero's living diagram. The same dots draw the work, figure by figure:
 *   0  a sphere: the studio's mark, turning slowly
 *   1  S&OP: twelve months of demand, supply following it a step behind, one plan line over both
 *   2  Data Analytics: records on a scatter with their trend; a ruler sweeps the view, lifting
 *      the records under it, and the headline bar above fills to where it stands
 *   3  Automation: an order enters once and travels station to station, splitting across two
 *      warehouses and meeting again in the ledger
 *   4  AI Enablement: a small network; signals fire through its layers and light what they cross
 * Every figure keeps moving while it holds. Changing figure, each dot travels from wherever it is
 * to its place in the next, the wave sweeping left to right. Dots are true circles drawn at the
 * screen's pixel density; the cursor parts them; a click asks for the next figure.
 */

type D = [number, number, number, number]; // x, y (-1..1), size, alpha

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const HIDE: D = [0, 0.9, 0, 0];

function figureSphere(N: number) {
  return (i: number, t: number): D => {
    const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * GOLDEN + t * 0.22;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const pitch = -0.32, cy = Math.cos(pitch), sy = Math.sin(pitch);
    const y2 = y * cy - z * sy, z2 = y * sy + z * cy;
    const f = 3.4 / (3.4 - z2), depth = (z2 + 1) / 2;
    return [x * 0.78 * f, y2 * 0.78 * f, (0.7 + depth * 0.55) * f, 0.16 + depth * 0.84];
  };
}

/* S&OP: demand columns (solid), supply columns a step behind (soft), capacity as a faint grid,
   and the plan line riding over the months. */
function figurePlan() {
  const M = 10, H = 12, dy = 0.088, base = 0.62;
  const colX = (m: number) => -0.84 + m * (1.68 / (M - 1));
  const demand = (m: number, t: number) => 3.4 + 4.4 * (0.5 + 0.5 * Math.sin(m * 0.72 + t * 0.55)) + 1.8 * (0.5 + 0.5 * Math.sin(m * 1.7 + 1.3));
  const stacks = M * 2 * H, line = 56, axis = 44;
  return (i: number, t: number): D => {
    if (i < stacks) {
      const m = Math.floor(i / (2 * H)), s = Math.floor(i / H) % 2, k = i % H;
      const h = s === 0 ? demand(m, t) : demand(m, t - 1.1);
      const x = colX(m) + (s === 0 ? -0.036 : 0.036), y = base - k * dy;
      const fill = Math.min(1, Math.max(0, h - k));
      const a = s === 0 ? 0.08 + 0.92 * fill : 0.08 + 0.42 * fill;
      return [x, y, 0.62 + 0.38 * fill, a];
    }
    if (i < stacks + line) {
      const u = (i - stacks) / (line - 1), mf = u * (M - 1);
      const m0 = Math.floor(mf), m1 = Math.min(M - 1, m0 + 1), w = smooth(mf - m0);
      const h = demand(m0, t - 0.55) * (1 - w) + demand(m1, t - 0.55) * w;
      return [colX(0) + u * (colX(M - 1) - colX(0)), base - h * dy - 0.14, 0.62, 1];
    }
    if (i < stacks + line + axis) {
      const u = (i - stacks - line) / (axis - 1);
      return [-0.9 + u * 1.8, base + 0.1, 0.4, 0.35];
    }
    return HIDE;
  };
}

/* Data Analytics: a scatter with its trend; the ruler sweeps and the records under it rise; the
   headline bar above fills to the ruler: a number traced back to the records behind it. */
function figureInsight() {
  const P = 150, trend = 54, rule = 28, head = 46, axisX = 42, axisY = 28;
  const yTrend = (x: number) => 0.42 - 0.62 * ((x + 0.84) / 1.68) - 0.18 * Math.sin((x + 0.84) * 2.1);
  return (i: number, t: number): D => {
    const sweep = 0.5 + 0.5 * Math.sin(t * 0.42 - Math.PI / 2);
    const xr = -0.84 + 1.68 * sweep;
    if (i < P) {
      const x = -0.84 + 1.68 * hash(i + 3);
      const spread = (hash(i + 91) - 0.5) * 0.52 * (0.55 + 0.45 * hash(i + 7));
      const y = yTrend(x) + spread + 0.012 * Math.sin(t * 1.3 + i);
      const near = Math.max(0, 1 - Math.abs(x - xr) / 0.09);
      return [x, y - near * 0.05, 0.72 + near * 1.05, 0.4 + near * 0.6];
    }
    let j = i - P;
    if (j < trend) { const x = -0.84 + (j / (trend - 1)) * 1.68; return [x, yTrend(x), 0.5, 1]; }
    j -= trend;
    if (j < rule) return [xr, -0.62 + (j / (rule - 1)) * 1.28, 0.42, 0.32];
    j -= rule;
    if (j < head) {
      const u = j / (head - 1), on = u <= sweep + 0.001;
      return [-0.84 + u * 1.68, -0.82, on ? 0.9 : 0.55, on ? 1 : 0.14];
    }
    j -= head;
    if (j < axisX) return [-0.9 + (j / (axisX - 1)) * 1.8, 0.74, 0.42, 0.3];
    j -= axisX;
    if (j < axisY) return [-0.92, -0.62 + (j / (axisY - 1)) * 1.36, 0.42, 0.3];
    return HIDE;
  };
}

/* Automation: intake -> check -> two warehouses -> ledger. Packets travel the tracks and rest a
   beat in each station, which answers with a pulse. */
function figureFlow() {
  const nodes: [number, number][] = [[-0.8, 0], [-0.3, 0], [0.22, -0.42], [0.22, 0.42], [0.76, 0]];
  const routes = [[0, 1, 2, 4], [0, 1, 3, 4]];
  const links: [number, number][] = [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4]];
  const G = 5, per = G * G, nodeDots = nodes.length * per, perLink = 20, trackDots = links.length * perLink, K = 30;
  const packet = (k: number, t: number): [number, number, number] => {
    const route = routes[k % 2];
    const p = (t * 0.1 + k / K) % 1;
    const legs = route.length - 1, f = p * legs, leg = Math.min(legs - 1, Math.floor(f));
    const w = f - leg, travel = smooth((w - 0.22) / 0.78);
    const A = nodes[route[leg]], B = nodes[route[leg + 1]];
    const resting = w < 0.22 ? route[leg] : travel > 0.97 ? route[leg + 1] : -1;
    return [A[0] + (B[0] - A[0]) * travel, A[1] + (B[1] - A[1]) * travel, resting];
  };
  let stamp = -1;
  const pulse = new Array(nodes.length).fill(0);
  const packets: [number, number, number][] = [];
  return (i: number, t: number): D => {
    if (t !== stamp) {
      stamp = t;
      pulse.fill(0);
      for (let k = 0; k < K; k++) { const q = packet(k, t); packets[k] = q; if (q[2] >= 0) pulse[q[2]] += 1; }
    }
    if (i < nodeDots) {
      const n = Math.floor(i / per), g = i % per, gx = g % G, gy = Math.floor(g / G);
      const lit = Math.min(1, pulse[n] / 3);
      const s = 0.058 + lit * 0.01;
      return [nodes[n][0] + (gx - (G - 1) / 2) * s, nodes[n][1] + (gy - (G - 1) / 2) * s, 0.7 + lit * 0.3, 0.55 + lit * 0.45];
    }
    let j = i - nodeDots;
    if (j < trackDots) {
      const [a, b] = links[Math.floor(j / perLink)], u = ((j % perLink) + 0.5) / perLink;
      const A = nodes[a], B = nodes[b];
      const x = A[0] + (B[0] - A[0]) * u, y = A[1] + (B[1] - A[1]) * smooth(u);
      return [x, y, 0.4, 0.3];
    }
    j -= trackDots;
    if (j < K) {
      const q = packets[j];
      return [q[0], q[1], 1.35, q[2] >= 0 ? 0.6 : 1];
    }
    return HIDE;
  };
}

/* AI Enablement: layers of nodes, faint links, signals firing through and lighting what they cross. */
function figureMind() {
  const layers = [4, 6, 6, 3];
  const xs = [-0.76, -0.25, 0.25, 0.76];
  const nodes: [number, number, number][] = []; // x, y, layer
  layers.forEach((c, l) => { for (let k = 0; k < c; k++) nodes.push([xs[l], (k - (c - 1) / 2) * (c > 4 ? 0.3 : 0.38), l]); });
  const start = layers.map((_, l) => layers.slice(0, l).reduce((a, b) => a + b, 0));
  const links: [number, number][] = [];
  for (let l = 0; l < layers.length - 1; l++)
    for (let a = 0; a < layers[l]; a++) for (let b = 0; b < layers[l + 1]; b++) links.push([start[l] + a, start[l + 1] + b]);
  const ring = 9, nodeDots = nodes.length * ring, perLink = 4, linkDots = links.length * perLink, S = 14;
  let stamp = -1;
  const glow = new Array(nodes.length).fill(0);
  const sig: [number, number][] = [];
  const signal = (k: number, t: number) => {
    const T = t * 0.32 + k / S, cycle = Math.floor(T), p = T - cycle;
    const pick = (l: number) => start[l] + Math.floor(hash(k * 13.7 + cycle * 3.1 + l * 7.3) * layers[l]);
    const f = p * 3, leg = Math.min(2, Math.floor(f)), w = smooth(f - leg);
    const A = nodes[pick(leg)], B = nodes[pick(leg + 1)];
    return { x: A[0] + (B[0] - A[0]) * w, y: A[1] + (B[1] - A[1]) * w, at: w > 0.9 ? pick(leg + 1) : w < 0.1 ? pick(leg) : -1 };
  };
  return (i: number, t: number): D => {
    if (t !== stamp) {
      stamp = t;
      for (let n = 0; n < glow.length; n++) glow[n] *= 0.9;
      for (let k = 0; k < S; k++) { const s = signal(k, t); sig[k] = [s.x, s.y]; if (s.at >= 0) glow[s.at] = 1; }
    }
    if (i < nodeDots) {
      const n = Math.floor(i / ring), g = i % ring, lit = glow[n];
      if (g === 0) return [nodes[n][0], nodes[n][1], 1.1 + lit * 0.55, 0.75 + lit * 0.25];
      const a = (g / (ring - 1)) * Math.PI * 2 + t * 0.35 * (n % 2 ? 1 : -1), r = 0.062 + lit * 0.016;
      return [nodes[n][0] + Math.cos(a) * r, nodes[n][1] + Math.sin(a) * r, 0.5, 0.45 + lit * 0.55];
    }
    let j = i - nodeDots;
    if (j < linkDots) {
      const [a, b] = links[Math.floor(j / perLink)], u = ((j % perLink) + 1) / (perLink + 1);
      return [nodes[a][0] + (nodes[b][0] - nodes[a][0]) * u, nodes[a][1] + (nodes[b][1] - nodes[a][1]) * u, 0.34, 0.2];
    }
    j -= linkDots;
    if (j < S) return [sig[j][0], sig[j][1], 1.25, 1];
    return HIDE;
  };
}

export function WorkSystem({ shape, className, onAdvance }: { shape: number; className?: string; onAdvance?: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const want = useRef(shape);
  const advance = useRef(onAdvance);
  useEffect(() => { want.current = shape; }, [shape]);
  useEffect(() => { advance.current = onAdvance; }, [onAdvance]);

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const N = 520;
    const figures = [figureSphere(N), figurePlan(), figureInsight(), figureFlow(), figureMind()];

    // The first gathering: every dot comes in from far out to its place on the sphere.
    let from: D[] = Array.from({ length: N }, (_, i) => {
      const a = hash(i + 5) * Math.PI * 2, d = 1.6 + hash(i + 9) * 1.4;
      return [Math.cos(a) * d, Math.sin(a) * d, 0.6, 0];
    });
    let current = 0, start = performance.now() + 200, span = 2000, sweep = 0;
    const now: D[] = from.map((d) => [...d] as D);

    let w = 0, h = 0, dpr = 1, ink = '#000', frame = 0, visible = true;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, px: -9999, py: -9999, on: 0, aim: 0 };
    const t0 = performance.now();

    const size = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(3, window.devicePixelRatio || 1);
      w = r.width; h = r.height;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ink = getComputedStyle(cv).color;
      if (reduced) draw(performance.now());
    };

    const BUCKETS = 8;
    const paths: Path2D[] = [];
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    const draw = (time: number) => {
      const t = (time - t0) / 1000;
      if (want.current !== current) {
        from = now.map((d) => [...d] as D);
        current = want.current;
        start = time; span = 1100; sweep = 420;
      }
      const fig = figures[current] ?? figures[0];
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const S = Math.min(w, h) * 0.46, cx = w / 2 + pointer.x * 6, cy = h / 2 + pointer.y * 6;
      const r0 = Math.max(1.4, S / 104);
      for (let b = 0; b < BUCKETS; b++) paths[b] = new Path2D();
      for (let i = 0; i < N; i++) {
        const target = reduced ? fig(i, 0) : fig(i, t);
        const a = from[i];
        // the change sweeps across: dots further right set off a little later
        const delay = sweep * ((target[0] + 1) / 2) + hash(i) * 120;
        const k = reduced ? 1 : ease(Math.min(1, Math.max(0, (time - start - delay) / span)));
        const d = now[i];
        d[0] = a[0] + (target[0] - a[0]) * k;
        d[1] = a[1] + (target[1] - a[1]) * k;
        d[2] = a[2] + (target[2] - a[2]) * k;
        d[3] = a[3] + (target[3] - a[3]) * k;
        if (d[3] < 0.02 || d[2] < 0.05) continue;
        let sx = cx + d[0] * S, sy = cy + d[1] * S;
        if (pointer.on > 0.01) {
          const dx = sx - pointer.px, dy = sy - pointer.py, dist = Math.hypot(dx, dy), reach = S * 0.36;
          if (dist < reach && dist > 0.01) {
            const push = (1 - dist / reach) ** 2 * S * 0.08 * pointer.on;
            sx += (dx / dist) * push; sy += (dy / dist) * push;
          }
        }
        const r = r0 * d[2];
        const b = Math.min(BUCKETS - 1, Math.floor(d[3] * BUCKETS));
        paths[b].moveTo(sx + r, sy);
        paths[b].arc(sx, sy, r, 0, Math.PI * 2);
      }
      ctx.fillStyle = ink;
      for (let b = 0; b < BUCKETS; b++) {
        ctx.globalAlpha = (b + 0.5) / BUCKETS;
        ctx.fill(paths[b]);
      }
      ctx.globalAlpha = 1;
    };

    const tick = (time: number) => {
      frame = 0;
      pointer.x += (pointer.tx - pointer.x) * 0.06;
      pointer.y += (pointer.ty - pointer.y) * 0.06;
      pointer.on += (pointer.aim - pointer.on) * 0.08;
      draw(time);
      if (visible) frame = requestAnimationFrame(tick);
    };
    const run = () => { if (!frame && visible && !reduced) frame = requestAnimationFrame(tick); };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = cv.getBoundingClientRect();
      pointer.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      pointer.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      pointer.px = e.clientX - r.left; pointer.py = e.clientY - r.top;
      pointer.aim = 1;
    };
    const leave = () => { pointer.tx = 0; pointer.ty = 0; pointer.aim = 0; };
    const click = () => advance.current?.();

    const resize = new ResizeObserver(size);
    resize.observe(cv);
    const theme = new MutationObserver(() => { ink = getComputedStyle(cv).color; if (reduced) draw(performance.now()); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && !document.hidden;
      if (visible) run(); else { cancelAnimationFrame(frame); frame = 0; }
    });
    seen.observe(cv);
    const tab = () => { visible = !document.hidden; if (visible) run(); };
    document.addEventListener('visibilitychange', tab);
    const host = cv.closest('section') ?? cv;
    host.addEventListener('pointermove', move as EventListener);
    host.addEventListener('pointerleave', leave);
    cv.addEventListener('click', click);

    size();
    if (reduced) { from = Array.from({ length: N }, (_, i) => figures[0](i, 0)); draw(performance.now()); } else run();

    // With reduced motion the figure still changes, just without the journey or the life in it.
    let shown = want.current;
    const still = reduced ? window.setInterval(() => {
      if (want.current !== shown) { shown = want.current; from = Array.from({ length: N }, (_, i) => figures[shown](i, 0)); draw(performance.now()); }
    }, 150) : 0;

    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(still);
      resize.disconnect(); theme.disconnect(); seen.disconnect();
      document.removeEventListener('visibilitychange', tab);
      host.removeEventListener('pointermove', move as EventListener);
      host.removeEventListener('pointerleave', leave);
      cv.removeEventListener('click', click);
    };
  }, []);

  return <canvas ref={canvas} className={className} aria-hidden="true" />;
}
