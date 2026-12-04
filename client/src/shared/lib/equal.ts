/** Structural equality for plain JSON data such as GraphQL variables built by the same mapper. */
export const isJsonEqual = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a) === JSON.stringify(b);
