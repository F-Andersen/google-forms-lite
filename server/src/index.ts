import { createServer } from 'node:http';
import { GRAPHQL_ENDPOINT, createApp } from './app';

// API_PORT rather than PORT: dev tools often export PORT for the front-end dev server.
const port = Number(process.env.API_PORT ?? 4000);
const seed = process.env.SEED !== 'false';

const yoga = createApp({ seed });
const server = createServer(yoga);

server.listen(port, () => {
  console.info(`GraphQL server ready at http://localhost:${port}${GRAPHQL_ENDPOINT}`);
});

const shutdown = (): void => {
  server.close(() => process.exit(0));
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
