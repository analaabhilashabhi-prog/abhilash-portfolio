import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import './AIStudio.css';

import { marks, choreography, sequences } from './studioMotion';
import { WorkSystem } from '../telemyr/WorkSystem';
import { SERVICE_OUTCOMES } from './serviceCopy';

// Where each service lives further down the page (the same targets as the dock).
const TARGETS = ['#svc-sop', '#svc-data', '#svc-auto', '#svc-ai'];
// How long the diagram holds each service's figure while it cycles on its own.
const CYCLE_MS = 5600;

/*
 * The hero: the name set large on the left; on the right an instrument panel where one set of
 * dots draws the work itself, service by service (telemyr/WorkSystem.tsx), captioned with the
 * service it is drawing; the four services along the foot, each with its own small live mark
 * and a line that fills while its figure holds. Hovering or focusing a service holds its figure;
 * clicking the panel moves on to the next one.
 */
export function AIStudio() {
  const section = useRef<HTMLElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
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

  // Leaving the hero, the name drifts up and fades a little faster than the page; the panel lags.
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const draw = () => {
      frame = 0;
      const y = window.scrollY, vh = window.innerHeight;
      if (y > vh * 1.2) return;
      const p = Math.min(1, y / vh);
      if (copy.current) {
        copy.current.style.transform = `translate3d(0, ${(y * -0.12).toFixed(1)}px, 0)`;
        copy.current.style.opacity = (1 - p * 0.7).toFixed(3);
      }
      if (panel.current) panel.current.style.transform = `translate3d(0, ${(y * 0.06).toFixed(1)}px, 0) scale(${(1 - p * 0.05).toFixed(4)})`;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
    window.addEventListener('scroll', schedule, { passive: true });
    draw();
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', schedule); };
  }, []);

  // The diagram walks through the four services and back to the sphere, unless one is held.
  useEffect(() => {
    if (!playing || held !== null || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const wait = shape === 0 ? 3800 : CYCLE_MS;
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
  const advance = useCallback(() => setShape((s) => (s % 4) + 1), []);

  const active = held ?? (shape > 0 ? shape - 1 : -1);
  const service = active >= 0 ? marks[active].name : null;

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
          <div ref={copy} className="studio-copy">
            <p className="tm-hero-sub studio-sub">Ops + AI studio</p>
            <h1 id="studio-title">Anala Abhilash</h1>
            <p className="studio-partners">Part of the OpenAI and Anthropic partner networks</p>
          </div>

          <figure ref={panel} className="studio-panel" data-shape={shape}>
            <span className="studio-tick is-tl" aria-hidden="true" /><span className="studio-tick is-tr" aria-hidden="true" />
            <span className="studio-tick is-bl" aria-hidden="true" /><span className="studio-tick is-br" aria-hidden="true" />
            <WorkSystem shape={shape} className="studio-orb" onAdvance={advance} />
            <figcaption className="studio-caption">
              <span className="studio-caption__index" aria-hidden="true">
                {active >= 0 ? String(active + 1).padStart(2, '0') : '00'}<i>/</i>04
              </span>
              <span className="studio-caption__line">
                {service && (
                  <span key={service} className="studio-caption__text">
                    <b>{service}</b> <span>{SERVICE_OUTCOMES[service as keyof typeof SERVICE_OUTCOMES]}</span>
                  </span>
                )}
              </span>
              <span className="studio-steps" aria-hidden="true">
                {marks.map((m, i) => <i key={m.name} className={i === active ? 'is-on' : i < active ? 'is-past' : undefined} />)}
              </span>
            </figcaption>
          </figure>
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
              <span className="studio-mark dock-mark" aria-hidden="true"><span className="dock-mark-field">
                {sequences[index].map((dot) => <i key={dot.name} style={{ animationName: dot.name }} />)}
              </span></span>
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}
