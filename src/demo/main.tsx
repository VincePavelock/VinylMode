import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { DemoApp } from './DemoApp';
import '../styles/global.css';
import './demo.css';

/** Entry point for the interactive prototype (VITE_DEMO=true builds only). */
export function mountDemo() {
  document.title = 'VinylMode — Interactive Prototype (demonstration)';
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <DemoApp />
    </StrictMode>,
  );
}
