import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { ToolItem } from './ToolsGridSection';
import './ToolFlow.css';

/*
 * The tool stack as one working pipeline: data, the code that shapes it, the dashboards and apps
 * built on it, the automation that runs between them, and the AI on top. The whole map runs on
 * its own, stage by stage: a stage lights up, pulses travel along every link to the next stage,
 * that stage lights up, and so on until everything is lit; then it rests and runs again.
 */

const STAGES = [
  { key: 'data', label: 'Data sources' },
  { key: 'code', label: 'Coding' },
  { key: 'dashboards', label: 'Dashboards & apps' },
  { key: 'automation', label: 'Automation' },
  { key: 'ai', label: 'AI' },
] as const;

const STEP_MS = 1150; // one stage: light up, then carry to the next
const LIGHT = 0.3; // part of a step spent lighting the stage before the links run
const HOLD_MS = 1900; // the whole map lit
const FADE_MS = 800; // back to rest
const CYCLE_MS = STAGES.length * STEP_MS + HOLD_MS + FADE_MS;

type Edge = { key: string; stage: number; from: string; to: string; p: number[] };

const pathOf = ([x1, y1, c1x, c1y, c2x, c2y, x2, y2]: number[]) =>
  `M${x1} ${y1} C${c1x} ${c1y} ${c2x} ${c2y} ${x2} ${y2}`;

function bezier(p: number[], t: number): [number, number] {
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * p[0] + b * p[2] + c * p[4] + d * p[6], a * p[1] + b * p[3] + c * p[5] + d * p[7]];
}
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const stageOf = (tool: ToolItem) => Math.max(0, STAGES.findIndex((s) => s.key === tool.category));

