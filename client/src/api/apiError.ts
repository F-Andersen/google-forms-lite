import { ErrorCode } from '@forms/shared';
import type { FieldErrors } from '@forms/shared';
import type { SerializedError } from '@reduxjs/toolkit';

export type ApiErrorKind = 'network' | 'http' | 'graphql' | 'parse';

/** Normalized error produced by the GraphQL base query. */
export interface ApiError {
  readonly kind: ApiErrorKind;
  readonly message: string;
  readonly status?: number;
  /** GraphQL `extensions.code`, e.g. BAD_USER_INPUT or NOT_FOUND. */
  readonly code?: string;
  /** Field-level validation errors sent by the server. */
  readonly fieldErrors?: FieldErrors;
}

/** Error type exposed by RTK Query hooks built on our base query. */
export type QueryError = ApiError | SerializedError;

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const isApiError = (error: unknown): error is ApiError =>
  isRecord(error) && typeof error.kind === 'string' && typeof error.message === 'string';

export const isFieldErrors = (value: unknown): value is FieldErrors =>
  isRecord(value) && Object.values(value).every((message) => typeof message === 'string');

const UNREACHABLE_MESSAGE = 'Cannot reach the API server. Is it running?';

/** 502-504 come from a proxy (Vite in dev) that cannot reach the API. */
const isUnreachable = (error: ApiError): boolean =>
  error.kind === 'network' ||
  (error.kind === 'http' &&
    error.status !== undefined &&
    error.status >= 502 &&
    error.status <= 504);

export const getErrorMessage = (
  error: QueryError | undefined,
  fallback = 'Something went wrong',
): string => {
  if (!error) return fallback;
  if (isApiError(error)) return isUnreachable(error) ? UNREACHABLE_MESSAGE : error.message;
  return error.message ?? fallback;
};

export const getFieldErrors = (error: QueryError | undefined): FieldErrors =>
  isApiError(error) && error.fieldErrors ? error.fieldErrors : {};

export const isNotFoundError = (error: QueryError | undefined): boolean =>
  isApiError(error) && error.code === ErrorCode.NotFound;
