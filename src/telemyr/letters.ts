/*
 * Letters: text that arrives letter by letter and leaves the same way.
 *
 * splitChars() breaks every text node of an element into word boxes (.pw) holding letter
 * boxes (.pc). The kerning the browser applied to the unsplit text is measured first and put
 * back as small margins, so the split heading sets exactly like the original. Every letter
 * gets an entrance delay (--e) and an exit delay (--d); the motion itself is CSS (telemyr.css).
 *
 * setLetters() moves a split element between 'in' (arriving / here), 'out' (leaving) and
 * 'wait' (gone, ready to arrive again). --dir is 1 when the page scrolls down to it and -1
 * when it steps back, so letters rise from below on the way down and drop in from above on
 * the way back up.
 */

export type SplitOptions = { step?: number; spread?: number; exitStep?: number; exitSpread?: number };

type Glyph = { ch: string; left: number; top: number };

export function splitChars(
  root: HTMLElement,
  { step = 22, spread = 520, exitStep = 2, exitSpread = 160 }: SplitOptions = {},
): HTMLElement[] {
  if (root.dataset.tmSplit) return Array.from(root.querySelectorAll<HTMLElement>('.pc'));

  // The heading keeps one readable name; the letter boxes are hidden from assistive tech.
  const label = root.textContent?.replace(/\s+/g, ' ').trim();
  if (label && !root.hasAttribute('aria-label')) root.setAttribute('aria-label', label);

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if ((node as Text).data.trim()) nodes.push(node as Text);
  }

  const range = document.createRange();
  const chars: HTMLElement[] = [];
  for (const node of nodes) {
    const glyphs: Glyph[] = [];
    let at = 0;
    for (const ch of node.data) {
      range.setStart(node, at);
      range.setEnd(node, at + ch.length);
      const r = range.getBoundingClientRect();
      glyphs.push({ ch, left: r.left, top: r.top });
      at += ch.length;
    }

    const frag = document.createDocumentFragment();
    const mine: { el: HTMLElement; left: number; top: number }[] = [];
    let word: HTMLElement | null = null;
    for (const g of glyphs) {
      // A break between words. A non-breaking space stays inside its word.
      if (/\s/.test(g.ch) && g.ch !== ' ') {
        word = null;
        frag.append(' ');
        continue;
      }
      if (!word) {
        word = document.createElement('span');
        word.className = 'pw';
        word.setAttribute('aria-hidden', 'true');
        frag.append(word);
      }
      const el = document.createElement('span');
      el.className = 'pc';
      el.textContent = g.ch;
      word.append(el);
      mine.push({ el, left: g.left, top: g.top });
    }
    node.replaceWith(frag);

    // Put the kerning back: the gap each pair had before the split, minus the gap it has now.
    const size = parseFloat(getComputedStyle(mine[0]?.el ?? root).fontSize) || 16;
    const boxes = mine.map((m) => m.el.getBoundingClientRect());
    mine.forEach((m, i) => {
      if (!i) return;
      const a = mine[i - 1];
      if (Math.abs(a.top - m.top) > 1 || Math.abs(boxes[i - 1].top - boxes[i].top) > 1) return;
      const fix = (m.left - a.left) - (boxes[i].left - boxes[i - 1].left);
      if (Math.abs(fix) > 0.01) m.el.style.marginLeft = `${(fix / size).toFixed(4)}em`;
    });
    chars.push(...mine.map((m) => m.el));
  }

  const enter = chars.length > 1 ? Math.min(step, spread / (chars.length - 1)) : 0;
  const leave = chars.length > 1 ? Math.min(exitStep, exitSpread / (chars.length - 1)) : 0;
  chars.forEach((el, i) => {
    el.style.setProperty('--e', `${Math.round(i * enter)}ms`);
    el.style.setProperty('--d', `${Math.round(i * leave)}ms`);
  });
  root.dataset.tmSplit = '1';
  root.dataset.tmOut = String(Math.round((chars.length ? (chars.length - 1) * leave : 0) + 350));
  root.classList.add('tm-chars');
  return chars;
}

const timers = new WeakMap<HTMLElement, number>();

export function setLetters(el: HTMLElement, state: 'in' | 'out' | 'wait', dir = 1) {
  window.clearTimeout(timers.get(el));
  el.style.setProperty('--dir', String(dir));
  if (state === 'in') {
    if (el.classList.contains('is-in')) return;
    el.classList.remove('is-out');
    void el.offsetWidth; // start from the waiting pose
    el.classList.add('is-in');
  } else if (state === 'out') {
    if (!el.classList.contains('is-in')) return;
    el.classList.remove('is-in');
    el.classList.add('is-out');
    timers.set(el, window.setTimeout(() => el.classList.remove('is-out'), Number(el.dataset.tmOut) || 400));
  } else {
    el.classList.remove('is-in', 'is-out');
  }
}

/* Words for the manifesto: each word in its own box (.nw), the states set by the reader. */
export function splitWords(root: HTMLElement): HTMLElement[] {
  if (root.dataset.tmWords) return Array.from(root.querySelectorAll<HTMLElement>('.nw'));
  const label = root.textContent?.replace(/\s+/g, ' ').trim();
  if (label && !root.hasAttribute('aria-label')) root.setAttribute('aria-label', label);
  const words: HTMLElement[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node as Text);
  for (const node of nodes) {
    const frag = document.createDocumentFragment();
    for (const part of node.data.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        frag.append(' ');
        continue;
      }
      const w = document.createElement('span');
      w.className = 'nw is-hidden';
      w.setAttribute('aria-hidden', 'true');
      w.textContent = part;
      frag.append(w);
      words.push(w);
    }
    node.replaceWith(frag);
  }
  root.dataset.tmWords = '1';
  return words;
}
