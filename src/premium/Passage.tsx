import { useEffect, useRef, type CSSProperties } from 'react';

/*
 * Passages: an unhurried transition laid over the seam between two sections, each one its own.
 *
 * The passage block overlaps the screen before the seam and the screen after it (negative
 * margins) and keeps a little room of its own between them (`hold`). Its canvas sticks to the
 * screen the whole way: while the last screen of one section rises it closes over it, then it
 * holds shut over the passage's own room, where the next section's name comes and goes like a
 * title card, then it opens while the next section rises into place. No content passes unseen:
 * the dark moments sit over empty room. Sizes are measured only when something's size changes.
 *
 * - Lens (into Why me): a circle of night closes with a feathered edge and a hairline ring,
 *   and opens the same way.
 * - Panels (into Let's talk): tall panels of ink rise one after another, left to right, and
 *   later carry on up and away in the same order, like a stage's curtain going up.
 */

type Phase = 'in' | 'hold' | 'out';
/** Draws one frame; returns how much of the bottom of the screen (the dock) is dark, 0 to 1. */
type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, phase: Phase, t: number) => number;

const clamp01 = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t);
const easeInOut = (t: number) => { t = clamp01(t); return t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2; };
const smooth = (t: number) => { t = clamp01(t); return t * t * (3 - 2 * t); };

/** How much scroll each part takes, as shares of the screen's height. */
const CLOSE = 0.8;
const OPEN = 0.8;

function Passage({ draw, label, title, hold }: { draw: Draw; label: string; title: string; hold: number }) {
  const wrap = useRef<HTMLDivElement>(null);
  const cvs = useRef<HTMLCanvasElement>(null);
  const name = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = wrap.current;
    const canvas = cvs.current;
    const card = name.current;
    if (!el || !canvas || !card) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.style.display = 'none'; return; }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const root = document.documentElement;
    let top = 0;
    let span = 1; // the scroll over which the canvas stays stuck
    let w = 0;
    let h = 0;
    let dpr = 1;
    let frame = 0;
    let near = false;
    let dark = false; // whether this passage has turned the dock to night
    let last = -1;
    let blank = true;
    let cardShown = -1;

    const setDark = (on: boolean) => {
      if (on === dark) return;
      dark = on;
      root.toggleAttribute('data-night', on);
    };
    const showCard = (a: number, leaving: boolean) => {
      const k = Math.round(a * 500) / 500;
      if (k === cardShown) return;
      cardShown = k;
      if (k <= 0) { card.style.visibility = 'hidden'; return; }
      card.style.visibility = 'visible';
      card.style.opacity = String(k);
      card.style.transform = `translate3d(0, ${((leaving ? -1 : 1) * (1 - k) * 28).toFixed(2)}px, 0)`;
      card.style.filter = k < 1 ? `blur(${((1 - k) * 12).toFixed(2)}px)` : '';
    };
    const measure = () => {
      h = canvas.clientHeight || window.innerHeight;
      w = el.clientWidth || window.innerWidth;
      span = Math.max(1, el.offsetHeight - h);
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const cw = Math.round(w * dpr);
      const ch = Math.round(h * dpr);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; blank = true; }
      top = el.getBoundingClientRect().top + window.scrollY;
      last = -1;
    };
    const render = () => {
      frame = 0;
      const s = Math.round(window.scrollY - top);
      if (s === last) return;
      last = s;
      if (s <= 0 || s >= span) {
        if (!blank) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); blank = true; }
        showCard(0, false);
        setDark(false);
        return;
      }
      const close = CLOSE * h;
      const open = OPEN * h;
      let phase: Phase = 'hold';
      let t = 1;
      if (s < close) { phase = 'in'; t = s / close; }
      else if (s > span - open) { phase = 'out'; t = (s - (span - open)) / open; }
      blank = false;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, w, h);
      setDark(draw(ctx, w, h, phase, t) > 0.6);
      // the title card: arrives as the dark settles, leaves just before it opens
      const from = close * 0.72;
      const to = span - open * 0.72;
      const q = (s - from) / Math.max(1, to - from);
      if (q <= 0 || q >= 1) showCard(0, false);
      else if (q < 0.42) showCard(smooth(q / 0.42), false);
      else if (q > 0.62) showCard(1 - smooth((q - 0.62) / 0.38), true);
      else showCard(1, false);
    };
    const schedule = () => { if ((near || !blank) && !frame) frame = requestAnimationFrame(render); };

    measure();
    showCard(0, false);
    const sizes = new ResizeObserver(() => { measure(); schedule(); });
    sizes.observe(document.body);
    const watch = new IntersectionObserver(([entry]) => { near = entry.isIntersecting; last = -1; schedule(); });
    watch.observe(el);
    // a theme change repaints the frame in the new colours
    const theme = new MutationObserver(() => { last = -1; schedule(); });
    theme.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    const onResize = () => { measure(); schedule(); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', onResize);
      sizes.disconnect();
      watch.disconnect();
      theme.disconnect();
      cancelAnimationFrame(frame);
      if (dark) root.removeAttribute('data-night');
    };
  }, [draw]);

  return (
    <div ref={wrap} className={`pm-passage pm-passage--${label}`} style={{ '--hold': `${hold}vh` } as CSSProperties} aria-hidden="true">
      <div className="pm-passage__stage">
        <canvas ref={cvs} className="pm-passage__canvas" />
        <p ref={name} className="pm-passage__title">{title}</p>
      </div>
    </div>
  );
}

