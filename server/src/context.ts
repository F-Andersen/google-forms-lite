import type { FormService } from './services/formService';
import type { ResponseService } from './services/responseService';

/** Per-request GraphQL context: resolvers talk to services only, never to storage directly. */
export interface GraphQLContext {
  readonly forms: FormService;
  readonly responses: ResponseService;
}
