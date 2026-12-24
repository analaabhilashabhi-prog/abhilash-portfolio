import { PortfolioDock } from './components/PortfolioDock';
import React from 'react';
import './theme.css';
import { AIStudio } from './components/AIStudio';
import { PortfolioSection } from './components/PortfolioSection';
import { Footer } from './components/Footer';
import './telemyr/telemyr.css';
import { TelemyrNav } from './telemyr/TelemyrNav';
import { Horizon } from './telemyr/Horizon';
import { useTelemyrMotion } from './telemyr/useTelemyrMotion';
import { useSmoothScroll } from './telemyr/smooth';
import { PageTransition } from './telemyr/PageTransition';
import { PremiumLayer } from './premium/Premium';
import { PanelsPassage } from './premium/Passage';

export const App: React.FC = () => {
  useSmoothScroll();
  useTelemyrMotion();
  return (
    <main id="home"
      className="relative min-h-screen w-full bg-[#000000] text-black overflow-x-clip"
    >
      {/* Previous landing hero:
          <BackgroundVideo hidden={false} />
          <Navbar hidden={false} />
          <Hero />
      */}
      {/* The top bar holds the theme switch as its pill. */}
      <TelemyrNav />
      <AIStudio />
      {/* The introduction, read word by word inside the night of the horizon. */}
      <Horizon />
      <PortfolioSection />

      {/* Panels of ink rise and carry on up onto "Let's talk" (premium/Passage.tsx). */}
      <PanelsPassage />
      {/* Footer: End-to-end screen emerald pixel horizon aura */}
      <Footer />
      <div className="portfolio-dock-spacer" aria-hidden="true" />
      <PortfolioDock />
      {/* Following a link far down the page passes behind a curtain of night. */}
      <PageTransition />
      {/* Reading progress, cursor and the first-visit curtain (premium/Premium.tsx). */}
      <PremiumLayer />
    </main>
  );
};

export default App;
