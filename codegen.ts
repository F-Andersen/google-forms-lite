import type { CodegenConfig } from '@graphql-codegen/cli';

/**
 * One schema -> three typed outputs:
 *  1. shared/   base schema types (enums, object & input types) used by both sides;
 *  2. server/   resolver signatures that import the shared base types;
 *  3. client/   operation types + RTK Query endpoints/hooks that import the shared base types.
 */
const sharedScalars = {
  ID: 'string',
  DateTime: 'string',
};

const config: CodegenConfig = {
  schema: 'shared/src/schema.ts',
  ignoreNoDocuments: true,
  generates: {
    'shared/src/generated/graphql.ts': {
      plugins: ['typescript'],
      config: {
        enumsAsConst: true,
        useTypeImports: true,
        strictScalars: true,
        scalars: sharedScalars,
      },
    },
  },
  hooks: {
    afterAllFileWrite: ['prettier --write'],
  },
};

export default config;
