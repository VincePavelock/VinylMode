import { useRef } from 'react';
import { Outlet } from 'react-router-dom';
import { FanHeader, FanTabBar } from '../components/FanNav';
import { PageTransition } from '../components/PageTransition';
import { useSectionSwipe } from '../components/useSectionSwipe';
import { fanSectionIndex } from './navigation';
import './FanLayout.css';

export function FanLayout() {
  const main = useRef<HTMLElement>(null);
  useSectionSwipe(main);
  return (
    <div className="vm-fan">
      <a href="#main" className="vm-skip">Skip to content</a>
      <FanHeader />
      <main id="main" ref={main} className="vm-fan__main">
        <PageTransition sectionOf={fanSectionIndex}>
          <Outlet />
        </PageTransition>
      </main>
      <div className="vm-tabbar-edge" aria-hidden="true" />
      <FanTabBar />
    </div>
  );
}
