import type { QuerySqlToken, SqlToken } from "slonik";
import type { ZodType } from "zod";

/**
 * Tells whether an expression can be NULL. Only a column that the schema of the query does not allow
 * to be NULL cannot be. Nothing is known about other expressions, i.e. they are assumed to be nullable.
 */
export const isNullableExpression = (
  expression: SqlToken,
  parser: QuerySqlToken["parser"],
  tableAlias: string,
  columnNameTransformer: (column: string) => string,
): boolean => {
  if (!("names" in expression) || !("shape" in parser)) {
    return true;
  }

  const { names } = expression;

  const column = Object.entries(parser.shape as Record<string, ZodType>).find(
    ([property]) => columnNameTransformer(property) === names[1],
  );

  if (names.length !== 2 || names[0] !== tableAlias || !column) {
    return true;
  }

  const [, schema] = column;

  try {
    // Interceptors can replace NULL with undefined, i.e. a column that is optional can be NULL.
    return schema.safeParse(null).success || schema.safeParse(undefined).success;
  } catch {
    // E.g. the schema can only be parsed asynchronously.
    return true;
  }
};
