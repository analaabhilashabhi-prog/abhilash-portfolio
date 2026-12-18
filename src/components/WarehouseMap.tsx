import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import './WarehouseMap.css';

const apps = ['S&OP', 'Analytics', 'Retailer ATS', 'Assistant'];
const audiences = ['For planners', 'For the whole team', 'For retail partners', 'Answers for everyone'];
const sources = [
  { name: 'Online store', short: 'Orders, products, customers', detail: 'Product variants, customer orders, refunds and abandoned baskets.', rows: 12480, feeds: [0,1,2,3] },
  { name: 'Paid search', short: 'Spend, clicks, conversions', detail: 'Search campaign costs, conversions and attributed sales.', rows: 3210, feeds: [1,3] },
  { name: 'Paid social', short: 'Spend, ROAS, placements', detail: 'Ad placement performance and the return on each campaign.', rows: 4870, feeds: [1,3] },
  { name: 'Web analytics', short: 'Traffic, funnels, markets', detail: 'Traffic sources, visitor journeys and conversion events.', rows: 28940, feeds: [1] },
  { name: 'Warehouse', short: 'Stock, inbound, shipments', detail: 'On-hand stock, inbound deliveries and damaged inventory.', rows: 6120, feeds: [0,1,2,3] },
  { name: 'Wholesale', short: 'B2B orders, pipeline', detail: 'Wholesale orders, booked quantities and the sales pipeline.', rows: 940, feeds: [0,1,2] },
  { name: 'Budget', short: 'Plan and forecast', detail: 'Channel budgets, monthly targets and forecast revisions.', rows: 380, feeds: [0,1] },
  { name: 'Accounting', short: 'Invoices and costs', detail: 'Invoice and cost records used to reconcile revenue and margin.', rows: 2260, feeds: [1,3] },
];

const media = (query: string) => {
  const m = matchMedia(query);
  return { subscribe: (fn: () => void) => { m.addEventListener('change', fn); return () => m.removeEventListener('change', fn); }, read: () => m.matches };
};
const smallScreen = media('(max-width: 767px)');
const prefersStill = media('(prefers-reduced-motion: reduce)');
const formatter = new Intl.NumberFormat('en-US');

