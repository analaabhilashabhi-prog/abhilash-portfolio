import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { StudyFilm } from '../components/StudyFilm';
import { getLenis } from './smooth';
import { asset } from '../asset';

/*
 * A case study as a showreel. A pinned stage holds the project's name in giant type and,
 * in front of it, seven rounded bars like a level meter. The bars are windows onto the
 * project's film: at first each is a warm gradient resting at its own level and breathing a
 * little; as the page scrolls they rise to full height from the middle outwards, the colour
 * draining out of each so the film shows through; then the gaps close, the corners square
 * and the margins go, until the film fills the screen. The bars move like a meter: quick to
 * rise, slow to fall. A click opens the walkthrough with its controls and chapters.
 */

export type CaseStudy = {
  id: string;
  name: string;
  project: string;
  video: string;
  runtime: number;
  measure: string;
  description: string;
  chapters: ReadonlyArray<readonly [number, string]>;
  start: number;
};

const BARS = 7;
/* Each bar's tint is a gradient in the theme's ink, a different shade for each bar
   (telemyr.css, .tm-reel__tints). */
/** Each bar's resting level, as a share of the stage's height. */
const REST = [0.18, 0.26, 0.12, 0.3, 0.16, 0.22, 0.14];
/** When each bar starts to rise: the middle one first, then outwards. */
const RISE: number[] = [];
[3, 2, 4, 1, 5, 0, 6].forEach((bar, i) => { RISE[bar] = 0.045 * i; });
/** When each gap closes (gap g lies between bar g and bar g + 1). */
const MERGE: number[] = [];
[2, 3, 1, 4, 0, 5].forEach((gap, i) => { MERGE[gap] = 0.035 * i; });
/** Time constants of the meter, in ms: rising, falling. */
const ATTACK = 70;
const RELEASE = 420;

