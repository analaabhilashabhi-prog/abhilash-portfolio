import { useEffect, useRef } from 'react';

/*
 * A sphere of dots turning slowly in space. Every dot is a true circle drawn at the screen's own
 * pixel density, so it stays sharp at any zoom. The sphere leans toward the cursor and dots
 * near the cursor step aside. When `shape` changes the same dots travel into another figure:
 *   0 sphere · 1 ring (S&OP) · 2 lattice (Data Analytics) · 3 helix (Automation) · 4 network (AI Enablement)
 */

type P = [number, number, number];

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

function random(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function tilt([x, y, z]: P, ax: number, az = 0): P {
  const cy = Math.cos(ax), sy = Math.sin(ax);
  const y1 = y * cy - z * sy, z1 = y * sy + z * cy;
  const cz = Math.cos(az), sz = Math.sin(az);
  return [x * cz - y1 * sz, x * sz + y1 * cz, z1];
}

function shapes(n: number): P[][] {
  const rnd = random(7);
  const sphere: P[] = Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const a = i * GOLDEN;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
  const ring: P[] = Array.from({ length: n }, (_, i) => {
    const v = (i / n) * Math.PI * 2;
    const u = i * GOLDEN * 3.1;
    const R = 0.74, r = 0.25;
    return tilt([(R + r * Math.cos(u)) * Math.cos(v), r * Math.sin(u), (R + r * Math.cos(u)) * Math.sin(v)], 1.05, 0.28);
  });
  const m = Math.ceil(Math.cbrt(n));
  const lattice: P[] = Array.from({ length: n }, (_, i) => {
    const j = Math.floor((i * m * m * m) / n);
    const s = 1.04 / (m - 1);
    return tilt([(j % m) * s - 0.52, (Math.floor(j / m) % m) * s - 0.52, Math.floor(j / (m * m)) * s - 0.52], 0.55, 0.62);
  });
  // two strands and evenly spaced rungs between them
  const Q = Math.ceil(n / 4), LEVELS = 15, TURN = Math.PI * 2 * 1.6, RAD = 0.4;
  const perLevel = Math.max(1, Math.floor((2 * Q) / LEVELS));
  const helix: P[] = Array.from({ length: n }, (_, i) => {
    const q = Math.floor(i / 4), s = i % 4;
    if (s < 2) {
      const t = (q + 0.5) / Q, b = t * TURN + s * Math.PI;
      return tilt([Math.cos(b) * RAD, (1 - 2 * t) * 0.92, Math.sin(b) * RAD], 0.2, 0.42);
    }
    const j = q * 2 + (s - 2);
    const level = Math.min(LEVELS - 1, Math.floor(j / perLevel));
    const t = (level + 0.5) / LEVELS, a = t * TURN;
    const u = (((j % perLevel) + 0.5) / perLevel) * 2 - 1;
    return tilt([Math.cos(a) * RAD * u, (1 - 2 * t) * 0.92, Math.sin(a) * RAD * u], 0.2, 0.42);
  });
  // a geodesic net: twelve nodes on a sphere, dots gathered in them and strung along their links
  const PHI = (1 + Math.sqrt(5)) / 2;
  const raw: P[] = [];
  for (const a of [-1, 1]) for (const b of [-PHI, PHI]) raw.push([0, a, b], [a, b, 0], [b, 0, a]);
  const nodes = raw.map(([x, y, z]) => { const l = Math.hypot(x, y, z); return [x / l * 0.8, y / l * 0.8, z / l * 0.8] as P; });
  const links: [number, number][] = [];
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
    if (Math.hypot(raw[i][0] - raw[j][0], raw[i][1] - raw[j][1], raw[i][2] - raw[j][2]) < 2.1) links.push([i, j]);
  }
  const inNodes = Math.floor(n * 0.36);
  const perLink = Math.ceil((n - inNodes) / links.length);
  const network: P[] = Array.from({ length: n }, (_, i) => {
    if (i < inNodes) {
      const c = nodes[i % 12];
      const y = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - y * y), d = 0.085 * Math.cbrt(rnd());
      return tilt([c[0] + Math.cos(a) * r * d, c[1] + y * d, c[2] + Math.sin(a) * r * d], 0.3, 0.2);
    }
    const j = i - inNodes;
    const [p, q] = links[j % links.length];
    const t = 0.14 + 0.72 * ((Math.floor(j / links.length) + 0.5) / perLink);
    const A = nodes[p], B = nodes[q];
    return tilt([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t], 0.3, 0.2);
  });
  // Matched top to bottom, so dots travel short, orderly paths between figures.
  const byHeight = (list: P[]) => list.slice().sort((a, b) => b[1] - a[1]);
  return [sphere, byHeight(ring), byHeight(lattice), byHeight(helix), byHeight(network)];
}

