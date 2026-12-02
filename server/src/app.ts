import { typeDefs } from '@forms/shared';
import { createSchema, createYoga } from 'graphql-yoga';
import type { YogaServerInstance } from 'graphql-yoga';
import type { GraphQLContext } from './context';
import { resolvers } from './resolvers';
import { seedDemoData } from './seed';
import { FormService } from './services/formService';
import { ResponseService } from './services/responseService';
import { systemClock, uuid } from './services/runtime';
import type { Clock, IdGenerator } from './services/runtime';
import { FormRepository } from './store/formRepository';
import { ResponseRepository } from './store/responseRepository';

export const GRAPHQL_ENDPOINT = '/graphql';

export interface AppOptions {
  /** Pre-populate the store with a demo form and responses. */
  seed?: boolean;
  logging?: boolean;
  createId?: IdGenerator;
  clock?: Clock;
}

/** Node http server adds no extra context of its own. */
type ServerContext = object;

export type App = YogaServerInstance<ServerContext, GraphQLContext>;

/** Composition root: wires storage -> services -> GraphQL. Each call gets an isolated store. */
export const createApp = ({
  seed = false,
  logging = true,
  createId = uuid,
  clock = systemClock,
}: AppOptions = {}): App => {
  const forms = new FormService(new FormRepository(), createId, clock);
  const responses = new ResponseService(new ResponseRepository(), forms, createId, clock);
  const context: GraphQLContext = { forms, responses };

  if (seed) seedDemoData(context);

  return createYoga<ServerContext, GraphQLContext>({
    schema: createSchema<GraphQLContext>({ typeDefs, resolvers }),
    context: () => context,
    graphqlEndpoint: GRAPHQL_ENDPOINT,
    logging,
  });
};
