import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import './ThemeSwitch.css';

type Theme = 'light' | 'dark';
const KEY = 'portfolio-theme';
/** Each theme's paper (theme.css), the colour the disc carries in. */
const PAPER: Record<Theme, string> = { light: '#fff', dark: '#000' };
// The page curtain's curve, so every big change on the site moves alike.
const CURTAIN = 'cubic-bezier(0.65, 0, 0.35, 1)';
const COVER_MS = 720;
const AWAY_MS = 820;

const saved = (): Theme => {
  try {
    const value = localStorage.getItem(KEY);
    if (value === 'dark' || value === 'light') return value;
  } catch { /* storage can be disabled */ }
  return 'light'; // light unless the visitor has chosen dark
};

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

/** The theme at once: no colour eases on its own afterwards and costs the next frames. */
function applyAtOnce(theme: Theme) {
  const still = document.createElement('style');
  still.textContent = '*,*::before,*::after{transition:none!important}';
  document.head.appendChild(still);
  apply(theme);
  void getComputedStyle(document.body).color; // settle the styles while transitions are off
  still.remove();
}

const frames = (n: number) => new Promise<void>((done) => {
  const step = () => (n-- <= 0 ? done() : requestAnimationFrame(step));
  requestAnimationFrame(step);
});
/** Resolves once the browser has caught up (or after `ms` at most). */
const idle = (ms: number) => new Promise<void>((done) => {
  if ('requestIdleCallback' in window) requestIdleCallback(() => done(), { timeout: ms });
  else setTimeout(done, ms);
});

/** A disc centred on the switch, wide enough that its paper covers the farthest corner, and where it goes after. */
function geometry(button: HTMLElement) {
  const r = button.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const radius = Math.ceil(reach / 0.93) + 4;
  // away: on past the middle of the screen until it has left it
  const cx = innerWidth / 2 - x, cy = innerHeight / 2 - y;
  const len = Math.hypot(cx, cy) || 1;
  const go = radius * 2.25;
  return {
    size: radius * 2,
    at: `translate3d(${x - radius}px, ${y - radius}px, 0)`,
    away: `translate3d(${x - radius + (cx / len) * go}px, ${y - radius + (cy / len) * go}px, 0)`,
  };
}

export function ThemeSwitch() {
  const cut = useId().replace(/:/g, '');
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'));
  const flood = useRef<HTMLDivElement | null>(null);
  const busy = useRef(false);

  // The disc lives on the page itself, outside the bar and its blending.
  useEffect(() => {
    const disc = document.createElement('div');
    disc.className = 'ts-flood';
    disc.setAttribute('aria-hidden', 'true');
    document.body.appendChild(disc);
    flood.current = disc;
    return () => { disc.remove(); flood.current = null; };
  }, []);

  // Another tab changing the theme.
  useEffect(() => {
    const sync = (e: StorageEvent) => { if (e.key === KEY) { const t = saved(); apply(t); setTheme(t); } };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const next: Theme = theme === 'dark' ? 'light' : 'dark';

  const toggle = async (button: HTMLButtonElement) => {
    if (busy.current) return;
    const to = next;
    try { localStorage.setItem(KEY, to); } catch { /* keep it for this visit */ }
    const disc = flood.current;
    if (!disc || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply(to); setTheme(to); return;
    }
    busy.current = true;
    setTheme(to); // the icon turns at once; the page follows under the disc

    const { at, away, size } = geometry(button);
    disc.style.width = disc.style.height = `${size}px`;
    disc.style.setProperty('--ts-paper', PAPER[to]);

    const dock = document.querySelector<HTMLElement>('.portfolio-dock');
    dock?.setAttribute('data-theming', '');
    disc.classList.add('is-on');
    try {
      await disc.animate(
        [{ transform: `${at} scale(0.015)` }, { transform: `${at} scale(1)` }],
        { duration: COVER_MS, easing: CURTAIN, fill: 'forwards' },
      ).finished;
      // behind the disc: the new theme, given time to paint before the disc moves on
      applyAtOnce(to);
      const held = new Promise((done) => setTimeout(done, 160));
      await frames(2);
      await idle(600);
      await frames(2); // and painted
      await held;
      await disc.animate(
        [{ transform: `${at} scale(1)` }, { transform: `${away} scale(1)` }],
        { duration: AWAY_MS, easing: CURTAIN, fill: 'forwards' },
      ).finished;
    } finally {
      disc.classList.remove('is-on');
      disc.getAnimations().forEach((a) => a.cancel());
      dock?.removeAttribute('data-theming');
      busy.current = false;
    }
  };

  return (
    <button type="button" className="theme-switch" data-next={next} aria-label={`Switch to ${next} theme`}
      onClick={(e) => { void toggle(e.currentTarget); }}>
      {/* An orb: with its ring of dots it is the sun; a shadow sliding across makes it the moon. */}
      <svg className="ts-icon" viewBox="-12 -12 24 24" width="18" height="18" aria-hidden="true">
        <mask id={cut}>
          <rect x="-12" y="-12" width="24" height="24" fill="#fff" />
          <circle className="ts-shade" r="5.6" fill="#000" />
        </mask>
        <circle className="ts-core" r="5.4" fill="currentColor" mask={`url(#${cut})`} />
        <g className="ts-rays">
          {Array.from({ length: 8 }, (_, i) => (
            <g key={i} style={{ transform: `rotate(${i * 45}deg)` }}>
              <circle className="ts-ray" cy="-9.4" r="1.35" fill="currentColor" style={{ '--k': i } as CSSProperties} />
            </g>
          ))}
        </g>
      </svg>
      <span className="ts-label">
        <span key={next} className="ts-word">{next === 'light' ? 'Light' : 'Dark'}</span>
      </span>
    </button>
  );
}
