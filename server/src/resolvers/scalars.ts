import { GraphQLError, GraphQLScalarType, Kind } from 'graphql';

const parseIsoDateTime = (value: unknown): string => {
  if (typeof value === 'string' && !Number.isNaN(Date.parse(value))) {
    return new Date(value).toISOString();
  }
  throw new GraphQLError('DateTime must be an ISO-8601 string');
};

export const DateTimeScalar = new GraphQLScalarType<string, string>({
  name: 'DateTime',
  description: 'ISO-8601 date-time string',
  serialize: parseIsoDateTime,
  parseValue: parseIsoDateTime,
  parseLiteral: (ast) => {
    if (ast.kind !== Kind.STRING) throw new GraphQLError('DateTime must be a string');
    return parseIsoDateTime(ast.value);
  },
});
