import { useEffect, useRef, useState } from 'react';
import './PortfolioDock.css';
import { sequences } from './studioMotion';

import { portfolioLinks } from './portfolioLinks';
import { dotsSvg, type DotShape } from '../telemyr/dots';

// Telemyr's dot glyphs for the sections without a dot mark of their own.
const DOT_ICONS: Partial<Record<number, DotShape>> = { 1: 'orb', 2: 'spiral', 3: 'dial', 8: 'diamond', 9: 'infinity', 10: 'orb' };

function DockIcon({ index, homeSequence }: { index: number; homeSequence: number }) {
  if (index === 0 || (index >= 4 && index <= 7)) {
    const sequence = sequences[index === 0 ? homeSequence : index - 4];
    return <span className="dock-mark" aria-hidden="true"><span className="dock-mark-field">
      {sequence.map(dot => <i key={dot.name} style={{ animationName: dot.name }} />)}
    </span></span>;
  }
  const shape = DOT_ICONS[index];
  if (shape) return <span className="tm-dots" aria-hidden="true" dangerouslySetInnerHTML={{ __html: dotsSvg(shape) }} />;
  const circle = <circle cx="22" cy="22" r="19" />;
  const icons = [
    <circle cx="22" cy="22" r="5" fill="currentColor" />,
    <><path d="M3 25q19-23 38 0-19 22-38 0ZM22 11V5M9 15l-5-5m31 5 5-5"/><circle className="dock-loop dock-glance" cx="22" cy="24" r="3.4" fill="currentColor"/></>,
    <>{circle}<ellipse className="dock-loop dock-meridian" cx="22" cy="22" rx="10" ry="19"/><path d="M22 3v38"/></>,
    <g className="dock-loop dock-orbit">{[[22,8],[9,22],[35,22],[22,36]].map(([x,y])=><circle key={x+'-'+y} cx={x} cy={y} r="5.4"/>)}</g>,
    <path fill="currentColor" d="M5 19q2-6 8-3 3 2 5 0 4-3 8 1 3 4 7 2 7-2 8 4 1 7-6 6-3 0-5-2-3-2-6 0-5 3-9-1-2-3-5-2-6 1-5-5Z"/>,
    <g fill="currentColor"><path d="M8 15q1-6 6-4 5 1 3 7-2 5 4 5 6 0 6 5 0 5-6 4H9q-7-1-4-7 4-4 3-10Z"/><circle cx="34" cy="13" r="4.8"/></g>,
    <g fill="currentColor">{[[7,28],[20,24],[29,11],[37,29]].map(([x,y])=><circle key={x} cx={x} cy={y} r="4.8"/>)}</g>,
    <path fill="currentColor" d="M8 24q1-6 7-6 4 0 6-3 5-4 9-3 5 1 5 6 0 5-6 6-7-1-12 4-7 4-9-4Z"/>,
    <path className="dock-loop dock-lift" d="M19 37h6v-5q0-3 9-9c12-10-1-23-12-12C11 0-2 13 10 23q9 6 9 9Z"/>,
    <>{circle}<text className="dock-loop dock-quote" x="22" y="31" textAnchor="middle" fontSize="26" stroke="none" fill="currentColor">❞</text></>,
    <>{circle}<path className="dock-loop dock-beat" fill="currentColor" d="M22 31 13 22c-5-7 4-12 9-6 5-6 14-1 9 6Z" /></>,
  ];
  return <svg aria-hidden="true" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.2">{icons[index]}</svg>;
}

