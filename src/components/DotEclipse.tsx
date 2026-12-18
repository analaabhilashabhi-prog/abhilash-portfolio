import { useEffect, useRef } from 'react';

/*
 * The theme switch's face: an orb of dots in the site's own dot language. In the light it is a
 * sun, a core of dots in a ring of rays; switched, the dots sweep round one after another and
 * gather into a crescent moon, with a few star dots in its shadow; switched back, they sweep
 * home into the sun. Drawn at the screen's own resolution, so every dot is crisp.
 */

const SIZE = 50;
/** How far apart the dots sit, so each stays distinct at the bar's size. */
const SPREAD = 1.12;
const MID = SIZE / 2;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const DUR = 640;
const STAGGER = 13;

type Dot = { x: number; y: number; r: number; a: number };

const byAngle = (d: Dot[]) => [...d].sort((p, q) => Math.atan2(p.y, p.x) - Math.atan2(q.y, q.x));

/** n points spread evenly over a disc (a sunflower). */
function disc(n: number, radius: number, r: number): Dot[] {
  return Array.from({ length: n }, (_, i) => {
    const d = radius * Math.sqrt((i + 0.5) / n), t = i * GOLDEN;
    return { x: Math.cos(t) * d, y: Math.sin(t) * d, r, a: 1 };
  });
}

const SUN = byAngle([
  ...disc(19, 7.4, 1.2),
  ...Array.from({ length: 10 }, (_, i) => {
    const t = (i / 10) * Math.PI * 2 - Math.PI / 2;
    return { x: Math.cos(t) * 14, y: Math.sin(t) * 14, r: 1.35, a: 1 };
  }),
]);

const MOON = (() => {
  // the lit part of a disc whose shadow lies up and to the right, dots kept evenly apart
  const shade = { x: 5.6, y: -4.6, r: 8.2 };
  const lit = disc(600, 10, 1.15).filter((p) => Math.hypot(p.x - shade.x, p.y - shade.y) > shade.r + 1);
  let crescent: Dot[] = [];
  for (let gap = 3.6; crescent.length < 22; gap -= 0.1) {
    crescent = [];
    for (const p of lit) {
      if (crescent.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= gap)) crescent.push(p);
      if (crescent.length === 22) break;
    }
  }
  const stars: Dot[] = [
    [8, -12.5, 0.95, 0.9], [14.5, -4, 0.75, 0.7], [2, -16, 0.7, 0.6], [15.5, -13.5, 0.65, 0.55],
    [10, -3, 0.6, 0.5], [5.5, -7.5, 0.55, 0.45], [12, -16.5, 0.55, 0.45],
  ].map(([x, y, r, a]) => ({ x, y, r, a }));
  // the crescent sits low and left, so the whole moon shifts to balance in the orb
  return byAngle([...crescent, ...stars].map((d) => ({ ...d, x: d.x + 2.4, y: d.y + 2.2 })));
})();

/** Settles with a little overshoot, like the rest of the site's springs. */
const settle = (t: number) => { const c = 1.45; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };

export function DotEclipse({ moon, lift, className }: { moon: boolean; lift: boolean; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const api = useRef<{ go: (moon: boolean) => void; lift: (on: boolean) => void } | null>(null);
  const first = useRef(moon);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let dpr = 0;
    let from: Dot[] = first.current ? MOON : SUN;
    let to = from;
    let start = 0;
    let turn = 1;
    let hover = 0, hoverTo = 0;
    let raf = 0;
    let ink = '';
    const readInk = () => { ink = getComputedStyle(el).color; };

    const fit = () => {
      const next = Math.min(window.devicePixelRatio || 1, 3);
      if (next === dpr) return;
      dpr = next;
      el.width = el.height = Math.round(SIZE * dpr);
    };

    const now = (t: number) => {
      const out: Dot[] = [];
      for (let i = 0; i < to.length; i++) {
        const local = Math.min(1, Math.max(0, (t - start - i * STAGGER) / DUR));
        const e = settle(local);
        const p = from[i], q = to[i];
        let x = p.x + (q.x - p.x) * e, y = p.y + (q.y - p.y) * e;
        // each dot swings round on its way, so the change sweeps the orb like an eclipse
        const swing = Math.sin(Math.PI * local) * 0.85 * turn;
        const c = Math.cos(swing), s = Math.sin(swing);
        [x, y] = [x * c - y * s, x * s + y * c];
        out.push({ x, y, r: p.r + (q.r - p.r) * local, a: p.a + (q.a - p.a) * local });
      }
      return out;
    };

    const draw = (dots: Dot[]) => {
      fit();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = ink;
      const grow = SPREAD * (1 + hover * 0.08), spin = hover * 0.18 * (to === MOON ? -1 : 1);
      const c = Math.cos(spin) * grow, s = Math.sin(spin) * grow;
      for (const d of dots) {
        ctx.globalAlpha = d.a;
        ctx.beginPath();
        ctx.arc(MID + d.x * c - d.y * s, MID + d.x * s + d.y * c, d.r * (1 + hover * 0.12), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const frame = (t: number) => {
      hover += (hoverTo - hover) * 0.18;
      if (Math.abs(hoverTo - hover) < 0.002) hover = hoverTo;
      const moving = t - start < DUR + to.length * STAGGER;
      draw(moving ? now(t) : to);
      raf = moving || hover !== hoverTo ? requestAnimationFrame(frame) : 0;
      if (!raf) requestAnimationFrame(() => { if (!raf) { readInk(); draw(to); } }); // the ink may have changed meanwhile
    };
    const run = () => { if (!raf) raf = requestAnimationFrame(frame); };

    api.current = {
      go: (m) => {
        const target = m ? MOON : SUN;
        if (target === to) return;
        const t = performance.now();
        from = t - start < DUR + to.length * STAGGER ? now(t) : to;
        to = target;
        turn = m ? 1 : -1;
        start = still.matches ? -1e9 : t;
        run();
      },
      lift: (on) => { hoverTo = on && !still.matches ? 1 : 0; run(); },
    };

    readInk();
    draw(to);
    // the ink changes with the theme and with the bar's glass
    const repaint = () => { if (!raf) { readInk(); draw(to); } };
    const watch = new MutationObserver(repaint);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const nav = el.closest('.tm-nav');
    if (nav) watch.observe(nav, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', repaint);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      window.removeEventListener('resize', repaint);
      api.current = null;
    };
  }, []);

  useEffect(() => { api.current?.go(moon); }, [moon]);
  useEffect(() => { api.current?.lift(lift); }, [lift]);

  return <canvas ref={canvas} className={className} width={SIZE} height={SIZE} aria-hidden="true" />;
}
