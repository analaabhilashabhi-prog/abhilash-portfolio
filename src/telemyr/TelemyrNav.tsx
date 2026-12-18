import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ThemeSwitch } from '../components/ThemeSwitch';
import { portfolioLinks } from '../components/portfolioLinks';

/*
 * The bar across the top: Menu on the left, the name in the middle, the theme pill on the
 * right. At the top of the page the hero's title is the name: as the page scrolls it shrinks
 * up into the bar, and the bar's own copy takes over. Menu drops a frosted curtain holding
 * the portfolio's sections.
 */


export function TelemyrNav() {
  const [open, setOpen] = useState(false);
  const [glass, setGlass] = useState(false);
  const nav = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const half = Math.ceil(portfolioLinks.length / 2);

  // The curtain keeps the bar in plain ink from the moment it opens until it has lifted off.
  const setMenu = (next: boolean) => {
    if (next) setGlass(true);
    setOpen(next);
  };
  useEffect(() => {
    if (open) return;
    const t = window.setTimeout(() => setGlass(false), 620);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open]);

  const rowDelay = (i: number) => ({ '--d': `${0.25 + i * 0.04}s` }) as CSSProperties;

  return (
    <div ref={nav} className={`tm-nav${open ? ' is-open' : ''}${glass ? ' is-glass' : ''}`}>
      <div className="tm-nav__bar">
        <button ref={toggle} type="button" className="tm-nav__toggle" aria-expanded={open} aria-controls="tm-menu"
          onClick={() => setMenu(!open)}>
          <span className="tm-nav__burger" aria-hidden="true"><span /><span /></span>
          <span className="tm-nav__label">
            <span className="tm-nav__word tm-nav__word--menu" aria-hidden={open}>Menu</span>
            <span className="tm-nav__word tm-nav__word--close" aria-hidden={!open}>Close</span>
          </span>
        </button>
        <ThemeSwitch />
      </div>
      <div id="tm-menu" className="tm-nav__menu" inert={!open} aria-label="Menu">
        <div className="tm-nav__inner">
          <nav className="tm-nav__cols" aria-label="Sections">
            {[portfolioLinks.slice(0, half), portfolioLinks.slice(half)].map((group, g) => (
              <ul key={g}>
                {group.map(([label, href], i) => (
                  <li key={href} style={rowDelay(g * half + i)}>
                    <a href={href} onClick={() => setOpen(false)}>{label}</a>
                  </li>
                ))}
              </ul>
            ))}
          </nav>
          <a href="#projects-intro-section" className="tm-nav__card" style={rowDelay(portfolioLinks.length)}
            onClick={() => setOpen(false)}>
            <span className="tm-nav__card-arrow" aria-hidden="true" />
            <span className="tm-nav__card-title">Case studies</span>
          </a>
        </div>
      </div>
    </div>
  );
}
