import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { PaintBall } from './PaintBall';
import { setLetters, splitChars } from './letters';
import { getLenis, type TakenWheel } from './smooth';

/*
 * The five reasons as a process: a pinned stage that steps through them as the page scrolls.
 * A ball of paint sits in a thin ring; the reasons' numbers sit round the ring and it turns to
 * bring the current one to the top, where the marker is. Bottom left, the counter rolls to
 * the step, its title arrives letter by letter and its text fades up under it.
 */

type Reason = readonly [string, string];
/** Scroll between two steps, as a share of the screen's height. */
const STEP = 0.7;
const GLIDE_MS = 650;
/** A gesture still going this long after a step may take the next one. */
const HOLD_MS = 1100;

export function ReasonsProcess({ reasons }: { reasons: readonly Reason[] }) {
  const n = reasons.length;
  const runway = useRef<HTMLDivElement>(null);
  const titles = useRef<(HTMLHeadingElement | null)[]>([]);
  const goTo = useRef<(i: number) => void>(() => {});
  const [step, setStep] = useState(0);
  const shown = useRef(-1);

  // Which step the page is on, and stepping: while the stage is pinned, one turn of the wheel
  // (or one arrow or page key) glides the page to the next step or the one before, however
  // far the wheel turned. Before the first step and past the last the page scrolls as usual.
  useEffect(() => {
    const track = runway.current;
    if (!track) return;
    const wide = matchMedia('(min-width: 768px)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let glide = 0;
    let gliding = false;
    let lastEvent = 0; // when the last wheel event came
    let stepAt = -Infinity; // when the last step was taken
    let inside = false; // whether the last wheel event was over the pinned stage

    // Where the runway starts on the page, measured only when something's size changes, so
    // a wheel turn or a scroll frame never asks the browser for layout.
    let top = 0;
    let vh = window.innerHeight;
    const measure = () => { top = track.getBoundingClientRect().top + window.scrollY; vh = window.innerHeight; };
    measure();
    const sizes = new ResizeObserver(() => { measure(); schedule(); });
    sizes.observe(document.body);
    sizes.observe(track);
    const span = () => vh * STEP;
    const offset = () => window.scrollY - top;
    const nearest = () => Math.min(n - 1, Math.max(0, Math.round(offset() / span())));

    const read = () => {
      frame = 0;
      setStep(nearest());
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(read); };

    const glideTo = (i: number) => {
      cancelAnimationFrame(glide);
      const from = window.scrollY;
      const to = from + i * span() - offset();
      const t0 = performance.now();
      const ms = reduced.matches ? 0 : GLIDE_MS;
      gliding = true;
      stepAt = t0;
      const lenis = getLenis();
      if (lenis) {
        lenis.scrollTo(to, {
          duration: ms / 1000, easing: (k) => 1 - Math.pow(1 - k, 3), lock: true, force: true,
          onComplete: () => { gliding = false; },
        });
        return;
      }
      const tick = (now: number) => {
        const k = ms ? Math.min(1, (now - t0) / ms) : 1;
        const e = 1 - Math.pow(1 - k, 3);
        window.scrollTo({ top: from + (to - from) * e, behavior: 'instant' });
        if (k < 1) glide = requestAnimationFrame(tick);
        else gliding = false;
      };
      glide = requestAnimationFrame(tick);
    };
    goTo.current = glideTo;

    // dir: 1 down, -1 up. True when the event was taken (the page must not scroll itself).
    const stepBy = (dir: number, now: number, continuous: boolean) => {
      if (!wide.matches) return false;
      const at = offset();
      const last = (n - 1) * span();
      const pinned = at > -2 && at < last + 2;
      const entering = continuous && pinned && !inside;
      if (continuous) inside = pinned;
      if (!pinned) return false;
      const current = nearest();
      // Coming in on a wheel past a step's place: settle on it before stepping on.
      if (entering && Math.abs(at - current * span()) > 2) { glideTo(current); return true; }
      const quiet = !continuous || now - lastEvent > 160 || now - stepAt > HOLD_MS;
      if (gliding || !quiet) return true;
      const next = current + dir;
      if (next < 0 || next > n - 1) return false; // let the page go on
      glideTo(next);
      return true;
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // pinch zoom
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1);
      if (Math.abs(dy) < Math.abs(e.deltaX) || dy === 0) return;
      const now = performance.now();
      // the tail of a trackpad's momentum is held, but never starts a step
      const taken = Math.abs(dy) < 4 && !gliding
        ? wide.matches && offset() > -2 && offset() < (n - 1) * span() + 2
        : stepBy(Math.sign(dy), now, true);
      lastEvent = now;
      if (taken) { e.preventDefault(); (e as TakenWheel).tmTaken = true; }
    };

    const KEYS: Record<string, number> = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 };
    const onKey = (e: KeyboardEvent) => {
      const dir = KEYS[e.key] ?? (e.key === ' ' ? (e.shiftKey ? -1 : 1) : 0);
      if (!dir || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
      if (e.key === ' ' && t?.closest('button, a, summary, [role="button"]')) return;
      if (stepBy(dir, performance.now(), false)) e.preventDefault();
    };

    window.addEventListener('scroll', schedule, { passive: true });
    const onResize = () => { measure(); schedule(); };
    window.addEventListener('resize', onResize);
    // capture: decided before smooth scrolling sees the event
    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    window.addEventListener('keydown', onKey);
    read();
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', onResize);
      sizes.disconnect();
      window.removeEventListener('wheel', onWheel, { capture: true });
      window.removeEventListener('keydown', onKey);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(glide);
      gliding = false;
    };
  }, [n]);

  // Titles: split once the fonts are in; the current one arrives, the last one leaves.
  useEffect(() => {
    let alive = true;
    const split = () => {
      if (!alive) return;
      titles.current.forEach((el) => el && splitChars(el, { step: 14, spread: 420 }));
      const first = titles.current[step];
      if (first && shown.current < 0) { setLetters(first, 'in', 1); shown.current = step; }
    };
    (document.fonts?.ready ?? Promise.resolve()).then(split);
    return () => { alive = false; };
    // split once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const prev = shown.current;
    if (prev === step || prev < 0) return;
    const dir = step > prev ? 1 : -1;
    const old = titles.current[prev];
    const next = titles.current[step];
    if (old) setLetters(old, 'out', dir);
    if (next) setLetters(next, 'in', dir);
    shown.current = step;
  }, [step]);

  const pad = (i: number) => String(i + 1).padStart(2, '0');
  const turn = (-step * 360) / n;

  return (
    <>
      <div ref={runway} className="tm-process" style={{ height: `calc(100vh + ${(n - 1) * STEP * 100}vh)` }}>
        <div className="tm-process__stage">
          <h2 id="why-heading" className="tm-process__title">5 reasons brands love to<br /> work with me</h2>

          <div className="tm-process__visual" style={{ '--turn': `${turn}deg` } as CSSProperties}>
            <svg className="tm-process__ring" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="49.8" />
            </svg>
            <span className="tm-process__marker" aria-hidden="true" />
            <div className="tm-process__labels">
              {reasons.map(([title], i) => (
                <button key={title} type="button" className={`tm-process__label${i === step ? ' is-active' : ''}`}
                  style={{ '--a': `${(i * 360) / n - 90}deg` } as CSSProperties}
                  aria-label={`Reason ${i + 1}: ${title}`} aria-current={i === step ? 'step' : undefined}
                  onClick={() => goTo.current(i)}>
                  <span>{pad(i)}</span>
                </button>
              ))}
            </div>
            <PaintBall step={step} className="tm-process__ball" />
          </div>

          <div className="tm-process__text" aria-live="polite">
            <p className="tm-process__count" aria-hidden="true">
              <span className="tm-process__reel-window">
                <span className="tm-process__reel" style={{ transform: `translateY(${-step * 1.25}em)` }}>
                  {reasons.map((_, i) => <span key={i}>{pad(i)}</span>)}
                </span>
              </span>
              <span className="tm-process__of">&nbsp;/ {pad(n - 1)}</span>
            </p>
            <div className="tm-process__copy">
              {reasons.map(([title, description], i) => (
                <div key={title} className={`tm-process__item${i === step ? ' is-active' : ''}`} aria-hidden={i !== step}>
                  <h3 ref={(el) => { titles.current[i] = el; }}>{title}</h3>
                  <p>{description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Small screens: the reasons as a list. */}
      <ol className="tm-process__list">
        {reasons.map(([title, description], i) => (
          <li key={title}>
            <span>{pad(i)}</span>
            <h3>{title}</h3>
            <p>{description}</p>
          </li>
        ))}
      </ol>
    </>
  );
}
