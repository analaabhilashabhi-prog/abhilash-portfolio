import { useEffect, useRef, useState } from 'react';
import { portfolioLinks } from './portfolioLinks';
import './Footer.css';

const email = 'analaabhilashabhi@gmail.com';
const pages = [
  ...portfolioLinks.filter(([, href]) => href !== '#contact'),
  ['Experience', '#why-experience'],
  ['Tool Stack', '#third-section-content'],
];

export function Footer() {
  const [copyStatus, setCopyStatus] = useState('');
  const reset = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(reset.current), []);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(email);
      setCopyStatus('Email copied');
    } catch {
      setCopyStatus('Select the address to copy it');
    }
    window.clearTimeout(reset.current);
    reset.current = window.setTimeout(() => setCopyStatus(''), 2500);
  }

  return <footer id="contact" aria-labelledby="contact-heading" className="contact-footer">
    <div className="contact-layout">
      <div>
        <h2 id="contact-heading">Let&rsquo;s start<br />from nothing.</h2>
        <address>
          <div className="contact-actions">
            <a href="https://www.linkedin.com/in/anala-abhilash" target="_blank" rel="noreferrer">LinkedIn <span aria-hidden="true">&#8599;</span></a>
            <a href={'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(email)} target="_blank" rel="noreferrer">Gmail <span aria-hidden="true">&#8599;</span></a>
          </div>
          <a href="tel:+917816077731">+91 78160 77731</a>
          <div className="contact-email">
            <a href={'mailto:' + email}>{email}</a>
            <button type="button" onClick={copyEmail} aria-label="Copy email address" title="Copy email address">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg>
            </button>
          </div>
          <span className="copy-feedback" role="status">{copyStatus}</span>
        </address>
      </div>
      <nav aria-label="Footer navigation" className="contact-pages">
        {pages.map(([name, href]) => <a key={href} href={href}>{name}</a>)}
      </nav>
    </div>
    <svg className="contact-wordmark" viewBox="0 0 1000 137" role="img" aria-label="Abhilash Anala">
      <text x="0" y="122" textLength="1000" lengthAdjust="spacingAndGlyphs" fill="currentColor">ABHILASH ANALA</text>
    </svg>
    <p className="contact-credit">&copy; {new Date().getFullYear()} Abhilash Anala</p>
  </footer>;
}

export default Footer;
