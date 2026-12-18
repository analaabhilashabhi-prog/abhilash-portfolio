import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

export function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme>(() => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

  useEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)');
    function sync() {
      let next: Theme = system.matches ? 'dark' : 'light';
      try {
        const saved = localStorage.getItem('portfolio-theme');
        if (saved === 'dark' || saved === 'light') next = saved;
      } catch { /* Storage can be disabled. */ }
      setTheme(next);
    }
    system.addEventListener('change', sync);
    window.addEventListener('storage', sync);
    return () => {
      system.removeEventListener('change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  const next = theme === 'dark' ? 'light' : 'dark';
  return <button type="button" className="theme-switch" aria-label={`Switch to ${next} theme`}
    onClick={() => {
      setTheme(next);
      try { localStorage.setItem('portfolio-theme', next); } catch { /* Keep the session selection. */ }
    }}>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      {next === 'light'
        ? <><circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></>
        : <path d="M20 15.5A9 9 0 0 1 8.5 4 9 9 0 1 0 20 15.5Z"/>}
    </svg>{next === 'light' ? 'Light' : 'Dark'}
  </button>;
}
