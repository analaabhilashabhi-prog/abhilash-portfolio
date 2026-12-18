import { WarehouseMap } from './WarehouseMap';
import { StudyFilm } from './StudyFilm';
import { asset } from '../asset';

const chapters = [
  [0, 'Dashboards'], [4.5, 'Drivers'], [9.4, 'Systems'], [20, 'Business view'],
  [23.3, 'New source'], [27.9, 'Teams'], [32.3, 'Use cases'], [43.1, 'Buy'],
  [46.2, 'Build'], [49.3, 'Cost'], [52.4, 'Build or buy'], [58.8, 'Close'],
] as const;

export function AnalyticsSection() {
  return <section id="svc-data" aria-labelledby="analytics-heading" className="mx-auto w-full max-w-[1920px] px-6 py-16 text-white sm:px-8 md:px-10 md:py-24 lg:px-12 xl:px-16 2xl:px-20">
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-12 xl:gap-16">
      <header className="min-w-0 space-y-6 lg:order-last lg:self-center">
        <h2 id="analytics-heading" className="text-6xl font-semibold leading-none tracking-[-.06em] sm:text-7xl">Data Analytics</h2>
        <div>
          <h3 className="text-3xl font-medium tracking-tight sm:text-4xl">Know what changed and why.</h3>
          <div className="mt-5 max-w-xl space-y-4 text-base leading-relaxed text-white/75 xl:text-lg">
            <p>I connect sales, inventory and finance data in Power BI so your team can trace a headline number back to the records behind it. When revenue rises, I break the change down by volume, price, product mix and returns.</p>
            <p>That breakdown matters when a sales channel looks strong on revenue alone. I bring its costs and returns into the same view so you can see how much margin it contributed and decide where to invest next.</p>
          </div>
        </div>
      </header>
      <StudyFilm title="Animated data analytics study" poster={asset("/analytics/analytics.webp")}
        src={asset("/analytics/analytics-1080p60.mp4")} runtime={70.5} chapters={chapters}
        caption="Illustrative data. Select a chapter to explore how source records become reports and decisions." />
    </div>
    <WarehouseMap />
  </section>;
}
