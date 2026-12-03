import { render } from '@testing-library/react';
import type { RenderResult } from '@testing-library/react';
import { Provider } from 'react-redux';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { routeConfig } from '../app/router';
import { makeStore } from '../app/store';
import type { AppStore } from '../app/store';

export interface GraphqlCall {
  operationName: string;
  variables: unknown;
}

type GraphqlHandler = (call: GraphqlCall) => { data?: unknown; errors?: unknown[] };

const readOperationName = (query: string): string =>
  /(?:query|mutation)\s+(\w+)/.exec(query)?.[1] ?? '';

const isRequestBody = (value: unknown): value is { query: string; variables?: unknown } =>
  typeof value === 'object' &&
  value !== null &&
  'query' in value &&
  typeof value.query === 'string';

/**
 * Stubs `fetch` with a GraphQL handler keyed by operation name.
 * Returns the list of calls so tests can assert on sent variables.
 */
export const mockGraphql = (handler: GraphqlHandler): GraphqlCall[] => {
  const calls: GraphqlCall[] = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
    const body: unknown = JSON.parse(String(init?.body ?? '{}'));
    if (!isRequestBody(body)) throw new Error('Unexpected request body');
    const call = { operationName: readOperationName(body.query), variables: body.variables };
    calls.push(call);
    return new Response(JSON.stringify(handler(call)), {
      headers: { 'content-type': 'application/json' },
    });
  });
  return calls;
};

/** Renders the real route tree with a fresh store at the given URL. */
export const renderApp = (url: string): RenderResult & { store: AppStore } => {
  const store = makeStore();
  const router = createMemoryRouter(routeConfig, { initialEntries: [url] });
  const result = render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>,
  );
  return { ...result, store };
};
