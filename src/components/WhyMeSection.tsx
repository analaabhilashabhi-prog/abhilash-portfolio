import { useEffect, useRef } from 'react';
import './WhyMeSection.css';
import { ReasonsProcess } from '../telemyr/ReasonsProcess';

const reasons = [
  ['Insanely fast, insanely high quality', 'An experienced operator, working with AI. I move quickly, and every number is checked against its source.'],
  ['I truly care about your objectives', 'I join your team and work towards your goals. I answer for the numbers the way an employee would.'],
  ['I never build for the sake of building', 'I start with a real task, not a tool. I simplify the work first, then build only what it needs.'],
  ['I will be the first to tell you if I am not a good fit', 'Every project starts with a conversation, not a proposal. If I cannot help, I say so straight away.'],
  ['I bring fun, curiosity, and new ways of work to your team', 'I work inside your team, on real work. I try new tools together with your team, and your people learn as we go.'],
] as const;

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
      {/* One row per role: when, where and as what, what I did, and what it changed. */}
      <article className="work-story" aria-labelledby="torii-work">
        <p className="work-dates"><time dateTime="2026-06">Jun 2026</time> &ndash; Present</p>
        <div className="work-name">
          <h4 id="torii-work">Torii Minds</h4>
          <p className="work-role">Data Analyst &amp; Power Platform Developer</p>
        </div>
        <p className="work-copy">I build automations for Torii Minds. I launched 15+ Power Platform automations with AI. My other workflows handle bulk email delivery, answer questions about documents and schedule meetings.</p>
        <div className="work-result">
          <span className="work-motion work-handoff" aria-hidden="true"><i/><i/><i/></span>
          <p><strong>75%</strong><span>less manual effort</span></p>
        </div>
      </article>
      <article className="work-story" aria-labelledby="hub-work">
        <p className="work-dates"><time dateTime="2024-07">Jul 2024</time> &ndash; <time dateTime="2026-05">May 2026</time></p>
        <div className="work-name">
          <h4 id="hub-work">Technical Hub</h4>
          <p className="work-role">Data Analyst</p>
        </div>
        <p className="work-copy">I delivered 30+ Power BI dashboards. For faculty, I brought 5,000+ coding activity records into one view so they could evaluate students and spot top performers faster.</p>
        <div className="work-result">
          <span className="work-motion work-ranking" aria-hidden="true"><i/><i/><i/><i/></span>
          <p><strong>60%</strong><span>less time evaluating students</span></p>
        </div>
      </article>
    </section>
  </section>;
}
