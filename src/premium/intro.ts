/** True until the first-visit curtain has lifted (or at once, when there is none). */
export const introPending = () => document.documentElement.classList.contains('pm-intro-on');
