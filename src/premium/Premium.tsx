import { useEffect, useRef, useState } from 'react';
import { getLenis } from '../telemyr/smooth';
import './premium.css';

/*
 * The premium layer's moving parts: a reading-progress hairline on the dock, a cursor that
 * answers what it is over, magnetic pills, and a short curtain on the first visit of a session.
 * All of it is transform-only and idles when nothing moves.
 */

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Reading progress ---------- */

function Progress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${p.toFixed(4)})`;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
    draw();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);
  return <div ref={bar} className="pm-progress" aria-hidden="true" />;
}

/* ---------- Cursor and magnetic pills ---------- */

const LINKS = 'a, button, [role="button"], label, summary, select';
const MEDIA = 'video, .tm-reel__film, [data-screen-recording], .service-film-peek';
const MAGNETS = '.contact-actions a, .case-caption a, #studio-services a, .theme-orb, .tm-nav__toggle';

function Cursor() {
  const root = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const [on] = useState(() => matchMedia('(hover: hover) and (pointer: fine)').matches);

  useEffect(() => {
    if (!on) return;
    document.documentElement.classList.add('pm-has-cursor');
    const motionless = reduced();
    const target = { x: -100, y: -100 };
    const ringAt = { x: -100, y: -100 };
    let frame = 0;
    let magnet: HTMLElement | null = null;

    const tick = () => {
      frame = 0;
      const k = motionless ? 1 : 0.2;
      ringAt.x += (target.x - ringAt.x) * k;
      ringAt.y += (target.y - ringAt.y) * k;
      if (dot.current) dot.current.style.transform = `translate3d(${target.x}px, ${target.y}px, 0)`;
      if (ring.current) ring.current.style.transform = `translate3d(${ringAt.x.toFixed(2)}px, ${ringAt.y.toFixed(2)}px, 0)`;
      if (Math.abs(target.x - ringAt.x) > 0.1 || Math.abs(target.y - ringAt.y) > 0.1) frame = requestAnimationFrame(tick);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(tick); };

    const release = (el: HTMLElement | null) => {
      if (!el) return;
      el.style.transform = '';
      el.style.transition = '';
    };

    // What the cursor is over decides its look.
    const look = (el: Element | null) => {
      const pill = motionless ? null : (el?.closest<HTMLElement>(MAGNETS) ?? null);
      const link = el?.closest<HTMLElement>(LINKS);
      // A filled disc over a whole card would hide it: large targets get an open ring instead;
      // a magnetic pill is its own answer, so the cursor tucks away into it.
      const big = link ? link.offsetWidth * link.offsetHeight > 160 * 160 : false;
      const state = pill ? 'tuck' : el?.closest(MEDIA) ? 'media' : link ? (big ? 'block' : 'link') : '';
      if (root.current && root.current.dataset.state !== state) root.current.dataset.state = state;
      return pill;
    };
    // The page can move under a still mouse (the wheel, gliding on for a moment after it): look
    // again every few frames while it moves and once it settles, so the cursor never keeps the
    // look of something that has scrolled away.
    let settle = 0;
    let lookFrame = 0;
    let lookedAt = 0;
    const lookAgain = () => {
      lookFrame = 0;
      lookedAt = performance.now();
      if (target.x >= 0) look(document.elementFromPoint(target.x, target.y));
    };
    const scrolled = () => {
      if (!lookFrame && performance.now() - lookedAt > 180) lookFrame = requestAnimationFrame(lookAgain);
      window.clearTimeout(settle);
      settle = window.setTimeout(lookAgain, 160);
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      target.x = e.clientX;
      target.y = e.clientY;
      const pill = look(e.target instanceof Element ? e.target : null);
      root.current?.removeAttribute('data-hidden');
      // A pill leans toward the pointer while it is over it.
      if (pill !== magnet) { release(magnet); magnet = pill; }
      if (pill) {
        const r = pill.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.3;
        pill.style.transition = 'transform 0.5s cubic-bezier(0.19, 1, 0.22, 1)';
        pill.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      }
      schedule();
    };
    const leave = () => { root.current?.setAttribute('data-hidden', ''); release(magnet); magnet = null; };
    const down = () => root.current?.setAttribute('data-down', '');
    const up = () => root.current?.removeAttribute('data-down');

    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('scroll', scrolled, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    window.addEventListener('pointerdown', down, { passive: true });
    window.addEventListener('pointerup', up, { passive: true });
    window.addEventListener('blur', leave);
    return () => {
      cancelAnimationFrame(frame);
      release(magnet);
      document.documentElement.classList.remove('pm-has-cursor');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('scroll', scrolled);
      window.clearTimeout(settle);
      cancelAnimationFrame(lookFrame);
      document.documentElement.removeEventListener('pointerleave', leave);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('blur', leave);
    };
  }, [on]);

  if (!on) return null;
  return (
    <div ref={root} className="pm-cursor" aria-hidden="true" data-hidden="">
      <span ref={ring} className="pm-cursor__ring"><i /><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" /></svg></span>
      <span ref={dot} className="pm-cursor__dot" />
    </div>
  );
}

/* ---------- Intro curtain ---------- */

const SEEN = 'pm-intro-seen';

function shouldIntro() {
  if (reduced() || location.hash) return false;
  try { return !sessionStorage.getItem(SEEN); } catch { return false; }
}

function Intro() {
  const [show] = useState(shouldIntro);
  const [gone, setGone] = useState(!show);
  const panel = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLElement>(null);
  const name = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    if (!show) {
      window.dispatchEvent(new Event('pm:intro-done'));
      return;
    }
    try { sessionStorage.setItem(SEEN, '1'); } catch { /* private mode */ }
    html.classList.add('pm-intro-on');
    // Smooth scrolling starts in the page's own effect, after this one: hold it a frame later.
    const hold = requestAnimationFrame(() => getLenis()?.stop());
    // The intro's name sits exactly where the hero's name will arrive, so the hand-off is seamless.
    const place = () => {
      const title = document.getElementById('studio-title');
      const el = name.current;
      if (!title || !el) return;
      const r = title.getBoundingClientRect();
      const cs = getComputedStyle(title);
      Object.assign(el.style, {
        top: `${r.top}px`, left: `${r.left}px`, width: `${r.width + 1}px`, fontSize: cs.fontSize, fontWeight: cs.fontWeight,
        letterSpacing: cs.letterSpacing, lineHeight: cs.lineHeight, opacity: '1',
      });
    };
    place();
    document.fonts?.ready.then(place);
    window.addEventListener('resize', place);
    const MIN = 1250;
    const t0 = performance.now();
    let fontsIn = false;
    document.fonts?.ready.then(() => { fontsIn = true; });
    let frame = 0;
    let leaveTimer = 0;
    let doneTimer = 0;
    const step = (now: number) => {
      // Count toward 100 over MIN ms; the last stretch waits for the type.
      const t = Math.min(1, (now - t0) / MIN);
      const eased = 1 - Math.pow(1 - t, 3);
      const p = fontsIn ? eased : Math.min(eased, 0.92);
      if (count.current) count.current.textContent = String(Math.round(p * 100)).padStart(3, '0');
      if (fill.current) fill.current.style.transform = `scaleX(${p.toFixed(4)})`;
      if (p < 1) { frame = requestAnimationFrame(step); return; }
      leaveTimer = window.setTimeout(() => {
        panel.current?.classList.add('is-leaving');
        html.classList.remove('pm-intro-on');
        getLenis()?.start();
        window.dispatchEvent(new Event('pm:intro-done'));
        doneTimer = window.setTimeout(() => setGone(true), 1100);
      }, 180);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(hold);
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener('resize', place);
      html.classList.remove('pm-intro-on');
      getLenis()?.start();
    };
  }, [show]);

  if (gone) return null;
  return (
    <div ref={panel} className="pm-intro" aria-hidden="true">
      <div className="pm-intro__curtain">
        <div className="pm-intro__top"><span>Ops + AI studio</span></div>
        <div className="pm-intro__bottom">
          <div className="pm-intro__bar"><i ref={fill} /></div>
          <span ref={count} className="pm-intro__count">000</span>
        </div>
      </div>
      <div ref={name} className="pm-intro__name"><span>Anala Abhilash</span></div>
    </div>
  );
}

export function PremiumLayer() {
  return (
    <>
      <Progress />
      <Cursor />
      <Intro />
    </>
  );
}
