/**
 * Functions in this file are never actually run - they are purely
 * a type-level tests to ensure the typings don't regress.
 */

import { createPool, createSqlTag, sql } from "./index.js";
import type { DateSqlToken, IntervalSqlToken, TimestampSqlToken } from "./index.js";
import type {
  CommonQueryMethods,
  DatabasePool,
  DatabasePoolConnection,
  DatabaseTransactionConnection,
  QueryResult,
  TransactionOptions,
} from "./types.js";
import test from "ava";
import { expectTypeOf } from "expect-type";
import { z } from "zod";

test("ok", (t) => {
  t.true(true);
});

const ZodRow = z.object({
  bar: z.boolean(),
  foo: z.string(),
});

export const transactionOptions = async (
  pool: DatabasePool,
  connection: DatabasePoolConnection,
  transaction: DatabaseTransactionConnection,
  options: TransactionOptions,
): Promise<void> => {
  const handler = async (parameter: CommonQueryMethods) => {
    return await parameter.exists(sql.unsafe``);
  };

  expectTypeOf(await pool.transaction(handler)).toEqualTypeOf<boolean>();
  expectTypeOf(await pool.transaction(handler, options)).toEqualTypeOf<boolean>();
  expectTypeOf(await connection.transaction(handler, options)).toEqualTypeOf<boolean>();
  expectTypeOf(await transaction.transaction(handler, { retryLimit: 1 })).toEqualTypeOf<boolean>();

  // @ts-expect-error - Isolation levels are uppercase.
  await pool.transaction(handler, { isolationLevel: "serializable" });

  // @ts-expect-error - A nested transaction uses the modes of its parent transaction.
  await transaction.transaction(handler, { readOnly: true });

  // The options that every connection has can be used without knowing which connection it is.
  const anyConnection = pool as
    | DatabasePool
    | DatabasePoolConnection
    | DatabaseTransactionConnection;

  expectTypeOf(await anyConnection.transaction(handler)).toEqualTypeOf<boolean>();
  expectTypeOf(
    await anyConnection.transaction(handler, { retryLimit: 1 }),
  ).toEqualTypeOf<boolean>();

  // @ts-expect-error - The transaction could be nested.
  await anyConnection.transaction(handler, { readOnly: true });
};

// TypeScript can only generate the declaration of a function that returns a token if the type of the token is exported.
export const sqlTokens = (): void => {
  expectTypeOf(sql.date).returns.toEqualTypeOf<DateSqlToken>();
  expectTypeOf(sql.interval).returns.toEqualTypeOf<IntervalSqlToken>();
  expectTypeOf(sql.timestamp).returns.toEqualTypeOf<TimestampSqlToken>();
};

export const queryMethods = async (): Promise<void> => {
  const client = await createPool("");

  type Row = {
    bar: boolean;
    foo: string;
  };

  const sql = createSqlTag({
    typeAliases: {
      row: ZodRow,
    },
  });

  // parser
  const parser = sql.type(ZodRow)``.parser;
  expectTypeOf(parser).toEqualTypeOf<typeof ZodRow>();

  // any
  const any = await client.any(sql.unsafe``);
  expectTypeOf(any).toEqualTypeOf<readonly unknown[]>();

  const anyZodTypedQuery = await client.any(sql.type(ZodRow)``);
  expectTypeOf(anyZodTypedQuery).toEqualTypeOf<readonly Row[]>();

  const anyZodAliasQuery = await client.any(sql.typeAlias("row")``);
  expectTypeOf(anyZodAliasQuery).toEqualTypeOf<readonly Row[]>();

  // anyFirst
  const anyFirst = await client.anyFirst(sql.unsafe``);
  expectTypeOf(anyFirst).toEqualTypeOf<readonly unknown[]>();

  const anyFirstZodTypedQuery = await client.anyFirst(sql.type(ZodRow)``);
  expectTypeOf(anyFirstZodTypedQuery).toEqualTypeOf<ReadonlyArray<boolean | string>>();

  // many
  const many = await client.many(sql.unsafe``);
  expectTypeOf(many).toEqualTypeOf<readonly unknown[]>();

  const manyZodTypedQuery = await client.many(sql.type(ZodRow)``);
  expectTypeOf(manyZodTypedQuery).toEqualTypeOf<readonly Row[]>();

  // manyFirst
  const manyFirst = await client.manyFirst(sql.unsafe``);
  expectTypeOf(manyFirst).toEqualTypeOf<readonly unknown[]>();

  const manyFirstZodTypedQuery = await client.manyFirst(sql.type(ZodRow)``);
  expectTypeOf(manyFirstZodTypedQuery).toEqualTypeOf<ReadonlyArray<boolean | string>>();

  // maybeOne
  const maybeOne = await client.maybeOne(sql.unsafe``);
  expectTypeOf(maybeOne).toEqualTypeOf<null | unknown>();

  const maybeOneZodTypedQuery = await client.maybeOne(sql.type(ZodRow)``);
  expectTypeOf(maybeOneZodTypedQuery).toEqualTypeOf<null | Row>();

  // maybeOneFirst
  const maybeOneFirst = await client.maybeOneFirst(sql.unsafe``);
  expectTypeOf(maybeOneFirst).toEqualTypeOf<null | unknown>();

  const maybeOneFirstZodTypedQuery = await client.maybeOneFirst(sql.type(ZodRow)``);
  expectTypeOf(maybeOneFirstZodTypedQuery).toEqualTypeOf<boolean | null | string>();

  // one
  const one = await client.one(sql.unsafe``);
  expectTypeOf(one).toEqualTypeOf<unknown>();

  const oneZodTypedQuery = await client.one(sql.type(ZodRow)``);
  expectTypeOf(oneZodTypedQuery).toEqualTypeOf<Row>();

  // oneFirst
  const oneFirst = await client.oneFirst(sql.unsafe``);
  expectTypeOf(oneFirst).toEqualTypeOf<unknown>();

  const oneFirstZodTypedQuery = await client.oneFirst(sql.type(ZodRow)``);
  expectTypeOf(oneFirstZodTypedQuery).toEqualTypeOf<boolean | string>();

  // query
  const query = await client.query(sql.unsafe``);
  expectTypeOf(query).toMatchTypeOf<QueryResult<unknown>>();

  const queryZodTypedQuery = await client.query(sql.type(ZodRow)``);
  expectTypeOf(queryZodTypedQuery).toMatchTypeOf<{ rows: readonly Row[] }>();

  // record
  const KeyValueRow = z.object({
    key: z.number(),
    value: z.string(),
  });

  const record = await client.record(sql.type(KeyValueRow)``);
  expectTypeOf(record).toEqualTypeOf<Readonly<Record<number, string>>>();

  // @ts-expect-error - `record` requires a typed query.
  await client.record(sql.unsafe``);

  // @ts-expect-error - `record` requires a query with `key` and `value` columns.
  await client.record(sql.type(ZodRow)``);

  const FooBarRow = z.object({
    x: z.string(),
    y: z.number(),
  });

  expectTypeOf(await client.one(sql.type(FooBarRow)`select 'x' x, 123 y`)).toEqualTypeOf<{
    x: string;
    y: number;
  }>();
  expectTypeOf(await client.any(sql.type(FooBarRow)`select 'x' x, 123 y`)).toEqualTypeOf<
    ReadonlyArray<{ x: string; y: number }>
  >();
};
