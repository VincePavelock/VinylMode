import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ShowcaseApp } from './ShowcaseApp';
import '@fontsource-variable/inter';
import './showcase.css';

/** Entry point for the VinylMode 3.0 private demonstration (VITE_SHOWCASE=true only). */
export function mountShowcase() {
  document.title = 'VinylMode · Private demonstration';
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ShowcaseApp />
    </StrictMode>,
  );
}
