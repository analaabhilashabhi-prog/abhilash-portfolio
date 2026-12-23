import React, { memo, useMemo } from 'react';
import { CaseReel } from '../../telemyr/CaseReel';
import logo1Url from '../../assets/logos/solid/tool-1.svg';
import logo2Url from '../../assets/logos/solid/tool-2.svg';
import logo3Url from '../../assets/logos/solid/tool-3.svg';
import logo4Url from '../../assets/logos/solid/tool-4.svg';
import logo5Url from '../../assets/logos/solid/tool-5.svg';
import logo6Url from '../../assets/logos/solid/tool-6.svg';
import logo7Url from '../../assets/logos/solid/tool-7.svg';
import logo8Url from '../../assets/logos/solid/tool-8.svg';
import logo9Url from '../../assets/logos/solid/tool-9.svg';
import n8nUrl from '../../assets/logos/solid/tool-n8n.svg';
import { JitterTextReveal } from './JitterTextReveal';
import { ToolFlow } from './ToolFlow';

export interface ToolItem {
  id: string;
  name?: string;
  category?: string;
  src?: string;
}

interface ToolsGridSectionProps {
  tools?: ToolItem[];
  isProjectsIntroActive?: boolean;
  introKey?: number;
}

const defaultTools: ToolItem[] = [
  // grouped as they are used: data, code, dashboards and apps, automation, AI
  { id: 'tool-2', name: 'Excel', src: logo2Url, category: 'data' },
  { id: 'tool-4', name: 'Azure SQL', src: logo4Url, category: 'data' },
  { id: 'tool-3', name: 'Snowflake', src: logo3Url, category: 'data' },
  { id: 'tool-8', name: 'Python', src: logo8Url, category: 'code' },
  { id: 'tool-1', name: 'Power BI', src: logo1Url, category: 'dashboards' },
  { id: 'tool-6', name: 'Power Apps', src: logo6Url, category: 'dashboards' },
  { id: 'tool-5', name: 'Power Automate', src: logo5Url, category: 'automation' },
  { id: 'tool-10', name: 'n8n', src: n8nUrl, category: 'automation' },
  { id: 'tool-7', name: 'Copilot', src: logo7Url, category: 'ai' },
  { id: 'tool-9', name: 'Claude', src: logo9Url, category: 'ai' },
];

const caseStudies = [
  {
    id: 'fourth-section', name: 'Loop', project: 'Task management system', video: 'loop', runtime: 86,
    measure: 'Daily reporting from 300,000+ attendance logs.',
    description: 'I brought tasks, biometric attendance and daily work logs into one portal. Teams can export their records to Excel or PDF, with access managed across four roles.',
    chapters: [[0, 'Sign-in'], [35, 'Tasks'], [73, 'Attendance']],
    start: 45,
  },
  {
    id: 'fifth-section', name: 'Technical Hub', project: 'Analytics dashboard', video: 'technical-hub', runtime: 23,
    measure: 'Ten years of operations in one dashboard.',
    description: 'I connected training, placement and operations records so teams can trace a program across years and compare its results in one view.',
    chapters: [[0, 'Training'], [4, 'Yearly counts'], [9, 'Certifications'], [14, 'Energy']],
    start: 11,
  },
] as const;

// Memoised, with its heavy parts made once: when the "Selected case studies" line replays,
// only that line renders again, not the tool flow and every reel with it.
export const ToolsGridSection = memo(function ToolsGridSection({
  tools = defaultTools,
  isProjectsIntroActive = false,
  introKey = 0,
}: ToolsGridSectionProps) {
  const flow = useMemo(() => <ToolFlow tools={tools} />, [tools]);
  const reels = useMemo(
    () => caseStudies.map((study, index) => <CaseReel key={study.id} study={study} index={index} total={caseStudies.length} />),
    [],
  );
  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 md:px-10 lg:px-12 pt-0 pb-16 flex flex-col">
      <section id="third-section-content" aria-labelledby="stack-title" className="py-16 md:py-24">
        <header className="tools-left-content mx-auto mb-12 max-w-3xl text-center md:mb-20">
          <h2 id="stack-title" className="text-5xl font-medium leading-none tracking-[-.055em] sm:text-7xl">Tool Stack</h2>
          <p className="mx-auto mt-5 max-w-xl leading-relaxed text-white/70 sm:text-lg">
            I use these tools to connect data, build reports and automate the work between them.
          </p>
        </header>
        {flow}
      </section>

      <section className="case-cinema" aria-label="Selected case studies">
        <div id="projects-intro-section" className="projects-intro-section case-intro">
          <JitterTextReveal
            key={introKey}
            text="Selected case studies"
            trigger={isProjectsIntroActive}
            renderAsDots={true}
            enableScrollScale={false}
            stagger={28}
            className="text-[32px] sm:text-[48px] lg:text-[62px] font-bold text-white tracking-[-0.038em] leading-[1.08] text-center"
            style={{ fontFamily: 'var(--font-heading)' }}
          />
        </div>
        <nav aria-label="Case studies" className="case-selector">
          {caseStudies.map(project => (
            <a key={project.id} href={'#' + project.id}>{project.name}</a>
          ))}
        </nav>
        {/* Each case study plays as a showreel, one after the other. */}
        {reels}
      </section>
    </div>
  );
});
