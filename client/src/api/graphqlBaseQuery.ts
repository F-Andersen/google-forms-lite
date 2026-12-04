import type { BaseQueryFn } from '@reduxjs/toolkit/query';
import type { ApiError } from './apiError';
import { isFieldErrors, isRecord } from './apiError';

/** Shape produced by the generated endpoints: `{ document, variables }`. */
export interface GraphqlRequest {
  readonly document: string;
  readonly variables?: unknown;
}

/** Per-endpoint options (`extraOptions` in the endpoint definition). */
export interface GraphqlExtraOptions {
  /**
   * Checks the operation's own result. The envelope check cannot tell whether `data` holds the
   * field the operation asked for, and a mutation must not report success without it.
   */
  readonly isResult?: (data: Record<string, unknown>) => boolean;
}

interface GraphqlErrorPayload {
  readonly message: string;
  readonly extensions?: Record<string, unknown>;
}

interface GraphqlResponsePayload {
  readonly data?: Record<string, unknown> | null;
  readonly errors?: readonly GraphqlErrorPayload[];
}

const isGraphqlError = (value: unknown): value is GraphqlErrorPayload =>
  isRecord(value) &&
  typeof value.message === 'string' &&
  (value.extensions === undefined || isRecord(value.extensions));

/** Checks the whole envelope, so the narrowed type never claims more than the payload holds. */
const isGraphqlResponse = (value: unknown): value is GraphqlResponsePayload =>
  isRecord(value) &&
  (value.data === undefined || value.data === null || isRecord(value.data)) &&
  (value.errors === undefined ||
    (Array.isArray(value.errors) && value.errors.every(isGraphqlError)));

const toApiError = (errors: readonly GraphqlErrorPayload[]): ApiError => {
  const code = errors[0]?.extensions?.code;
  const fieldErrors = errors[0]?.extensions?.fieldErrors;
  return {
    kind: 'graphql',
    message: errors.map((error) => error.message).join('; ') || 'Request failed',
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
  ({ url }: { url: string }): BaseQueryFn<GraphqlRequest, unknown, ApiError, GraphqlExtraOptions> =>
  async ({ document, variables }, { signal }, extraOptions) => {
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
    const graphql = isGraphqlResponse(payload) ? payload : null;
    if (graphql?.errors?.length) {
      return { error: toApiError(graphql.errors) };
    }
    // Without GraphQL errors, only a successful status with `data` counts as a result:
    // otherwise a mutation would report success although nothing was saved.
    if (!response.ok) {
      return {
        error: {
          kind: 'http',
          status: response.status,
          message: `Server error (${response.status})`,
        },
      };
    }
    const data = graphql?.data;
    if (!data || extraOptions?.isResult?.(data) === false) {
      return { error: { kind: 'parse', message: 'Unexpected server response' } };
    }
    return { data };
  };
