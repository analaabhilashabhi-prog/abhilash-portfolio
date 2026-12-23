import { useEffect, useRef, type CSSProperties } from 'react';
import './WhyMeSection.css';
import { ReasonsProcess } from '../telemyr/ReasonsProcess';

const reasons = [
  ['Insanely fast, insanely high quality', 'An experienced operator, working with AI. I move quickly, and every number is checked against its source.'],
  ['I truly care about your objectives', 'I join your team and work towards your goals. I answer for the numbers the way an employee would.'],
  ['I never build for the sake of building', 'I start with a real task, not a tool. I simplify the work first, then build only what it needs.'],
  ['I will be the first to tell you if I am not a good fit', 'Every project starts with a conversation, not a proposal. If I cannot help, I say so straight away.'],
  ['I bring fun, curiosity, and new ways of work to your team', 'I work inside your team, on real work. I try new tools together with your team, and your people learn as we go.'],
] as const;

/*
 * A role's result: the figure counts up to its value as the row arrives, and a hairline meter
 * fills to the same share. Readers and assistive tech get the final figure as plain text.
 */
function WorkResult({ value, label, motion }: { value: number; label: string; motion: 'handoff' | 'ranking' }) {
  const root = useRef<HTMLDivElement>(null);
  const shown = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = root.current;
    const out = shown.current;
    if (!el || !out) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.dataset.counted = 'true'; return; }
    out.textContent = '0';
    let frame = 0;
    const run = () => {
      el.dataset.counted = 'true';
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / 1600);
        out.textContent = String(Math.round(value * (1 - Math.pow(1 - t, 4))));
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { observer.disconnect(); run(); }
    }, { threshold: 0.6 });
    observer.observe(el);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [value]);
  const dots = motion === 'handoff' ? 3 : 4;
  return (
    <div ref={root} className="work-result" style={{ '--v': value / 100 } as CSSProperties}>
      <p className="work-figure">
        <strong><span className="sr-only">{value}%</span><span aria-hidden="true"><span ref={shown}>{value}</span>%</span></strong>
      </p>
      <span className="work-meter" aria-hidden="true"><i /></span>
      <p className="work-note">
        <span className={`work-motion work-${motion}`} aria-hidden="true">{Array.from({ length: dots }, (_, i) => <i key={i} />)}</span>
        <span>{label}</span>
      </p>
    </div>
  );
}

export function WhyMeSection() {
  const history = useRef<HTMLElement>(null);
  useEffect(() => {
    // The work stories' dot motions run only while they are on screen.
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) (entry.target as HTMLElement).dataset.visible = String(entry.isIntersecting);
    });
    history.current?.querySelectorAll('article').forEach(item => observer.observe(item));
    return () => observer.disconnect();
  }, []);
  return <section id="why-me" aria-labelledby="why-heading" className="why-me">
    {/* The five reasons, stepped through as a pinned process round a ball of paint. */}
    <ReasonsProcess reasons={reasons} />
    <section id="why-experience" ref={history} aria-labelledby="why-experience-heading" className="work-history">
      <h3 id="why-experience-heading">Where I&rsquo;ve worked</h3>
      {/* One chapter per role: a quiet line of when and as what, the company set large with its
          result answering it across the row, the story beneath, and a meter for the result. */}
      <article className="work-story" aria-labelledby="torii-work">
        <header className="work-meta">
          <p className="work-dates"><time dateTime="2026-06">Jun 2026</time> &ndash; Present</p>
          <p className="work-role">Data Analyst &amp; Power Platform Developer</p>
        </header>
        <h4 id="torii-work">Torii Minds</h4>
        <WorkResult value={75} label="less manual effort" motion="handoff" />
        <p className="work-copy">I build automations for Torii Minds. I launched 15+ Power Platform automations with AI. My other workflows handle bulk email delivery, answer questions about documents and schedule meetings.</p>
      </article>
      <article className="work-story" aria-labelledby="hub-work">
        <header className="work-meta">
          <p className="work-dates"><time dateTime="2024-07">Jul 2024</time> &ndash; <time dateTime="2026-05">May 2026</time></p>
          <p className="work-role">Data Analyst</p>
        </header>
        <h4 id="hub-work">Technical Hub</h4>
        <WorkResult value={60} label="less time evaluating students" motion="ranking" />
        <p className="work-copy">I delivered 30+ Power BI dashboards. For faculty, I brought 5,000+ coding activity records into one view so they could evaluate students and spot top performers faster.</p>
      </article>
    </section>
  </section>;
}
