import type { BaseQueryFn } from '@reduxjs/toolkit/query';
import type { ApiError } from './apiError';
import { isFieldErrors } from './apiError';

/** Shape produced by the generated endpoints: `{ document, variables }`. */
export interface GraphqlRequest {
  readonly document: string;
  readonly variables?: unknown;
}

interface GraphqlErrorPayload {
  readonly message: string;
  readonly extensions?: Record<string, unknown>;
}

interface GraphqlResponsePayload {
  readonly data?: unknown;
  readonly errors?: readonly GraphqlErrorPayload[];
}

const isGraphqlResponse = (value: unknown): value is GraphqlResponsePayload =>
  typeof value === 'object' && value !== null && ('data' in value || 'errors' in value);

const toApiError = ([first, ...rest]: readonly GraphqlErrorPayload[]): ApiError => {
  const code = first?.extensions?.code;
  const fieldErrors = first?.extensions?.fieldErrors;
  return {
    kind: 'graphql',
    message: [first, ...rest].map((error) => error?.message).join('; ') || 'Request failed',
    ...(typeof code === 'string' && { code }),
    ...(isFieldErrors(fieldErrors) && { fieldErrors }),
  };
};

const readJson = async (response: Response): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
};

/**
 * Minimal fetch-based GraphQL base query for RTK Query.
 * Every failure (network, HTTP, GraphQL `errors`) becomes a typed {@link ApiError},
 * so components never deal with raw transport errors.
 */
export const graphqlBaseQuery =
  ({ url }: { url: string }): BaseQueryFn<GraphqlRequest, unknown, ApiError> =>
  async ({ document, variables }, { signal }) => {
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ query: String(document), variables }),
        signal,
      });
    } catch (error) {
      return {
        error: {
          kind: 'network',
          message: error instanceof Error ? error.message : 'Network request failed',
        },
      };
    }

    const payload = await readJson(response);
    if (!isGraphqlResponse(payload)) {
      return {
        error: response.ok
          ? { kind: 'parse', message: 'Unexpected server response' }
          : { kind: 'http', status: response.status, message: `Server error (${response.status})` },
      };
    }
    if (payload.errors?.length) {
      return { error: toApiError(payload.errors) };
    }
    return { data: payload.data };
  };
