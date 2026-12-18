import { useEffect, useRef, type CSSProperties, type PointerEvent } from 'react';
import { asset } from '../asset';

const organizations = [
  ['technical-hub', 'Technical Hub'],
  ['torii-minds', 'Torii Minds'],
  ['aditya-university', 'Aditya University'],
  ['ngi', 'Nagarjuna Group of Institutions'],
  ['geeta-university', 'Geeta University'],
  ['srkr-engineering-college', 'SRKR Engineering College'],
];

/*
 * Where I come from, as a wall: the organisations in a grid of hairlines. When the wall comes
 * into view its lines draw in and the logos rise into focus one after another. Under the
 * pointer a field of dots spreads from the cursor and follows it, corner ticks close in, the
 * logo comes forward while the others step back, and the organisation's name rolls up.
 */
export function BackgroundInstitutions() {
  const wall = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = wall.current;
    if (!list) return;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      list.classList.add('is-in');
      io.disconnect();
    }, { threshold: 0.2 });
    io.observe(list);
    return () => io.disconnect();
  }, []);

  const follow = (e: PointerEvent<HTMLLIElement>) => {
    const cell = e.currentTarget;
    const r = cell.getBoundingClientRect();
    cell.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(0)}px`);
    cell.style.setProperty('--my', `${(e.clientY - r.top).toFixed(0)}px`);
  };

  return (
    <section id="where-i-come-from" aria-labelledby="institutions-title"
      className="tm-wall mx-auto w-full max-w-[1720px] px-6 py-20 sm:px-10 md:px-12 md:py-28 lg:px-16 xl:px-20">
      <h2 id="institutions-title" className="tm-wall__title">Where I come from</h2>
      <ul ref={wall} className="tm-wall__grid">
        {organizations.map(([file, name], i) => (
          <li key={file} className="tm-wall__cell" style={{ '--i': i } as CSSProperties}
            onPointerEnter={follow} onPointerMove={follow}>
            <span className="tm-wall__dots" aria-hidden="true" />
            <span className="tm-wall__ticks" aria-hidden="true" />
            <span className="tm-wall__index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            <span className="tm-wall__logo">
              <img src={asset(`/institutions/${file}.webp`)} alt={name} loading="lazy" decoding="async"
                className="brightness-0 invert" />
            </span>
            <span className="tm-wall__name" aria-hidden="true"><span>{name}</span></span>
          </li>
        ))}
      </ul>
    </section>
  );
}
