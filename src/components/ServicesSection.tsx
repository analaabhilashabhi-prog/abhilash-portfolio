import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import './ServicesSection.css';
import { asset } from '../asset';
import { SERVICE_OUTCOMES } from './serviceCopy';

const services = [
  { name: 'S&OP', href: '#svc-sop', outcome: SERVICE_OUTCOMES['S&OP'],
    film: asset('/sop/planning-study-spaced-1080p60.mp4'), poster: asset('/sop/planning-study.webp') },
  { name: 'Data Analytics', href: '#svc-data', outcome: SERVICE_OUTCOMES['Data Analytics'],
    film: asset('/analytics/analytics-1080p60.mp4'), poster: asset('/analytics/analytics.webp') },
  { name: 'Automation', href: '#svc-auto', outcome: SERVICE_OUTCOMES['Automation'],
    film: asset('/automation/automation-1080p60.mp4'), poster: asset('/automation/automation.webp') },
  { name: 'AI Enablement', href: '#svc-ai', outcome: SERVICE_OUTCOMES['AI Enablement'],
    film: asset('/ai/implementation-1080p60.mp4'), poster: asset('/ai/implementation.webp') },
];

export function ServicesSection() {
  const [active, setActive] = useState<typeof services[number] | null>(null);
  const [still, setStill] = useState(false);
  const preview = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setStill(motion.matches);
    const hide = () => setActive(null);
    sync();
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('scroll', hide, { passive:true });
    return () => {
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('scroll', hide);
    };
  }, []);

  function show(event: PointerEvent<HTMLAnchorElement>, service: typeof services[number]) {
    const box = preview.current;
    if (!box || event.pointerType !== 'mouse') return;
    const width = box.offsetWidth;
    const height = width * 9 / 16;
    const x = event.clientX + width + 28 < window.innerWidth
      ? event.clientX + 28 : Math.max(8, event.clientX - width - 28);
    const y = Math.max(8, Math.min(window.innerHeight - height - 8, event.clientY - 40 - height / 2));
    box.style.transform = `translate3d(${x}px,${y}px,0)`;
    setActive(service);
  }

  return (
    <section id="services" aria-labelledby="services-title" className="mx-auto w-full max-w-5xl px-6 py-16 text-white sm:px-10 md:py-24">
      <header className="mx-auto max-w-xl text-center">
        <h2 id="services-title" className="text-5xl font-semibold leading-[1.02] tracking-[-0.055em] sm:text-6xl">
          What I can<br />do for you
        </h2>
        <p className="mx-auto mt-7 max-w-lg text-lg leading-snug tracking-tight text-white/75 sm:text-2xl">
          I connect your systems, build applications and automate the manual work.
        </p>
      </header>
      <div className="mt-12 md:mt-16">
        {services.map(service => (
          <a key={service.href} href={service.href}
            onPointerEnter={e => show(e,service)} onPointerMove={e => show(e,service)}
            onPointerLeave={() => setActive(null)} onClick={() => setActive(null)}
            className="grid grid-cols-[1fr_auto] gap-x-5 gap-y-1 border-b border-white/15 py-5 first:border-t sm:grid-cols-[1fr_1.1fr_auto] sm:py-6">
            <span className="text-lg font-medium tracking-tight">{service.name}</span>
            <span className="col-start-1 row-start-2 text-sm text-white/70 sm:col-start-auto sm:row-start-auto sm:text-base">{service.outcome}</span>
            <span aria-hidden="true" className="col-start-2 row-start-1 sm:col-start-auto sm:row-start-auto">&darr;</span>
          </a>
        ))}
      </div>
      {createPortal(<div ref={preview} aria-hidden="true" className="service-film-peek" data-visible={Boolean(active)}>
        {active && (still
          ? <img src={active.poster} alt="" />
          : <video key={active.film} src={active.film} poster={active.poster} muted autoPlay playsInline loop />)}
      </div>, document.body)}
    </section>
  );
}