export function PortfolioDock() {
  const [active, setActive] = useState(location.hash || '#home');
  const row = useRef<HTMLElement>(null);
  const glow = useRef<HTMLSpanElement>(null);
  const [cycle, setCycle] = useState(0);
  const service = ['#svc-sop', '#svc-data', '#svc-auto', '#svc-ai'].indexOf(active);
  const homeSequence = service >= 0 && service < 4 ? service : cycle;

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let timer: number | undefined;
    const update = () => {
      window.clearInterval(timer);
      if (row.current) row.current.dataset.paused = String(media.matches || document.hidden);
      if (!media.matches && !document.hidden) {
        timer = window.setInterval(() => setCycle(n => (n + 1) % 4), 4875);
      }
    };
    update();
    document.addEventListener('visibilitychange', update);
    media.addEventListener('change', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
      media.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    // An explicit section link wins until the visitor scrolls away from its landing point.
    let landedAt: number | undefined;
    const sync = () => {
      landedAt = window.scrollY;
      setActive(location.hash || '#home');
    };
    const sections = [
      ['#about', '#about'], ['#where-i-come-from', '#where-i-come-from'], ['#services', '#services'], ['#svc-sop', '#svc-sop'], ['#svc-data', '#svc-data'], ['#svc-auto', '#svc-auto'], ['#svc-ai', '#svc-ai'], ['#why-me', '#why-me'], ['#third-section-content', '#metrics-pin-container'],
      ['#projects-intro-section', '#projects-intro-section'], ['#contact', '#contact'],
    ].map(([selector, target]) => ({ element: document.querySelector(selector), target }));
    let frame = 0;
    const inspect = () => {
      frame = 0;
      if (landedAt !== undefined && Math.abs(window.scrollY - landedAt) < 48) return;
      landedAt = undefined;
      const line = window.innerHeight * .42;
      let current = '#home';
      for (const { element, target } of sections) {
        if (element && element.getBoundingClientRect().top <= line) current = target;
      }
      setActive(current);
    };
    const scroll = () => { if (!frame) frame = requestAnimationFrame(inspect); };
    if (location.hash) sync();
    else inspect();
    window.addEventListener('hashchange', sync);
    window.addEventListener('scroll', scroll, { passive: true });
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('scroll', scroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // The gradient follows the current tile, gliding from the last one.
  useEffect(() => {
    const dock = row.current;
    const mark = glow.current;
    if (!dock || !mark) return;
    const place = () => {
      const tile = dock.querySelector<HTMLElement>('a[aria-current]');
      mark.style.opacity = tile ? '1' : '0';
      if (!tile) return;
      mark.style.width = `${tile.offsetWidth}px`;
      mark.style.transform = `translate3d(${tile.offsetLeft}px, 0, 0)`;
    };
    place();
    // the labels ease their colour only while the tile glides (premium.css .pm-swap)
    dock.classList.add('pm-swap');
    const swapped = window.setTimeout(() => dock.classList.remove('pm-swap'), 1100);
    // glide only after the first placing, so it does not slide in from the left on load
    const ready = requestAnimationFrame(() => requestAnimationFrame(() => mark.classList.add('is-ready')));
    const ro = new ResizeObserver(place);
    ro.observe(dock);
    return () => { cancelAnimationFrame(ready); window.clearTimeout(swapped); ro.disconnect(); };
  }, [active]);

  useEffect(() => {
    const dock = row.current;
    const tile = dock?.querySelector<HTMLElement>('[aria-current]');
    if (!dock || !tile || dock.scrollWidth <= dock.clientWidth) return;
    dock.scrollTo({
      left: tile.offsetLeft - (dock.clientWidth - tile.offsetWidth) / 2,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }, [active]);

  return (
    <nav ref={row} className="portfolio-dock has-glow" aria-label="Portfolio navigation">
      {/* One gradient that glides to the current section's tile. */}
      <span ref={glow} className="tm-dock-glow" aria-hidden="true" />
      {portfolioLinks.map(([label, target], i) => (
        <a key={label} href={target} aria-current={active === target ? 'location' : undefined}
          onClick={() => { if (target.startsWith('#')) setActive(target); }}>
          <DockIcon index={i} homeSequence={homeSequence}/><span>{label}</span>
        </a>
      ))}
    </nav>
  );
}
