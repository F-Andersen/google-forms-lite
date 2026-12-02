import { ErrorCode } from '@forms/shared';
import type { FieldErrors } from '@forms/shared';
import { GraphQLError } from 'graphql';

/** Validation failure; `extensions.fieldErrors` lets the client highlight the exact fields. */
export const badUserInput = (message: string, fieldErrors: FieldErrors): GraphQLError =>
  new GraphQLError(message, { extensions: { code: ErrorCode.BadUserInput, fieldErrors } });

export const notFound = (entity: string, id: string): GraphQLError =>
  new GraphQLError(`${entity} "${id}" not found`, { extensions: { code: ErrorCode.NotFound } });
