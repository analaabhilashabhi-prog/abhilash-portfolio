import { StudyFilm } from './StudyFilm';
import { asset } from '../asset';

const chapters = [
  [0, 'Order entry'], [4.1, 'Spreadsheets'], [8, 'Invoice matching'],
  [16, 'Workflow design'], [20.5, 'Customer agents'], [25, 'Integrations'],
  [30, 'Logistics'], [34.5, 'Accounting'], [39.2, 'Time saved'], [53, 'Close'],
] as const;

const capabilities = [
  ['System integration', 'I schedule transfers between your store, warehouse and finance systems, validate the records and retry failed runs.'],
  ['AI-powered process automation', 'I build agents that handle routine decisions, such as allocating an order across two warehouses.'],
  ['Machine learning forecasting models', 'I compare demand forecasts with actual sales each month and retrain the model as buying patterns change.'],
  ['Approvals', 'I send exceptions to the person responsible, with the proposed action and the reason for it.'],
  ['Monitoring', 'I log each run and flag missing records or failed transfers while there is still time to act.'],
  ['Time saved', 'I compare weekly handling time before and after automation so each team can see the hours it gets back.'],
];

export function AutomationSection() {
  return (
    <section id="svc-auto" aria-labelledby="automation-heading" className="mx-auto w-full max-w-[1920px] px-6 py-16 text-white sm:px-8 md:px-10 md:py-24 lg:px-12 xl:px-16 2xl:px-20">
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12 xl:gap-16">
        <header className="min-w-0 space-y-6 lg:self-center">
          <div>
            <p className="mb-3 text-sm text-emerald-300">Workflow automation</p>
            <h2 id="automation-heading" className="text-6xl font-semibold leading-none tracking-[-.06em] sm:text-8xl">Automation</h2>
          </div>
          <div>
            <h3 className="text-3xl font-medium tracking-tight sm:text-4xl">Less manual work, fewer mistakes.</h3>
            <div className="mt-5 max-w-xl space-y-4 text-base leading-relaxed text-white/75 xl:text-lg">
              <p>I connect the systems behind an order so your team enters the details once. When an order ships from two warehouses, the workflow can split the allocation, update stock and pass both shipment records to finance.</p>
              <p>I build checks into each handoff. If an invoice total differs from the payment, the workflow shows the two amounts and asks someone to review them. Routine matches go straight to the ledger.</p>
            </div>
          </div>
        </header>
        <StudyFilm title="Animated automation workflow study" poster={asset("/automation/automation.webp")}
          src={asset("/automation/automation-1080p60.mp4")} runtime={56 + 19/30} chapters={chapters}
          caption="Illustrative workflow data. Select a chapter to follow an order from entry to reconciliation." />
      </div>
      <dl tabIndex={0} aria-label="Automation capabilities" className="feature-strip feature-section-gap">
        {capabilities.map(([name, description]) => <div key={name}>
          <dt className="text-xl font-medium tracking-tight">{name}</dt>
          <dd className="mt-3 leading-relaxed text-white/65">{description}</dd>
        </div>)}
      </dl>
    </section>
  );
}
