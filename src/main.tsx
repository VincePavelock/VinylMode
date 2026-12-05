import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { createAppRouter } from './app/router';
import { AuthProvider } from './lib/auth';
import './styles/global.css';

// Interactive prototype (fictional demonstration data). The condition is written
// inline so production builds constant-fold it and drop the demo entirely;
// scripts/check-bundle.mjs verifies this.
if (import.meta.env.VITE_DEMO === 'true') {
  void import('./demo/main').then((m) => m.mountDemo());
} else if (import.meta.env.VITE_SHOWCASE === 'true') {
  // VinylMode 3.0 private demonstration: real artist files loaded locally at run time.
  void import('./showcase/main').then((m) => m.mountShowcase());
} else {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AuthProvider>
        <RouterProvider router={createAppRouter()} />
      </AuthProvider>
    </StrictMode>,
  );
}
