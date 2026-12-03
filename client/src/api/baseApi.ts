import { createApi } from '@reduxjs/toolkit/query/react';
import { graphqlBaseQuery } from './graphqlBaseQuery';

export const GRAPHQL_URL = import.meta.env.VITE_GRAPHQL_URL ?? '/graphql';

/**
 * Empty API slice. Endpoints are injected by the generated `generated.ts`
 * (GraphQL Code Generator + typescript-rtk-query) and enhanced with cache tags in `formsApi.ts`.
 */
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: graphqlBaseQuery({ url: GRAPHQL_URL }),
  tagTypes: ['Form', 'Response'],
  endpoints: () => ({}),
});
