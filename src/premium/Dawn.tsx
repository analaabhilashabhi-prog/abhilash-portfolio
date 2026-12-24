import { useEffect, useRef } from 'react';

type Tone = 'page' | 'night';
type Edge = 'top' | 'bottom';

/*
 * Daybreak: leaving the horizon, the page does not slide up as a card. It rises into the night
 * as a curved horizon of light, the rim of a bright planet with the night's azure glow along
 * its edge, and as it climbs the curve flattens until the page lies level and the night is gone.
 *
 * The arc rises from an edge of its parent: from the top (`at="top"`, the About sheet rising
 * into the night) or from the bottom, inside it (the page rising out of a night interlude).
 * Its `tone` is the colour of what rises: the page, or night (night falling over the page).
 * Only its transform changes with the scroll, so the compositor does the work; its place on
 * the page is measured only when something's size changes, never in a scroll frame.
 */
export function Dawn({ tone = 'page', at = 'top' }: { tone?: Tone; at?: Edge }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    const sheet = el?.parentElement;
    if (!el || !sheet) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.style.display = 'none'; return; }

    let top = 0; // the edge the arc rises from, on the page
    let rise = 0; // how high the arc bulges at its fullest
    let vh = window.innerHeight;
    let frame = 0;
    let near = false;
    let last = -1;

    const measure = () => {
      const box = sheet.getBoundingClientRect();
      top = (at === 'top' ? box.top : box.bottom) + window.scrollY;
      rise = el.firstElementChild ? (el.firstElementChild as HTMLElement).offsetHeight / 2 : 0;
      vh = window.innerHeight;
    };
    const ease = (t: number) => t * t * (3 - 2 * t);
    const draw = () => {
      frame = 0;
      const y = top - window.scrollY; // where the edge is on the screen
      // full curve while the arc's crown enters at the bottom; level once the edge reaches
      // the upper fifth of the screen
      const from = vh + rise;
      const to = vh * 0.2;
      const p = Math.min(1, Math.max(0, (from - y) / (from - to)));
      const s = Math.round((1 - ease(p)) * 1000) / 1000;
      if (s === last) return;
      last = s;
      el.style.transform = `scaleY(${s})`;
      el.style.visibility = s === 0 ? 'hidden' : '';
    };
    const schedule = () => { if (near && !frame) frame = requestAnimationFrame(draw); };

    measure();
    draw();
    const sizes = new ResizeObserver(() => { measure(); last = -1; schedule(); });
    sizes.observe(document.body);
    const watch = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      if (!frame) frame = requestAnimationFrame(draw);
    }, { rootMargin: '100% 0px' });
    watch.observe(el);
    const onResize = () => { measure(); last = -1; schedule(); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', onResize);
      sizes.disconnect();
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [at]);

  return (
    <div ref={box} className={`pm-dawn pm-dawn--${tone} pm-dawn--${at}`} aria-hidden="true">
      <div className="pm-dawn__arc" />
    </div>
  );
}

/*
 * A night interlude between two light sections, the horizon's day in small: night rises into
 * the page as a dark planet with a glowing rim, holds for a moment, and the next section rises
 * out of it as daybreak.
 */
export function Nightfall() {
  const night = useRef<HTMLDivElement>(null);

  // The dock turns to night while this night is behind it, as it does over the horizon.
  useEffect(() => {
    const el = night.current;
    if (!el) return;
    const root = document.documentElement;
    let top = 0;
    let bottom = 0;
    let frame = 0;
    let near = false;
    let mine = false; // whether this night set the dock's night
    const measure = () => {
      const box = el.getBoundingClientRect();
      top = box.top + window.scrollY;
      bottom = box.bottom + window.scrollY;
    };
    const check = () => {
      frame = 0;
      const line = window.scrollY + window.innerHeight - 40; // the dock's middle, on the page
      const on = near && top < line && bottom > line;
      if (on === mine) return;
      mine = on;
      root.toggleAttribute('data-night', on);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(check); };
    measure();
    const sizes = new ResizeObserver(() => { measure(); schedule(); });
    sizes.observe(document.body);
    const watch = new IntersectionObserver(([entry]) => { near = entry.isIntersecting; schedule(); });
    watch.observe(el);
    const onScroll = () => { if (near || mine) schedule(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      sizes.disconnect();
      watch.disconnect();
      cancelAnimationFrame(frame);
      if (mine) root.removeAttribute('data-night');
    };
  }, []);

  return (
    <div className="pm-nightfall" aria-hidden="true">
      <div ref={night} className="pm-nightfall__night">
        <Dawn tone="night" at="top" />
        <Dawn tone="page" at="bottom" />
      </div>
    </div>
  );
}
