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
    // html[data-scrolling] while the page moves, for anything that should keep still meanwhile
    const root = document.documentElement;
    let settle = 0;
    instance.on('scroll', () => {
      if (!root.hasAttribute('data-scrolling')) root.setAttribute('data-scrolling', '');
      clearTimeout(settle);
      settle = window.setTimeout(() => root.removeAttribute('data-scrolling'), 200);
    });
    return () => {
      clearTimeout(settle);
      root.removeAttribute('data-scrolling');
      instance.destroy();
      if (lenis === instance) lenis = null;
    };
  }, []);
}