export function WarehouseMap() {
  const narrow = useSyncExternalStore(smallScreen.subscribe, smallScreen.read);
  const still = useSyncExternalStore(prefersStill.subscribe, prefersStill.read);
  const [auto, setAuto] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const [pin, setPin] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [visible, setVisible] = useState(false);
  const [tabActive,setTabActive] = useState(!document.hidden);
  const diagram = useRef<SVGSVGElement>(null);
  const section = useRef<HTMLElement>(null);
  const count = useRef<SVGTSpanElement>(null);
  const manual = hover ?? focus ?? pin;
  const selected = manual ?? auto;
  const isSource = selected < 8;
  const appIndex = selected - 8;
  const isInput = (i: number) => isSource ? selected === i : sources[i].feeds.includes(appIndex);
  const isOutput = (i: number) => isSource ? sources[selected].feeds.includes(i) : appIndex === i;
  const running = visible && tabActive;
  useEffect(() => {
    const svg = diagram.current;
    if (!svg) return;
    const observer = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    observer.observe(svg);
    const visibility = () => setTabActive(!document.hidden);
    const outside = (e: PointerEvent) => { if (!(e.target instanceof Element) || !section.current?.contains(e.target) || !e.target.closest('[role=button], button')) setPin(null); };
    document.addEventListener('visibilitychange', visibility);
    document.addEventListener('pointerdown', outside);
    return () => { observer.disconnect();document.removeEventListener('visibilitychange',visibility);document.removeEventListener('pointerdown',outside); };
  }, []);
  useEffect(() => {
    if (!running || still || manual !== null) return;
    const timer = window.setInterval(() => setAuto(i => (i+1)%8),3200);
    return () => clearInterval(timer);
  }, [running, still, manual]);
  useEffect(() => {
    if (running && !still) diagram.current?.unpauseAnimations();
    else diagram.current?.pauseAnimations();
  }, [running, still]);
  useEffect(() => {
    if (!running || !isSource || !count.current) return;
    const node = count.current;
    const total = sources[selected].rows;
    const start = performance.now();
    let frame = 0;
    function tick(now: number) {
      const t = still ? 1 : Math.min(1, Math.max(0,(now-start)/1600));
      node.textContent = '+'+formatter.format(Math.round(total*(1-(1-t)**3)))+' rows';
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    tick(start);
    return () => cancelAnimationFrame(frame);
  }, [selected, isSource, running, still]);

  const width = narrow ? 440 : 1440;
  const height = narrow ? 630 : 655;
  const cx = width/2, cy = narrow ? 383 : 335;
  const poolRadius = narrow ? 29 : 48;
  const input = (i: number) => narrow
    ? { x:i%2===0 ? 167 : 273, y:55 + Math.floor(i/2)*69 }
    : { x:90+i*180, y:100 };
  const output = (i: number) => ({ x: narrow ? 55+i*110 : 145+i*(1150/3), y:narrow ? 548 : 566 });
  const inPath = (i: number) => {
    const {x,y}=input(i);
    return narrow ? `M${x},${y} C${cx+(x-cx)*.35},${y} ${cx+(x-cx)*.35},${cy-58} ${cx},${cy}`
      : `M${x},${y} C${x},${y+133} ${cx},${cy-134} ${cx},${cy}`;
  };
  const outPath = (i: number) => {
    const {x,y}=output(i);
    return `M${cx},${cy} C${cx},${cy+105} ${x},${y-85} ${x},${y}`;
  };
  const interactions = (id: number) => ({
    onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === 'mouse') { setHover(id); setFocus(null); } },
    onPointerLeave: () => setHover(null),
    onFocus: (e: React.FocusEvent) => { if (e.currentTarget.matches(':focus-visible')) { setFocus(id); setHover(null); } },
    onBlur: () => setFocus(null),
    onClick: (e: React.MouseEvent) => { if (e.detail === 0 || hover === null) setPin(p => p === id ? null : id); },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {setPin(null);setFocus(null);setHover(null);}
      if ((e.key === 'Enter' || e.key === ' ') && e.currentTarget.tagName.toLowerCase() === 'g') {
        e.preventDefault();setPin(p => p === id ? null : id);
      }
    },
  });
  // Flex the two control points briefly when a route is picked, then settle.
  const flex = (d: string, offset: number) => {
    const [x,y,c1x,c1y,c2x,c2y,ex,ey] = d.match(/-?[\d.]+/g)!.map(Number);
    return `M${x},${y} C${c1x+offset},${c1y} ${c2x-offset},${c2y} ${ex},${ey}`;
  };
  const stream = (d: string, active: boolean, lag: number) => <g>
    <path className={active ? 'wm-line active' : 'wm-line'} d={d}>
      {running && active && !still && <animate key={selected} attributeName="d" begin="indefinite"
        values={[d, flex(d,7), flex(d,-3), d].join(';')} dur=".48s"
        ref={el=>{if(el instanceof SVGAnimationElement) el.beginElement();}}/>}
    </path>
    {running && !still && <g key={selected} className="wm-drop">
      {(active ? [0,1] : [0]).map(n => <ellipse key={n} opacity={active ? 1 : .3} rx={active ? (n ? 4 : 6) : 3} ry={active ? (n ? 3.3 : 4.6) : 2}>
        <animateMotion path={d} rotate="auto" dur={active ? "1.9s" : "6s"} repeatCount="indefinite" begin="indefinite"
          ref={el=>{if(el instanceof SVGAnimationElement) el.beginElementAt(-((n*.94+lag)%1.9));}} />
      </ellipse>)}
    </g>}
  </g>;
  const runIndex = 3;
  const times = ['06:00','09:00','12:00','15:00'];
  return <section ref={section} id="data-map" aria-labelledby="warehouse-heading" className="warehouse-section">
    <header>
      <h3 id="warehouse-heading">One warehouse for every system.</h3>
      <p>I connect your existing systems to one data warehouse and refresh their records throughout the day. Every application reads from that model, so a measure has the same meaning wherever your team uses it.</p>
    </header>
    <svg ref={diagram} className="wm-diagram" viewBox={`0 0 ${width} ${height}`} aria-label="Interactive data routes from eight systems to four applications">
      {sources.map((s,i)=><g key={s.name}>{stream(inPath(i),isInput(i),i*.23)}</g>)}
      {apps.map((s,i)=><g key={s}>{stream(outPath(i),isOutput(i),.55+i*.27)}</g>)}
      <g transform={`translate(${cx} ${cy})`}>
        <path key={selected} className={running && !still ? "wm-pool flowing" : "wm-pool"} transform={`scale(${poolRadius/50})`} d="M0 -50 C27 -51 50 -30 50 0 C51 28 32 49 8 50 Q2 51 -2 55 Q-6 58 -10 50 C-38 47 -51 23 -50 -2 C-49 -30 -30 -50 0 -50Z"/>
      </g>
      <g textAnchor={narrow ? 'middle':'start'} transform={narrow ? `translate(${cx},443)` : 'translate(787,330)'}>
        {narrow && <rect x="-108" y="-20" width="216" height="51" fill="black" />}
        <text className="wm-warehouse-title">One data warehouse</text>
        <text y={narrow ? 23 : 26} className="wm-meta">{isSource ? <>Syncing {sources[selected].name} · <tspan ref={count}/></> : <>{apps[appIndex]} reads from {sources.filter(s=>s.feeds.includes(appIndex)).length} systems</>}</text>
      </g>
      {!narrow && <>
        <g transform="translate(35 306)"><text className="wm-meta">Defined once</text><text y="34" className="wm-warehouse-title">Net sales</text><text y="61" className="wm-meta">Sales less discounts and returns, excluding VAT</text></g>
        <g transform="translate(1412 306)" textAnchor="end"><text className="wm-meta">Refresh schedule</text>
          {times.map((t,i)=><g key={t} transform={`translate(${-260+i*67} 12)`}><rect width="62" height="25" rx="12" className={i===runIndex?'wm-chip current':'wm-chip'}/><text x="31" y="17" textAnchor="middle" className={i===runIndex?'wm-time current':'wm-time'}>{i===runIndex?'• ':i<runIndex?'✓ ':''}{t}</text></g>)}
          <text y="60" className="wm-meta">Each refresh is checked before release.</text>
        </g>
      </>}
      {sources.map((s,i)=>{
        const {x,y}=input(i), side=i%2===0 ? -1 : 1;
        const tx=narrow ? side*17 : 0;
        return <g key={s.name} transform={`translate(${x},${y})`} className="wm-hit" tabIndex={0} role="button" aria-label={s.name}
          aria-pressed={selected===i} {...interactions(i)}>
          <rect x={narrow ? (side<0?-160:-12):-86} y={narrow?-33:-80} width={172} height={narrow?64:102} fill="transparent"/>
          <g textAnchor={narrow?(side<0?'end':'start'):'middle'}>
            <text x={tx} y={narrow?-3:-50} className="wm-name">{s.name}</text>
            <text x={tx} y={narrow?17:-28} className="wm-meta">{s.short}</text>
          </g>
          <circle r={narrow?6:8} className={isInput(i)?'wm-point active':'wm-point'} />
        </g>;
      })}
      {apps.map((app,i)=>{
        const {x,y}=output(i);
        return <g key={app} transform={`translate(${x},${y})`} tabIndex={0} role="button" className="wm-hit" aria-label={app}
          aria-pressed={selected===8+i} {...interactions(8+i)}>
          <rect x={narrow?-52:-110} y="-20" width={narrow?104:220} height="89" fill="transparent"/>
          <circle r={narrow?8:12} className={isOutput(i)?'wm-output on':'wm-output'}/>
          <text textAnchor="middle" y="37" className={isOutput(i)?'wm-name':'wm-name dim'}>{app}</text>
          <text textAnchor="middle" y="58" className="wm-meta">{audiences[i]}</text>
        </g>;
      })}
    </svg>
    {narrow && <div className="wm-mobile-meta"><div><small>Defined once</small><strong>Net sales</strong><span>Sales less discounts and returns, excluding VAT</span></div>
      <div><small>Refresh schedule</small><strong>{times[runIndex]}</strong><span>Each refresh is checked before release.</span></div></div>}
    <p className="wm-hint">Hover, focus or tap a system or app to trace its connections. Tap again to release.</p>
    <ul className="wm-sources feature-strip feature-section-gap">{sources.map((s,i)=><li key={s.name}>
      <button type="button" {...interactions(i)} aria-pressed={selected===i}><strong>{s.name}</strong><span>{s.detail}</span><small>Feeds {s.feeds.map(j=>apps[j]).join(', ')}</small></button>
    </li>)}</ul>
  </section>;
}