export function DotOrb({ shape, className }: { shape: number; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const want = useRef(shape);
  useEffect(() => { want.current = shape; }, [shape]);

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = matchMedia('(max-width: 767px)').matches;
    const N = small ? 560 : 900;
    const figures = shapes(N);
    const rnd = random(3);

    // Every dot starts scattered far out and gathers into the sphere.
    let from: P[] = figures[0].map(() => {
      const y = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - y * y), d = 1.8 + rnd() * 1.6;
      return [Math.cos(a) * r * d, y * d, Math.sin(a) * r * d];
    });
    let to = figures[0];
    let current = 0;
    let start = performance.now() + 250;
    let span = 2200;
    const now: P[] = from.map((p) => [...p] as P);

    let w = 0, h = 0, dpr = 1, ink = '#000';
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, px: -9999, py: -9999, on: 0, aim: 0 };
    let yaw = 0, last = performance.now(), frame = 0, visible = true;

    const size = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(3, window.devicePixelRatio || 1);
      w = r.width; h = r.height;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ink = getComputedStyle(cv).color;
      if (reduced) draw(1);
    };
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    const buckets = 7;
    const paths: Path2D[] = [];
    const draw = (k: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const R = Math.min(w, h) * 0.37;
      const cx = w / 2, cy = h / 2;
      const cyw = Math.cos(yaw + pointer.x * 0.5), syw = Math.sin(yaw + pointer.x * 0.5);
      const pitch = -0.18 + pointer.y * 0.35;
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const base = Math.max(1.3, R / 125);
      for (let b = 0; b < buckets; b++) paths[b] = new Path2D();
      for (let i = 0; i < N; i++) {
        const a = from[i], z = to[i];
        const x0 = a[0] + (z[0] - a[0]) * k, y0 = a[1] + (z[1] - a[1]) * k, z0 = a[2] + (z[2] - a[2]) * k;
        now[i][0] = x0; now[i][1] = y0; now[i][2] = z0;
        // turn, then lean
        const x1 = x0 * cyw + z0 * syw, z1 = -x0 * syw + z0 * cyw;
        const y2 = y0 * cp - z1 * sp, z2 = y0 * sp + z1 * cp;
        const f = 4.2 / (4.2 - z2);
        let sx = cx + x1 * R * f, sy = cy + y2 * R * f;
        if (pointer.on > 0.01) {
          const dx = sx - pointer.px, dy = sy - pointer.py, d = Math.hypot(dx, dy), reach = R * 0.42;
          if (d < reach && d > 0.01) {
            const push = (1 - d / reach) ** 2 * R * 0.09 * pointer.on;
            sx += (dx / d) * push; sy += (dy / d) * push;
          }
        }
        const depth = Math.min(1, Math.max(0, (z2 + 1.1) / 2.2));
        const r = base * (0.85 + depth * 0.55) * f;
        const bucket = Math.min(buckets - 1, Math.floor(depth * buckets));
        paths[bucket].moveTo(sx + r, sy);
        paths[bucket].arc(sx, sy, r, 0, Math.PI * 2);
      }
      ctx.fillStyle = ink;
      for (let b = 0; b < buckets; b++) {
        ctx.globalAlpha = 0.2 + (b / (buckets - 1)) * 0.8;
        ctx.fill(paths[b]);
      }
      ctx.globalAlpha = 1;
    };

    const tick = (t: number) => {
      frame = 0;
      const dt = Math.min(64, t - last); last = t;
      if (want.current !== current) {
        // set off from wherever the dots are now, even mid-flight
        from = now.map((p) => [...p] as P);
        to = figures[want.current] ?? figures[0];
        current = want.current;
        start = t; span = 1300;
      }
      const k = ease(Math.min(1, Math.max(0, (t - start) / span)));
      yaw += dt * 0.00016;
      pointer.x += (pointer.tx - pointer.x) * 0.06;
      pointer.y += (pointer.ty - pointer.y) * 0.06;
      pointer.on += (pointer.aim - pointer.on) * 0.08;
      draw(k);
      if (visible) frame = requestAnimationFrame(tick);
    };
    const run = () => { if (!frame && visible && !reduced) { last = performance.now(); frame = requestAnimationFrame(tick); } };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = cv.getBoundingClientRect();
      pointer.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      pointer.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      pointer.px = e.clientX - r.left; pointer.py = e.clientY - r.top;
      pointer.aim = 1;
    };
    const leave = () => { pointer.tx = 0; pointer.ty = 0; pointer.aim = 0; };

    const resize = new ResizeObserver(size);
    resize.observe(cv);
    const theme = new MutationObserver(() => { ink = getComputedStyle(cv).color; if (reduced) draw(1); });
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

    size();
    if (reduced) {
      from = figures[0]; to = figures[0];
      draw(1);
    } else run();

    // With reduced motion the figure still changes, just without the journey.
    let lastShape = want.current;
    const still = reduced ? window.setInterval(() => {
      if (want.current !== lastShape) { lastShape = want.current; from = to = figures[lastShape] ?? figures[0]; draw(1); }
    }, 150) : 0;

    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(still);
      resize.disconnect(); theme.disconnect(); seen.disconnect();
      document.removeEventListener('visibilitychange', tab);
      host.removeEventListener('pointermove', move as EventListener);
      host.removeEventListener('pointerleave', leave);
    };
  }, []);

  return <canvas ref={canvas} className={className} aria-hidden="true" />;
}