export function ToolFlow({ tools }: { tools: ToolItem[] }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const nodes = useRef(new Map<string, HTMLLIElement>());
  const edgesRef = useRef<Edge[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [seen, setSeen] = useState(false);

  const stages = STAGES.map((_, s) => tools.filter((t) => stageOf(t) === s));

  // Measure the cards and lay a curve from each tool to every tool in the next stage.
  const measure = useCallback(() => {
    const host = wrap.current;
    if (!host) return;
    const hr = host.getBoundingClientRect();
    setBox({ w: Math.round(hr.width), h: Math.round(hr.height) });
    const groups = STAGES.map((_, s) => tools.filter((t) => stageOf(t) === s));
    const out: Edge[] = [];
    for (let s = 0; s < groups.length - 1; s++) {
      for (const a of groups[s]) for (const b of groups[s + 1]) {
        const ea = nodes.current.get(a.id), eb = nodes.current.get(b.id);
        if (!ea || !eb) continue;
        const ra = ea.getBoundingClientRect(), rb = eb.getBoundingClientRect();
        const x1 = ra.right - hr.left, y1 = ra.top + ra.height / 2 - hr.top;
        const x2 = rb.left - hr.left, y2 = rb.top + rb.height / 2 - hr.top;
        const k = (x2 - x1) * 0.6;
        out.push({ key: a.id + '>' + b.id, stage: s, from: a.id, to: b.id, p: [x1, y1, x1 + k, y1, x2 - k, y2, x2, y2].map((n) => Math.round(n * 10) / 10) });
      }
    }
    edgesRef.current = out;
    setEdges(out);
  }, [tools]);

  useLayoutEffect(() => {
    measure();
    const host = wrap.current;
    if (!host) return;
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [measure]);

  // The run: drives the cards' states directly and draws the travelling light on one canvas
  // at the screen's own pixel density. It runs only while the section is on screen.
  useEffect(() => {
    const host = wrap.current;
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    if (!host || !cv || !ctx) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const groups = STAGES.map((_, s) => tools.filter((t) => stageOf(t) === s));
    let frame = 0, origin = 0, ink = '#000', lastStates = '', lastFrame = '';

    const colours = () => { ink = getComputedStyle(cv).color; };
    colours();
    const theme = new MutationObserver(colours);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    const setStates = (lit: number, now: number) => {
      const sig = lit + ':' + now;
      if (sig === lastStates) return;
      lastStates = sig;
      groups.forEach((list, s) => list.forEach((tool) => {
        const el = nodes.current.get(tool.id);
        if (!el) return;
        const state = s === now ? 'now' : s < lit ? 'on' : '';
        if (state) el.dataset.state = state; else delete el.dataset.state;
      }));
      host.querySelectorAll<HTMLElement>('.tflow-stage').forEach((el, s) => {
        if (s < lit) el.dataset.lit = ''; else delete el.dataset.lit;
      });
    };

    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      const t = (time - origin) % CYCLE_MS;
      const runEnd = STAGES.length * STEP_MS;
      const step = Math.min(STAGES.length - 1, Math.floor(t / STEP_MS));
      const within = (t - step * STEP_MS) / STEP_MS;
      const fading = t > runEnd + HOLD_MS;
      const fade = fading ? 1 - (t - runEnd - HOLD_MS) / FADE_MS : 1;

      // cards: every stage up to the current one is lit; the current one has just arrived
      if (fading) setStates(0, -1);
      else if (t >= runEnd) setStates(STAGES.length, -1);
      else setStates(step + 1, step);

      const w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return; // stacked layout: no links to draw
      // redraw only when the light has actually moved
      const sig = `${w}x${h}|${ink}|${edgesRef.current.length}|` + (fading ? 'f' + Math.round(fade * 200)
        : t >= runEnd ? 'all' : step + ':' + (within > LIGHT ? Math.round(within * 600) : 'l'));
      if (sig === lastFrame) return;
      lastFrame = sig;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      for (const e of edgesRef.current) {
        // how far the light has run along this link
        let p = 0;
        if (t >= runEnd || e.stage < step) p = 1;
        else if (e.stage === step && within > LIGHT) p = ease((within - LIGHT) / (1 - LIGHT));
        if (p <= 0) continue;
        ctx.globalAlpha = 0.85 * fade;
        ctx.beginPath();
        const n = Math.max(2, Math.ceil(28 * p));
        for (let i = 0; i <= n; i++) {
          const [x, y] = bezier(e.p, (i / n) * p);
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();
        if (p < 1) {
          const [x, y] = bezier(e.p, p);
          ctx.globalAlpha = fade;
          ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 0.16 * fade;
          ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    const start = () => {
      if (frame || reduced) return;
      origin = performance.now() + 900; // let the links draw in first
      lastStates = ''; lastFrame = '';
      frame = requestAnimationFrame(draw);
    };
    const stop = () => { cancelAnimationFrame(frame); frame = 0; };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setSeen(true); start(); } else stop();
    }, { threshold: 0.15 });
    io.observe(host);
    if (reduced) setStates(STAGES.length, -1);
    return () => { stop(); io.disconnect(); theme.disconnect(); };
  }, [tools]);

  return (
    <div ref={wrap} className={`tflow${seen ? ' is-in' : ''}`}>
      <svg className="tflow-links" width={box.w} height={box.h} viewBox={`0 0 ${box.w || 1} ${box.h || 1}`} aria-hidden="true">
        {edges.map((e, i) => <path key={e.key} d={pathOf(e.p)} pathLength={1} style={{ '--n': i } as CSSProperties} />)}
      </svg>
      <canvas ref={canvas} className="tflow-pulses" aria-hidden="true" />
      {stages.map((list, s) => (
        <section key={STAGES[s].key} className="tflow-stage" aria-label={STAGES[s].label} style={{ '--s': s } as CSSProperties}>
          <h3 className="tflow-stage-head" aria-hidden="true">
            <span className="tflow-stage-index">{String(s + 1).padStart(2, '0')}</span>
            <span>{STAGES[s].label}</span>
          </h3>
          <ul className="tflow-list">
            {list.map((tool, i) => (
              <li key={tool.id} className="tflow-node" style={{ '--i': i } as CSSProperties}
                ref={(el) => { if (el) nodes.current.set(tool.id, el); else nodes.current.delete(tool.id); }}>
                <span className="tflow-logo" aria-hidden="true">
                  {tool.src && <img src={tool.src} alt="" loading="lazy" decoding="async" />}
                </span>
                <span className="tflow-name">{tool.name}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
