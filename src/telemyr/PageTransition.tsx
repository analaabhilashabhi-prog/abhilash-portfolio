import { useEffect, useRef } from 'react';
import { getLenis } from './smooth';

/*
 * Moving between sections like moving between pages. Following a link to a part of the page
 * that is far away, a curtain of night rises from the bottom of the screen, its curved top
 * glowing like the horizon; the name of the section arrives in the middle; behind the
 * curtain the page moves to the section; then the curtain carries on up and away, and the
 * section is there. A section close by is simply scrolled to.
 */

const COVER_MS = 950;
const HOLD_MS = 300;
const REVEAL_MS = 1050;
/** Soft at both ends, so the curtain eases in and settles rather than snapping. */
const CURTAIN = 'cubic-bezier(0.65, 0, 0.35, 1)';
/** Resolves once the browser has caught up (or after `ms` at most). */
const idle = (ms: number) => new Promise<void>((done) => {
  if ('requestIdleCallback' in window) requestIdleCallback(() => done(), { timeout: ms });
  else setTimeout(done, ms);
});
const frames = (n: number) => new Promise<void>((done) => {
  const step = () => (n-- <= 0 ? done() : requestAnimationFrame(step));
  requestAnimationFrame(step);
});

export function PageTransition() {
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const wrap = root.current;
    const sheet = panel.current;
    const title = label.current;
    if (!wrap || !sheet || !title) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let busy = false;

    const jump = (target: HTMLElement, hash: string) => {
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(target, { immediate: true, force: true });
      else target.scrollIntoView({ behavior: 'instant', block: 'start' });
      if (location.hash !== hash) {
        history.pushState(history.state, '', hash);
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      }
    };

    const glide = (target: HTMLElement, hash: string) => {
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(target, { duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4) });
      else target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (location.hash !== hash) {
        history.pushState(history.state, '', hash);
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      }
    };

    const travel = async (target: HTMLElement, hash: string, name: string) => {
      busy = true;
      title.textContent = name;
      wrap.classList.add('is-on');
      getLenis()?.stop();
      // rise: from below the screen to covering it
      await sheet.animate(
        [{ transform: 'translate3d(0, 100%, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
        { duration: COVER_MS, easing: CURTAIN, fill: 'forwards' },
      ).finished;
      title.animate(
        [{ opacity: 0, transform: 'translateY(0.6em)', filter: 'blur(8px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
        { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' },
      );
      getLenis()?.start();
      jump(target, hash);
      // let the section lay out and paint behind the curtain before it lifts, so the lift
      // has every frame to itself
      const held = new Promise((r) => setTimeout(r, HOLD_MS));
      await frames(2);
      await idle(700);
      await held;
      // carry on up and away
      title.animate(
        [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-0.5em)' }],
        { duration: 460, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' },
      );
      await sheet.animate(
        [{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(0, -100%, 0)' }],
        { duration: REVEAL_MS, easing: CURTAIN, fill: 'forwards' },
      ).finished;
      wrap.classList.remove('is-on');
      sheet.getAnimations().forEach((a) => a.cancel());
      title.getAnimations().forEach((a) => a.cancel());
      busy = false;
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      if (!link) return;
      const hash = link.getAttribute('href') || '';
      const target = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
      if (!target) return;
      e.preventDefault();
      if (busy) return;
      const distance = Math.abs(target.getBoundingClientRect().top);
      if (reduced.matches) { jump(target, hash); return; }
      if (distance < window.innerHeight * 1.5) { glide(target, hash); return; }
      const name = (link.getAttribute('aria-label') || link.textContent || '').replace(/\s+/g, ' ').trim();
      void travel(target, hash, name.length <= 40 ? name : '');
    };

    // capture: before anything else acts on the link
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return (
    <div ref={root} className="tm-wipe" aria-hidden="true">
      <div ref={panel} className="tm-wipe__panel">
        <span className="tm-wipe__edge" />
        <span className="tm-wipe__edge tm-wipe__edge--end" />
        <span ref={label} className="tm-wipe__label" />
      </div>
    </div>
  );
}
