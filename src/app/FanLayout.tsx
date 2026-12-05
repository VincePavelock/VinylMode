import { Outlet } from 'react-router-dom';
import { FanBottomNav, FanHeader } from '../components/FanNav';
import { PageTransition } from '../components/PageTransition';
import './FanLayout.css';

export function FanLayout() {
  return (
    <div className="vm-fan">
      <a href="#main" className="vm-skip">Skip to content</a>
      <FanHeader />
      <main id="main" className="vm-fan__main">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>
      <FanBottomNav />
    </div>
  );
}
