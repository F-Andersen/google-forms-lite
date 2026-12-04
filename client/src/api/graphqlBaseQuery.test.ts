import type { BaseQueryApi } from '@reduxjs/toolkit/query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { graphqlBaseQuery } from './graphqlBaseQuery';

const api: BaseQueryApi = {
  signal: new AbortController().signal,
  abort: () => undefined,
  dispatch: () => undefined,
  getState: () => ({}),
  extra: undefined,
  endpoint: 'test',
  type: 'query',
};

const query = graphqlBaseQuery({ url: '/graphql' });
const request = { document: 'query Test { forms { id } }' };

const mockFetch = (response: Response | Error) =>
  vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(() =>
      response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
    );

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('graphqlBaseQuery', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('posts the document and returns data', async () => {
    const fetchSpy = mockFetch(json({ data: { forms: [] } }));

    await expect(query(request, api, {})).resolves.toEqual({ data: { forms: [] } });
    expect(fetchSpy).toHaveBeenCalledWith(
      '/graphql',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ query: request.document }),
      }),
    );
  });

  it('maps GraphQL errors with code and field errors', async () => {
    mockFetch(
      json({
        data: null,
        errors: [
          {
            message: 'Form is invalid',
            extensions: { code: 'BAD_USER_INPUT', fieldErrors: { title: 'Required' } },
          },
        ],
      }),
    );

    await expect(query(request, api, {})).resolves.toEqual({
      error: {
        kind: 'graphql',
        message: 'Form is invalid',
        code: 'BAD_USER_INPUT',
        fieldErrors: { title: 'Required' },
      },
    });
  });

  it('maps network failures', async () => {
    mockFetch(new TypeError('Failed to fetch'));
    await expect(query(request, api, {})).resolves.toEqual({
      error: { kind: 'network', message: 'Failed to fetch' },
    });
  });

  it('maps non-GraphQL HTTP errors', async () => {
    mockFetch(new Response('Bad gateway', { status: 502 }));
    await expect(query(request, api, {})).resolves.toEqual({
      error: { kind: 'http', status: 502, message: 'Server error (502)' },
    });
  });

  it('never reports success for a failed HTTP status or a response without data', async () => {
    mockFetch(json({ data: null }, 500));
    await expect(query(request, api, {})).resolves.toEqual({
      error: { kind: 'http', status: 500, message: 'Server error (500)' },
    });

    mockFetch(json({ data: null }));
    await expect(query(request, api, {})).resolves.toEqual({
      error: { kind: 'parse', message: 'Unexpected server response' },
    });

    mockFetch(json({ errors: 'Boom' }));
    await expect(query(request, api, {})).resolves.toEqual({
      error: { kind: 'parse', message: 'Unexpected server response' },
    });
  });

  it("fails when data lacks the endpoint's own result", async () => {
    const hasForms = (data: Record<string, unknown>) => Array.isArray(data.forms);

    mockFetch(json({ data: {} }));
    await expect(query(request, api, { isResult: hasForms })).resolves.toEqual({
      error: { kind: 'parse', message: 'Unexpected server response' },
    });

    mockFetch(json({ data: { forms: [] } }));
    await expect(query(request, api, { isResult: hasForms })).resolves.toEqual({
      data: { forms: [] },
    });
  });
});
