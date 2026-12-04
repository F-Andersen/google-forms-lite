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

/** Generated resolver signatures reference the shared base types through this namespace. */
const sharedTypesImport = "import type * as Types from '@forms/shared';";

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
    'server/src/generated/resolvers.ts': {
      plugins: [{ add: { content: sharedTypesImport } }, 'typescript-resolvers'],
      config: {
        namespacedImportName: 'Types',
        useTypeImports: true,
        enumsAsConst: true,
        strictScalars: true,
        scalars: sharedScalars,
        useIndexSignature: false,
        contextType: '../context#GraphQLContext',
        // Resolvers receive storage records, not GraphQL shapes; computed fields are resolved separately.
        mappers: {
          Option: '../models#OptionRecord',
          Question: '../models#QuestionRecord',
          Form: '../models#FormRecord',
          Response: '../models#ResponseRecord',
          Answer: '../models#AnswerParent',
        },
      },
    },
    'client/src/api/generated.ts': {
      documents: 'client/src/api/graphql/**/*.graphql',
      plugins: ['typescript-operations', 'typescript-rtk-query'],
      config: {
        // Input types and enums come from the shared package instead of being redeclared here.
        // The leading "~" keeps the package specifier as is instead of resolving it as a path.
        importSchemaTypesFrom: '~@forms/shared',
        namespacedImportName: 'Types',
        useTypeImports: true,
        enumsAsConst: true,
        strictScalars: true,
        scalars: sharedScalars,
        skipTypename: true,
        documentMode: 'string',
        importBaseApiFrom: './baseApi',
        importBaseApiAlternateName: 'baseApi',
        exportHooks: true,
      },
    },
  },
  hooks: {
    // Apply the generated files' lint rule before formatting the output.
    afterAllFileWrite: ['eslint --fix', 'prettier --write'],
  },
};

export default config;
