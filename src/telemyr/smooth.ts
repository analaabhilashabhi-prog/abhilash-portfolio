import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

/*
 * Smooth scrolling: the wheel's steps become one gliding motion, eased toward where the
 * wheel says to go (Lenis, at its defaults). Touch keeps the device's own scrolling, and
 * reduced motion turns it off. A wheel event another part of the page has taken for itself
 * (marked `tmTaken`, such as the five reasons stepping one at a time) is left alone.
 */

let lenis: Lenis | null = null;

export const getLenis = () => lenis;

export type TakenWheel = WheelEvent & { tmTaken?: boolean };

export function useSmoothScroll() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const instance = new Lenis({
      autoRaf: true,
      anchors: false, // in-page links go through the page transition
      lerp: 0.1,
      virtualScroll: ({ event }) => !(event as TakenWheel).tmTaken,
      // dialogs and the open menu scroll on their own
      prevent: (node) => node.nodeName === 'DIALOG' || node.id === 'tm-menu',
    });
    lenis = instance;
    // .portfolio-dock[data-scrolling] while the page moves, so the dock's icons keep still
    // meanwhile. The flag sits on the dock, not on <html>: flipping an attribute on the root
    // makes the browser restyle all ~4,000 elements of the page (a 60-90ms frame, felt as a
    // hitch each time a scroll starts and stops), while on the dock only its tiles restyle.
    let dock: Element | null = null;
    let settle = 0;
    const flag = (on: boolean) => {
      if (!dock || !dock.isConnected) dock = document.querySelector('.portfolio-dock');
      if (dock && dock.hasAttribute('data-scrolling') !== on) dock.toggleAttribute('data-scrolling', on);
    };
    instance.on('scroll', () => {
      flag(true);
      clearTimeout(settle);
      settle = window.setTimeout(() => flag(false), 200);
    });
    return () => {
      clearTimeout(settle);
      flag(false);
      instance.destroy();
      if (lenis === instance) lenis = null;
    };
  }, []);
}
