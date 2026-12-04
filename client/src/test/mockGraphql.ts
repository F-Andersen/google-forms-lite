import { vi } from 'vitest';

export interface GraphqlCall {
  operationName: string;
  variables: unknown;
}

export interface GraphqlBody {
  data?: unknown;
  errors?: unknown[];
}

type GraphqlHandler = (call: GraphqlCall) => GraphqlBody | Promise<GraphqlBody>;

const readOperationName = (query: string): string =>
  /(?:query|mutation)\s+(\w+)/.exec(query)?.[1] ?? '';

const isRequestBody = (value: unknown): value is { query: string; variables?: unknown } =>
  typeof value === 'object' &&
  value !== null &&
  'query' in value &&
  typeof value.query === 'string';

/**
 * Stubs `fetch` with a GraphQL handler keyed by operation name.
 * The handler may return a promise to keep a request in flight.
 * Returns the list of calls so tests can assert on sent variables.
 */
export const mockGraphql = (handler: GraphqlHandler): GraphqlCall[] => {
  const calls: GraphqlCall[] = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
    const body: unknown = JSON.parse(String(init?.body ?? '{}'));
    if (!isRequestBody(body)) throw new Error('Unexpected request body');
    const call = { operationName: readOperationName(body.query), variables: body.variables };
    calls.push(call);
    return new Response(JSON.stringify(await handler(call)), {
      headers: { 'content-type': 'application/json' },
    });
  });
  return calls;
};

export const operationNames = (calls: readonly GraphqlCall[]): string[] =>
  calls.map((call) => call.operationName);

/** A promise that the test settles by hand, e.g. to hold a mutation in flight. */
export const deferred = <T>() => {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
};

/** Lets pending fetch / RTK Query promise chains settle. */
export const flushRequests = (): Promise<void> => new Promise((done) => setTimeout(done, 0));
