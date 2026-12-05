/// <reference types="vitest/config" />
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Non-production builds (local dev, preview channels) must never be indexed. */
function noindexOutsideProduction(appEnv: string): Plugin {
  return {
    name: 'vinylmode-noindex',
    transformIndexHtml: (html) =>
      appEnv === 'production'
        ? html
        : html.replace('<head>', '<head>\n    <meta name="robots" content="noindex, nofollow" />'),
  };
}

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env };
  return {
  plugins: [react(), noindexOutsideProduction(env.VITE_APP_ENV ?? 'development')],
  build: { sourcemap: false },
  server: { port: 5173, host: true },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
  };
});
