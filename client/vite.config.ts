import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const apiTarget =
  process.env.API_PROXY_TARGET ?? `http://localhost:${process.env.API_PORT ?? 4000}`;

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Same-origin requests in development: no CORS setup, the client just calls /graphql.
    proxy: { '/graphql': apiTarget },
  },
  preview: {
    proxy: { '/graphql': apiTarget },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
});