/* ---------- Lens ---------- */

const drawLens: Draw = (ctx, w, h, phase, t) => {
  const cx = w / 2;
  const cy = h / 2;
  const reach = Math.hypot(w, h) / 2 + 40; // fully open: the rings past the corners
  const cover = phase === 'in' ? t : phase === 'out' ? 1 - t : 1;
  const R = reach * (1 - easeInOut(cover));

  // night, a touch lighter at the centre, so it has depth rather than flatness
  const night = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(w, h) / 2);
  night.addColorStop(0, '#0a1324');
  night.addColorStop(1, '#02050c');
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, w, h);

  if (R > 0.5) {
    // the opening, with a soft feathered edge
    const feather = Math.min(16, R * 0.3);
    const cut = ctx.createRadialGradient(cx, cy, Math.max(0, R - feather), cx, cy, R);
    cut.addColorStop(0, 'rgba(0, 0, 0, 1)');
    cut.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = cut;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    // a hairline ring at the rim, and a fainter one beyond it, like a lens barrel
    const a = Math.min(1, R / 60) * clamp01((reach - 40 - R) / (reach * 0.2));
    if (a > 0) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(226, 236, 255, ${0.34 * a})`;
      ctx.beginPath();
      ctx.arc(cx, cy, R + 0.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(226, 236, 255, ${0.08 * a})`;
      ctx.beginPath();
      ctx.arc(cx, cy, R + 18, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  return R - 60 < h / 2 - 40 ? 1 : 0;
};

/* ---------- Rules ---------- */

// The theme's ink, read from the styles only when the theme changes, never every frame.
let inkTheme: string | undefined;
let inkColour = '#0d0d0d';
const themeInk = () => {
  const theme = document.documentElement.dataset.theme ?? '';
  if (theme !== inkTheme) {
    inkTheme = theme;
    inkColour = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#0d0d0d';
  }
  return inkColour;
};

const STAGGER = 0.11; // how far apart the panels start, as a share of the whole

const drawPanels: Draw = (ctx, w, h, phase, t) => {
  const ink = themeInk();
  const cols = w < 768 ? 3 : 5;
  const colW = w / cols;
  const run = 1 - (cols - 1) * STAGGER; // each panel's own share of the time
  const dock = h - 40;
  let covered = 0; // panels dark behind the dock's line
  ctx.fillStyle = ink;
  if (phase === 'hold') {
    ctx.fillRect(0, 0, w, h);
    covered = cols;
  } else {
    for (let j = 0; j < cols; j++) {
      const k = easeInOut((t - j * STAGGER) / run);
      const x = Math.floor(j * colW);
      const wd = Math.ceil(colW) + 1;
      if (phase === 'in') {
        const y = h * (1 - k); // rising from below
        if (y < h) ctx.fillRect(x, y, wd, h - y);
        if (y < dock) covered++;
      } else {
        const y = h * (1 - k); // its bottom edge, carrying on up and away
        if (y > 0) ctx.fillRect(x, 0, wd, y);
        if (y > dock) covered++;
      }
    }
  }
  return inkTheme === 'light' ? covered / cols : 0; // light ink in the dark theme leaves the dock as it is
};

export function LensPassage() {
  return <Passage draw={drawLens} label="lens" title="Why me" hold={110} />;
}

export function PanelsPassage() {
  return <Passage draw={drawPanels} label="panels" title="Let’s talk" hold={110} />;
}
