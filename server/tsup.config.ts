import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  target: 'node22',
  platform: 'node',
  clean: true,
  // The shared workspace package ships TypeScript sources, so it is bundled in.
  noExternal: ['@forms/shared'],
});
