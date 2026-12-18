import { StudyFilm } from './StudyFilm';
import { asset } from '../asset';

const chapters = [
  [0, 'Daily handover'], [5, 'AI draft'], [11, 'Review'], [17, 'Power Platform'],
  [23, 'Loop'], [30, 'Claude Technical Hub'],
] as const;

export function AIImplementationSection() {
  return <section id="svc-ai" aria-labelledby="ai-implementation-heading" className="mx-auto w-full max-w-[1920px] px-6 py-16 text-white sm:px-8 md:px-10 md:py-24 lg:px-12 xl:px-16 2xl:px-20">
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-12 xl:gap-16">
      <header className="min-w-0 space-y-6 lg:order-last lg:self-center">
        <h2 id="ai-implementation-heading" className="text-6xl font-semibold leading-none tracking-[-.06em] sm:text-7xl">AI Implementation</h2>
        <div>
          <h3 className="text-3xl font-medium tracking-tight sm:text-4xl">I put AI to work inside the tools your team uses.</h3>
          <div className="mt-5 max-w-xl space-y-4 text-base leading-relaxed text-white/75 xl:text-lg">
            <p>Take a shift handover. I can connect the daily logs, use AI to draft a summary and flag missing details, then have Power Automate send it once the lead approves it. The next shift gets one clear update, and the lead spends review time on the items that need a decision.</p>
            <p>I’ve delivered 15+ Power Platform automations incorporating AI, cutting manual effort by up to 75%. I also use Claude Code to build custom applications. In Loop, teams turn daily work records into Excel and PDF reports. At Claude Technical Hub, one platform tracks 900+ certified students and 160+ shipped AI projects.</p>
          </div>
        </div>
      </header>
      <StudyFilm title="AI implementation in everyday work" poster={asset("/ai/implementation.webp")}
        src={asset("/ai/implementation-1080p60.mp4")} runtime={41} chapters={chapters}
        caption="The shift handover illustrates a possible workflow. The second half shows my Power Platform, Loop and Claude Technical Hub work." />
    </div>
  </section>;
}
