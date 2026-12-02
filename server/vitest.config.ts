import { createRequire } from 'node:module';
import { defineConfig } from 'vitest/config';

const require = createRequire(import.meta.url);

export default defineConfig({
  // graphql@16 ships both CJS (main) and ESM (module) builds without an "exports" map.
  // Node hands graphql-yoga the CJS build, so our code must get the same one — otherwise
  // GraphQLError instances fail `instanceof` checks and get masked as INTERNAL_SERVER_ERROR.
  resolve: {
    alias: [{ find: /^graphql$/, replacement: require.resolve('graphql') }],
  },
  test: {
    environment: 'node',
  },
});
