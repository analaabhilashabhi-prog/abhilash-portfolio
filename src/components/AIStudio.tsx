import { useEffect, useRef, useState, type CSSProperties } from 'react';
import './AIStudio.css';

import { marks, choreography } from './studioMotion';
import { DotOrb } from '../telemyr/DotOrb';

// Where each service lives further down the page (the same targets as the dock).
const TARGETS = ['#svc-sop', '#svc-data', '#svc-auto', '#svc-ai'];
// How long the sphere holds each figure while it cycles on its own.
const CYCLE_MS = 3600;

export function AIStudio() {
  const section = useRef<HTMLElement>(null);
  const [playing, setPlaying] = useState(false);
  // 0 is the sphere; 1-4 are the services' figures.
  const [shape, setShape] = useState(0);
  const [held, setHeld] = useState<number | null>(null);
  const resume = useRef<number | undefined>(undefined);

  useEffect(() => {
    const element = section.current;
    if (!element) return;
    let visible = false;
    const update = () => {
      const on = visible && !document.hidden;
      element.dataset.playing = String(on);
      setPlaying(on);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(element);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  // The sphere walks through the four figures and back to itself, unless a service is held.
  useEffect(() => {
    if (!playing || held !== null || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const wait = shape === 0 ? CYCLE_MS + 1400 : CYCLE_MS;
    const id = window.setTimeout(() => setShape((s) => (s + 1) % 5), wait);
    return () => window.clearTimeout(id);
  }, [playing, held, shape]);

  useEffect(() => () => window.clearTimeout(resume.current), []);

  const hold = (index: number) => {
    window.clearTimeout(resume.current);
    setHeld(index);
    setShape(index + 1);
  };
  const release = () => {
    window.clearTimeout(resume.current);
    resume.current = window.setTimeout(() => setHeld(null), 900);
  };

  const active = held ?? (shape > 0 ? shape - 1 : -1);

  return (
    <section ref={section} id="ai-studio" aria-labelledby="studio-title" className="bg-black text-white">
      <svg className="absolute" width="0" height="0" aria-hidden="true"><defs>
        <filter id="studio-ball-join" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation="2.6" /><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -8" />
        </filter>
      </defs></svg>
      <style>{choreography}</style>
      <div className="studio-shell">
        <div className="studio-main">
          <div className="studio-copy">
            <p className="tm-hero-sub studio-sub">Ops + AI studio</p>
            <h1 id="studio-title">Anala Abhilash</h1>
            <p className="studio-partners">Part of the OpenAI and Anthropic partner networks</p>
          </div>
          <DotOrb shape={shape} className="studio-orb" />
        </div>
        <nav id="studio-services" aria-label="Services" onPointerLeave={release} onBlur={release}>
          {marks.map((mark, index) => (
            <a key={mark.name} id={`studio-service-${index}`} href={TARGETS[index]} aria-label={mark.name}
              className={`studio-link${active === index ? ' is-on' : ''}`}
              style={{ '--i': index, '--cycle': `${CYCLE_MS}ms` } as CSSProperties}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') hold(index); }} onFocus={() => hold(index)}>
              {active === index && <span key={`${shape}-${held ?? 'auto'}`} className={`studio-bar${held !== null ? ' is-held' : ''}`} aria-hidden="true" />}
              <span className="studio-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <span className="studio-name">{mark.name}</span>
              <span className="studio-arrow" aria-hidden="true">↓</span>
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}
