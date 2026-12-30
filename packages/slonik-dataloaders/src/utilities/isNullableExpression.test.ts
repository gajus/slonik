import { isNullableExpression } from "./isNullableExpression.js";
import { snakeCase } from "./snakeCase.js";
import { sql } from "slonik";
import type { SqlToken } from "slonik";
import { describe, expect, it } from "vitest";
import { z } from "zod";

const parser = z.object({
  asynchronous: z
    .string()
    .nullable()
    .refine(async () => true),
  firstName: z.string(),
  nullable: z.string().nullable(),
  optional: z.string().optional(),
  throwing: z.preprocess((value) => (value as string).trim(), z.string()),
});

const isNullable = (expression: SqlToken) =>
  isNullableExpression(expression, parser, "t1", snakeCase);

describe("isNullableExpression", () => {
  it("is false for a column that the schema does not allow to be NULL", () => {
    expect(isNullable(sql.identifier(["t1", "first_name"]))).toEqual(false);
  });

  it.each(["nullable", "optional", "asynchronous", "throwing"])(
    "is true for a column that can be NULL (%s)",
    (column) => {
      expect(isNullable(sql.identifier(["t1", column]))).toEqual(true);
    },
  );

  it("is true for an expression that is not described by the schema", () => {
    expect(isNullable(sql.fragment`nullif(${sql.identifier(["t1", "first_name"])}, '')`)).toEqual(
      true,
    );
    expect(isNullable(sql.identifier(["t1", "unknown"]))).toEqual(true);
    expect(isNullable(sql.identifier(["t2", "first_name"]))).toEqual(true);
    expect(isNullable(sql.identifier(["first_name"]))).toEqual(true);
    expect(isNullable(sql.identifier(["t1", "first_name", "field"]))).toEqual(true);
  });

  it("is true if the schema does not describe columns", () => {
    expect(
      isNullableExpression(sql.identifier(["t1", "first_name"]), z.unknown(), "t1", snakeCase),
    ).toEqual(true);
  });
});