const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x: number) => x * x * (3 - 2 * x);
const span = (x: number, a: number, b: number) => clamp((x - a) / (b - a));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function CaseReel({ study, index, total }: { study: CaseStudy; index: number; total: number }) {
  const clipId = `tm-reel-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const runway = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const rects = useRef<(SVGRectElement | null)[]>([]);
  const tints = useRef<(HTMLSpanElement | null)[]>([]);
  const cursor = useRef<HTMLSpanElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const track = runway.current;
    const box = stage.current;
    const film = video.current;
    if (!track || !box || !film) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const level = REST.slice();
    let frame = 0;
    let last = 0;
    let visible = false;
    let W = 0;
    let H = 0;

    const measure = () => {
      W = box.clientWidth;
      H = box.clientHeight;
      document.documentElement.style.setProperty('--tm-vw', `${document.documentElement.clientWidth}px`);
    };

    const draw = (now: number) => {
      const dt = last ? Math.min(100, now - last) : 16;
      last = now;
      const r = track.getBoundingClientRect();
      const travel = Math.max(1, r.height - box.offsetHeight);
      const p = reduced.matches ? 1 : clamp(-r.top / travel);
      const rise = span(p, 0, 0.58);
      const fill = smooth(span(p, 0.62, 0.88));
      const margin = 0.03 * W;
      const gap = 0.012 * W;
      const bar = (W - 2 * margin - (BARS - 1) * gap) / BARS;
      const lift = margin * (1 - fill); // the bars stand a little above the floor until they fill
      const floor = H - lift;
      const merged = (g: number) => smooth(span(p, 0.62 + MERGE[g], 0.78 + MERGE[g]));
      let x = margin * (1 - merged(0));
      for (let n = 0; n < BARS; n++) {
        const idle = REST[n] + 0.05 * Math.sin(now * 0.0006 + 1.9 * n);
        const up = smooth(span(rise, RISE[n], RISE[n] + 0.73));
        const target = mix(idle, 1 + lift / H, up);
        const tau = target > level[n] ? ATTACK : RELEASE;
        level[n] += (target - level[n]) * (1 - Math.exp(-dt / tau));
        const left = merged(n === 0 ? 0 : n - 1);
        const right = merged(n === BARS - 1 ? BARS - 2 : n);
        const h = Math.max(level[n] * H, fill * (H + lift));
        const w = bar + (n === 0 ? margin * left : 0.5 * gap * left) + (n === BARS - 1 ? margin * right : 0.5 * gap * right);
        const seam = n < BARS - 1 ? right : 0; // merged bars overlap a pixel, so no hairline shows between them
        const radius = (bar / 2) * (1 - Math.max(left, right));
        const y = floor - h;
        const tall = Math.max(0, h + lift + 2);
        const rect = rects.current[n];
        if (rect) {
          rect.setAttribute('x', x.toFixed(1));
          rect.setAttribute('y', y.toFixed(1));
          rect.setAttribute('width', (w + seam).toFixed(1));
          rect.setAttribute('height', tall.toFixed(1));
          rect.setAttribute('rx', radius.toFixed(1));
        }
        const tint = tints.current[n];
        if (tint) {
          const o = 0.95 * (1 - up);
          tint.style.opacity = o.toFixed(3);
          if (o > 0.003) {
            tint.style.width = `${w.toFixed(1)}px`;
            tint.style.height = `${tall.toFixed(1)}px`;
            tint.style.borderRadius = `${radius.toFixed(1)}px`;
            tint.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
          }
        }
        x += w + (n < BARS - 1 ? gap * (1 - right) : 0);
      }
      box.classList.toggle('is-open', p > 0.9);
      frame = visible ? requestAnimationFrame(draw) : 0;
    };

    const start = () => { if (!frame) { last = 0; frame = requestAnimationFrame(draw); } };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        if (!film.src) { film.src = asset(`/case-studies/${study.video}.mp4#t=${study.start}`); }
        if (!document.hidden && !dialog.current?.open) void film.play().catch(() => {});
        start();
      } else {
        film.pause();
      }
    }, { rootMargin: '25% 0px' });
    const ro = new ResizeObserver(() => { measure(); if (visible) start(); });
    const onVisibility = () => {
      if (document.hidden) film.pause();
      else if (visible && !dialog.current?.open) void film.play().catch(() => {});
    };
    measure();
    io.observe(track);
    ro.observe(box);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      cancelAnimationFrame(frame);
      frame = 0;
      visible = false;
    };
  }, [study.video, study.start]);

  // The label that follows the pointer over the stage.
  useEffect(() => {
    const box = stage.current;
    const label = cursor.current;
    if (!box || !label) return;
    let frame = 0;
    let x = 0, y = 0, tx = 0, ty = 0;
    const follow = () => {
      x += (tx - x) * 0.2;
      y += (ty - y) * 0.2;
      label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      frame = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(follow) : 0;
    };
    const move = (e: globalThis.PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = box.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      if (!box.classList.contains('is-pointing')) { x = tx; y = ty; box.classList.add('is-pointing'); }
      if (!frame) frame = requestAnimationFrame(follow);
    };
    const leave = () => box.classList.remove('is-pointing');
    box.addEventListener('pointermove', move);
    box.addEventListener('pointerleave', leave);
    return () => {
      box.removeEventListener('pointermove', move);
      box.removeEventListener('pointerleave', leave);
      cancelAnimationFrame(frame);
    };
  }, []);

  const show = () => {
    setOpen(true);
    video.current?.pause();
    getLenis()?.stop();
    dialog.current?.showModal();
  };
  const hide = () => dialog.current?.close();
  const closed = () => {
    setOpen(false);
    getLenis()?.start();
    const r = runway.current?.getBoundingClientRect();
    if (r && r.bottom > 0 && r.top < innerHeight) void video.current?.play().catch(() => {});
  };
  const backdrop = (e: PointerEvent<HTMLDialogElement>) => { if (e.target === e.currentTarget) hide(); };

  return (
    <article id={study.id} className="tm-reel" aria-labelledby={`${study.id}-name`}>
      <div ref={runway} className="tm-reel__runway">
        <div ref={stage} className="tm-reel__stage" onClick={show}>
          <div className="tm-reel__title">
            <p className="tm-reel__index" aria-hidden="true">
              {String(index + 1).padStart(2, '0')}<span> / {String(total).padStart(2, '0')}</span>
            </p>
            <h3 id={`${study.id}-name`} className="tm-reel__word" style={{ '--chars': study.name.length } as CSSProperties}>
              {study.name}
            </h3>
          </div>
          <div className="tm-reel__film" style={{ clipPath: `url(#${clipId})` }}>
            <video ref={video} muted playsInline loop preload="none" aria-hidden="true" data-screen-recording
              poster={asset(`/case-studies/${study.video}.webp`)} />
          </div>
          <div className="tm-reel__tints" aria-hidden="true">
            {Array.from({ length: BARS }, (_, i) => (
              <span key={i} ref={(el) => { tints.current[i] = el; }} />
            ))}
          </div>
          <p className="tm-reel__hint" aria-hidden="true">Click · full walkthrough</p>
          <span ref={cursor} className="tm-reel__cursor" aria-hidden="true"><span>Watch walkthrough</span></span>
          <svg className="tm-reel__defs" width="0" height="0" aria-hidden="true" focusable="false">
            <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
              {Array.from({ length: BARS }, (_, i) => <rect key={i} ref={(el) => { rects.current[i] = el; }} />)}
            </clipPath>
          </svg>
        </div>
      </div>

      <header className="case-caption tm-reel__caption">
        <div>
          <p>{study.project}</p>
          <h2>{study.measure}</h2>
        </div>
        <div>
          <p>{study.description}</p>
          <button type="button" className="tm-reel__open" onClick={show}>
            Watch the walkthrough <span aria-hidden="true">↗</span>
          </button>
        </div>
      </header>

      <dialog ref={dialog} className="tm-reel__dialog" aria-label={`${study.name} walkthrough`}
        onClose={closed} onPointerDown={backdrop}>
        <button type="button" className="tm-reel__close" onClick={hide}>Close</button>
        {open && (
          <StudyFilm title={study.name + ' walkthrough'} src={asset(`/case-studies/${study.video}.mp4#t=${study.start}`)}
            poster={asset(`/case-studies/${study.video}.webp`)} runtime={study.runtime} chapters={study.chapters} screenRecording />
        )}
      </dialog>
    </article>
  );
}
