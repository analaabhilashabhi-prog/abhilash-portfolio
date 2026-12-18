import { StudyFilm } from './StudyFilm';
import { asset } from '../asset';

const chapters = [
  [0, 'Questions'], [11.7, 'One plan'], [16.3, 'Channels'],
  [24, 'History'], [30.9, 'Forecast'], [34.8, 'Live reporting'],
  [41, 'Stock signals'], [47.2, 'Decisions'], [68.2, 'Close'],
] as const;

const capabilities = [
  ['Demand planning', 'I forecast demand by product, colour and size using sales history and seasonal targets.'],
  ['Supply planning', 'I project stock by SKU, accounting for lead times, minimum order quantities and the weeks of cover you need.'],
  ['Purchasing', 'I turn replenishment proposals into orders your team can approve and follow through to delivery.'],
  ['Collection planning', 'I break seasonal targets down by category, product and colour so buyers can review the range together.'],
  ['Weekly review', 'I bring sales pace, forecast changes and stock risks into the meeting, with an AI summary of what needs attention.'],
  ['Scenario planning', 'I model a new market or warehouse separately so you can compare its impact before changing your operating plan.'],
];

export function SopSection() {
  return (
    <section id="svc-sop" aria-labelledby="sop-heading" className="mx-auto w-full max-w-[1920px] px-6 py-16 text-white sm:px-8 md:px-10 md:py-24 lg:px-12 xl:px-16 2xl:px-20">
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12 xl:gap-16">
        <header className="min-w-0 space-y-6 lg:self-center">
          <div>
            <p className="mb-3 text-sm text-emerald-300">Sales &amp; operations planning</p>
            <h2 id="sop-heading" className="text-6xl font-semibold leading-none tracking-[-.06em] sm:text-8xl">S&amp;OP</h2>
          </div>
          <div>
            <h3 className="text-3xl font-medium tracking-tight sm:text-4xl">One plan for sales, buying and stock.</h3>
            <div className="mt-5 max-w-xl space-y-4 text-base leading-relaxed text-white/75 xl:text-lg">
              <p>I bring sales, open orders and available stock into one planning view. I use demand forecasts and supplier lead times to show buyers which products need a reorder, how much to buy and when the shipment needs to arrive.</p>
              <p>If a product sells faster in one location, I compare a stock transfer with a new purchase. Your team can review both options in its weekly meeting and see how each one changes stock cover before approving the order.</p>
            </div>
          </div>
        </header>
        <StudyFilm title="Animated sales and operations planning study" poster={asset("/sop/planning-study.webp?v=spaced")}
          src={asset("/sop/planning-study-spaced-1080p60.mp4")} runtime={80 + 8/15} chapters={chapters}
          caption="Illustrative sales and inventory data. Select a chapter to explore the planning cycle." />
      </div>
      <dl tabIndex={0} aria-label="Planning capabilities" className="feature-strip feature-section-gap">
        {capabilities.map(([name, description]) => <div key={name}>
          <dt className="text-xl font-medium tracking-tight">{name}</dt>
          <dd className="mt-3 leading-relaxed text-white/65">{description}</dd>
        </div>)}
      </dl>
    </section>
  );
}
