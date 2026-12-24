import { useEffect, useRef } from 'react';
import { splitWords } from './letters';

/*
 * The horizon: a disc of night with a glowing rim, lying in the page under the hero. It is not
 * there at the top of the page: it fades in as its rim rises like a sunrise; inside it the
 * introduction is read word by word as the page scrolls; then it fades away and the page is light.
 *
 * The reader: words ahead wait hidden (low, tilted, soft); the next few rise dim; the words
 * read so far on the current line are lit; earlier lines lift away. The block slides so the
 * line being read stays at the same height on the screen.
 */

const PX_PER_WORD = 58;
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export function Horizon() {
  const section = useRef<HTMLElement>(null);
  const runway = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLParagraphElement>(null);
  const disc = useRef<HTMLDivElement>(null);
  const haze = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = section.current;
    const track = runway.current;
    const para = text.current;
    if (!root || !track || !para) return;
    const words = splitWords(para);
    const state = new Array<number>(words.length).fill(0); // 0 hidden, 1 dim, 2 lit, 3 gone
    const CLASSES = ['is-hidden', 'is-dim', 'is-lit', 'is-gone'];
    let lines: number[] = [];
    let lineHeight = 0;
    let frame = 0;
    let fadeFrame = 0;
    let target = 0; // the disc's opacity for where the page is
    let shown = 0; // the opacity it has now
    let shownLine = -1;

    const measure = () => {
      const tops: number[] = [];
      lines = words.map((w) => {
        const top = Math.round(w.offsetTop);
        let i = tops.findIndex((t) => Math.abs(t - top) < 4);
        if (i < 0) { tops.push(top); i = tops.length - 1; }
        return i;
      });
      lineHeight = parseFloat(getComputedStyle(para).lineHeight) || para.offsetHeight / Math.max(1, tops.length);
      track.style.height = `calc(100vh + ${words.length * PX_PER_WORD}px)`;
      shownLine = -1;
    };

    const set = (i: number, s: number) => {
      if (state[i] === s) return;
      words[i].classList.remove(CLASSES[state[i]]);
      words[i].classList.add(CLASSES[s]);
      state[i] = s;
    };

    const render = () => {
      frame = 0;
      const r = track.getBoundingClientRect();
      const vh = window.innerHeight;
      const travel = Math.max(1, r.height - vh);
      // 0 when the stage pins, 1 when it lets go
      const p = -r.top / travel;
      const head = p * (words.length + 2) - 1; // words read so far
      const current = head < 0 ? 0 : lines[Math.min(words.length - 1, Math.floor(head))] ?? 0;
      const done = p > 1.02;
      words.forEach((_, i) => {
        const line = lines[i];
        if (done) return set(i, 3);
        if (head < -0.5) return set(i, 0);
        if (line < current) return set(i, 3);
        if (i < head) return set(i, 2);
        if (line <= current + 1 && i < head + 9) return set(i, 1);
        set(i, 0);
      });
      if (current !== shownLine) {
        shownLine = current;
        para.style.transform = `translate3d(0, ${-current * lineHeight}px, 0)`;
      }
      const d = disc.current;
      if (!d) return;
      const box = d.getBoundingClientRect();
      // The night is not there at the top of the page: it fades in while its rim rises to the
      // top of the screen, and stays while the introduction is read
      // and until the page has risen over it.
      const docTop = box.top + window.scrollY;
      const start = Math.max(0, docTop - vh);
      const end = docTop - vh * 0.05;
      const fadeIn = end > start ? smooth((window.scrollY - start) / (end - start)) : 1;
      // Leaving, the night does not fade: it stays deep while the page rises over it as
      // daybreak (premium/Dawn.tsx), so it never washes through a pale blue.
      target = fadeIn;
      if (!fadeFrame) fadeFrame = requestAnimationFrame(fade);
      // The dock turns to night while the night is behind it.
      // Night once the disc covers the dock out to 15% from either side: its rim there sits
      // `sag` below the rim's middle.
      const R = d.offsetWidth / 2;
      const dx = window.innerWidth * 0.35;
      const sag = R - Math.sqrt(Math.max(0, R * R - dx * dx));
      const dockLine = vh - 40;
      // ...and not once the page's sheet has risen over the night behind the dock.
      const sheet = document.getElementById('portfolio-section');
      const night = target > 0.6 && box.top + sag < dockLine && box.bottom - sag > dockLine
        && (!sheet || sheet.getBoundingClientRect().top > dockLine);
      document.documentElement.toggleAttribute('data-night', night);
    };

    // The disc's opacity follows the page softly, so a wheel's steps do not show in it.
    const fade = () => {
      fadeFrame = 0;
      const d = disc.current;
      if (!d) return;
      const instant = matchMedia('(prefers-reduced-motion: reduce)').matches;
      shown = instant ? target : shown + (target - shown) * 0.14;
      if (Math.abs(target - shown) < 0.002) shown = target;
      d.style.opacity = shown.toFixed(3);
      if (haze.current) haze.current.style.opacity = Math.pow(1 - shown, 1.5).toFixed(3);
      if (shown !== target) fadeFrame = requestAnimationFrame(fade);
    };

    // Only while the horizon is on or near the screen: elsewhere on the page a scroll frame
    // asks it for no layout at all. Leaving, it settles once more (night off, words put away).
    let near = true;
    const schedule = () => { if (near && !frame) frame = requestAnimationFrame(render); };
    const resize = () => { measure(); if (near) schedule(); };
    const watch = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      if (!frame) frame = requestAnimationFrame(render);
    }, { rootMargin: '100% 0px' });
    watch.observe(root);
    measure();
    render();
    shown = target;
    if (disc.current) {
      disc.current.style.opacity = String(shown);
      if (haze.current) haze.current.style.opacity = Math.pow(1 - shown, 1.5).toFixed(3);
    }
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', resize);
    document.fonts?.ready.then(resize);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', resize);
      watch.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(fadeFrame);
      document.documentElement.removeAttribute('data-night');
    };
  }, []);

  return (
    <section ref={section} className="tm-horizon" aria-label="Introduction">
      <div ref={disc} className="tm-horizon__disc" aria-hidden="true">
        <span className="tm-horizon__cap" />
        <span className="tm-horizon__cap tm-horizon__cap--end" />
        <span ref={haze} className="tm-horizon__haze" />
      </div>
      <div ref={runway} className="tm-horizon__runway">
        <div className="tm-horizon__stage">
          <p ref={text} className="tm-manifesto">
            I’m Anala Abhilash, a data analyst and Power Platform developer.
            I build automated Power BI dashboards and reporting pipelines.
            Alongside delivery work, I have trained more than 700 students and professionals in analytics.
          </p>
        </div>
      </div>
    </section>
  );
}
