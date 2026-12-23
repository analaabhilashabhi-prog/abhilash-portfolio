import { useEffect } from 'react';
import { setLetters, splitChars } from './letters';
import { introPending } from '../premium/intro';

/*
 * Puts the motion on the page's existing content, once it has mounted: headings arrive letter
 * by letter, the copy under them fades up, lists bring their rows in one after another, and the
 * footer's wordmark scrambles into place. Everything is reversible: scrolling back up sends it
 * away again, the way it came.
 *
 * Only static text is split (headings that never change after mounting), so React's own nodes
 * are never fought over.
 */

/* Headings that arrive letter by letter: [selector, step ms, spread ms]. */
const HEADINGS: [string, number, number][] = [
  ['#about-title', 22, 420],
  ['#metrics-section', 16, 360],
  ['#institutions-title', 18, 380],
  ['#services-title', 22, 460],
  ['#sop-heading', 40, 200],
  ['#svc-sop header h3', 14, 420],
  ['#analytics-heading', 30, 360],
  ['#svc-data header h3', 14, 420],
  ['#automation-heading', 30, 360],
  ['#svc-auto header h3', 14, 420],
  ['#ai-implementation-heading', 26, 420],
  ['#svc-ai header h3', 14, 420],
  ['#warehouse-heading', 18, 460],
  ['#why-heading', 18, 520],
  ['#why-experience-heading', 18, 380],
  ['.work-story h4', 22, 300],
  ['#stack-title', 26, 300],
  ['#contact-heading', 24, 520],
];

/* Copy that fades up after its heading. */
const LEDES = [
  '#about header p',
  '#services header p',
  '#svc-sop header h3 + div',
  '#svc-data header h3 + div',
  '#svc-auto header h3 + div',
  '#svc-ai header h3 + div',
  '#svc-sop header p.mb-3',
  '#svc-data header p.mb-3',
  '#svc-auto header p.mb-3',
  '#svc-ai header p.mb-3',
  '.work-story .work-dates',
  '.work-story .work-role',
  '.work-story .work-copy',
  '.work-result',
  '.contact-layout address',
];

/* Lists whose rows come in one after another. */
const ROWS = ['#services header + div', '.contact-pages', '#svc-sop .feature-strip', '#svc-data .feature-strip', '#svc-auto .feature-strip', '#svc-ai .feature-strip'];

type Item = { el: HTMLElement; kind: 'chars' | 'lede' | 'rows'; shown: boolean };

const ENTER = 0.86; // an item arrives once its top is above this share of the screen
const LEAVE = 1.0;  // and leaves once it is back below the screen

export function useTelemyrMotion() {
  useEffect(() => {
    const items: Item[] = [];
    let frame = 0;
    let lastY = window.scrollY;
    let dir = 1;
    let cancelled = false;
    const timers: number[] = [];

    const check = () => {
      frame = 0;
      const y = window.scrollY;
      if (y !== lastY) dir = y > lastY ? 1 : -1;
      lastY = y;
      const vh = window.innerHeight;
      for (const item of items) {
        const r = item.el.getBoundingClientRect();
        if (!r.width && !r.height) continue;
        const on = item.shown ? r.top < vh * LEAVE : r.top < vh * ENTER;
        if (on === item.shown) continue;
        item.shown = on;
        if (item.kind === 'chars') setLetters(item.el, on ? 'in' : 'out', dir);
        else {
          item.el.classList.toggle('is-in', on);
          item.el.classList.toggle('is-out', !on);
          item.el.classList.remove('is-settled');
          if (on && item.kind === 'rows') {
            const el = item.el;
            timers.push(window.setTimeout(() => { if (el.classList.contains('is-in')) el.classList.add('is-settled'); },
              150 + el.children.length * 70 + 800));
          }
        }
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(check); };

    const start = () => {
      if (cancelled) return;
      // The hero's name arrives straight away.
      const title = document.getElementById('studio-title');
      if (title) {
        splitChars(title, { step: 30, spread: 390 });
        document.documentElement.classList.add('tm-ready');
        const arrive = () => requestAnimationFrame(() => setLetters(title, 'in', 1));
        // On a first visit the name waits for the intro curtain to lift.
        if (introPending()) window.addEventListener('pm:intro-done', arrive, { once: true });
        else arrive();
      } else {
        document.documentElement.classList.add('tm-ready');
      }

      for (const [selector, step, spread] of HEADINGS) {
        document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
          splitChars(el, { step, spread });
          items.push({ el, kind: 'chars', shown: false });
        });
      }
      for (const selector of LEDES) {
        document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
          if (el.classList.contains('tm-lede')) return;
          el.classList.add('tm-lede');
          items.push({ el, kind: 'lede', shown: false });
        });
      }
      for (const selector of ROWS) {
        document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
          if (el.classList.contains('tm-rows')) return;
          el.classList.add('tm-rows');
          Array.from(el.children).forEach((child, i) => (child as HTMLElement).style.setProperty('--i', String(i)));
          items.push({ el, kind: 'rows', shown: false });
        });
      }
      // Arrows travel toward where they point on hover.
      document.querySelectorAll<HTMLElement>('#services header + div a > span[aria-hidden]').forEach((el) => el.classList.add('tm-arrow', 'tm-arrow--down'));
      document.querySelectorAll<HTMLElement>('.contact-actions a > span[aria-hidden]').forEach((el) => el.classList.add('tm-arrow', 'tm-arrow--out'));

      // Anything already above the screen (a reload halfway down) is simply there.
      const vh = window.innerHeight;
      for (const item of items) {
        if (item.el.getBoundingClientRect().top < vh * ENTER) {
          item.shown = true;
          if (item.kind === 'chars') setLetters(item.el, 'in', 1);
          else item.el.classList.add('is-in', 'is-settled');
        }
      }
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', schedule);
    };

    // Split once the fonts are in, so the kerning is measured on the real type.
    let started = false;
    const once = () => { if (!started) { started = true; start(); } };
    if (document.fonts?.ready) document.fonts.ready.then(once);
    timers.push(window.setTimeout(once, 1500));

    return () => {
      cancelled = true;
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);
}
