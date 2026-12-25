import type * as tokens from "./tokens.js";
import type { DriverTypeParser, PrimitiveValueExpression } from "@slonik/types";
import type { StandardSchemaV1 } from "@standard-schema/spec";

export { type PrimitiveValueExpression } from "@slonik/types";

export type TemporalPlainDate = {
  readonly day: number;
  readonly month: number;
  toString(): string;
  readonly year: number;
};

export type TemporalInstant = {
  readonly epochMilliseconds: number;
};

export type TemporalDuration = {
  readonly days: number;
  readonly hours: number;
  readonly minutes: number;
  readonly months: number;
  readonly seconds: number;
  readonly weeks: number;
  readonly years: number;
};

export type ArraySqlToken<T extends TypeNameIdentifier = TypeNameIdentifier> = {
  readonly memberType: FragmentSqlToken | T;
  readonly type: typeof tokens.ArrayToken;
  readonly values: readonly PrimitiveValueExpression[];
};

export type BinarySqlToken = {
  readonly data: Buffer;
  readonly type: typeof tokens.BinaryToken;
};

export type BooleanExpressionSqlToken = {
  readonly members: ReadonlyArray<boolean | SqlToken>;
  readonly operator: "AND" | "OR";
  readonly type: typeof tokens.BooleanExpressionToken;
};

export type DateSqlToken = {
  readonly date: Date | TemporalPlainDate;
  readonly type: typeof tokens.DateToken;
};

export type FragmentSqlToken = {
  readonly sql: string;
  readonly type: typeof tokens.FragmentToken;
  readonly values: readonly PrimitiveValueExpression[];
};

/** @deprecated Use {@link FragmentSqlToken} instead. */
export type SqlFragmentToken = FragmentSqlToken;

export type IdentifierSqlToken = {
  readonly names: readonly string[];
  readonly type: typeof tokens.IdentifierToken;
};

export type IntervalInput = {
  days?: number;
  hours?: number;
  minutes?: number;
  months?: number;
  seconds?: number;
  weeks?: number;
  years?: number;
};

export type IntervalSqlToken = {
  readonly interval: IntervalInput | TemporalDuration;
  readonly type: typeof tokens.IntervalToken;
};

export type JsonBinarySqlToken = {
  readonly type: typeof tokens.JsonBinaryToken;
  readonly value: SerializableValue;
};

export type JsonSqlToken = {
  readonly type: typeof tokens.JsonToken;
  readonly value: SerializableValue;
};

export type ListSqlToken = {
  readonly glue: FragmentSqlToken;
  readonly members: readonly ValueExpression[];
  readonly type: typeof tokens.ListToken;
};

/**
 * A query, i.e. what `sql.type`, `sql.typeAlias`, `sql.unsafe` and `sql.prepared` create. It can be executed using a query
 * method, or embedded in another query.
 */
export type QuerySqlToken<T extends StandardSchemaV1 = StandardSchemaV1<unknown, unknown>> = {
  /**
   * Optional name for the prepared statement. When provided, PostgreSQL will
   * create a named prepared statement that can be reused across multiple executions.
   */
  readonly name?: string;
  /**
   * The schema that describes the rows.
   */
  readonly parser: T;
  readonly sql: string;
  readonly type: typeof tokens.QueryToken;
  /**
   * Type parsers of the `sql` tag that created the query (see `createSqlTag`). For the
   * types they name, they take precedence over the type parsers configured for the pool.
   */
  readonly typeParsers?: readonly DriverTypeParser[];
  readonly values: readonly PrimitiveValueExpression[];
};

export type SerializableValue = boolean | null | number | object | string;

/**
 * Creates queries, and the expressions that they consist of. The values that are interpolated in a query are bound to it,
 * i.e. they are sent to the database separately from the SQL.
 * @see https://github.com/gajus/slonik#sql-tag
 */
export type SqlTag<Z extends Record<string, StandardSchemaV1> = Record<string, StandardSchemaV1>> =
  {
    /**
     * Joins conditions using `AND`. Members that are `false`, `null` or `undefined` are skipped. The expression is `TRUE`
     * if there are no conditions.
     * @example
     * ```ts
     * sql.unsafe`
     *   SELECT id FROM person
     *   WHERE ${sql.and([
     *     sql.fragment`deleted_at IS NULL`,
     *     name !== undefined && sql.fragment`name = ${name}`,
     *   ])}
     * `;
     * ```
     */
    and: (
      members: ReadonlyArray<boolean | null | SqlToken | undefined>,
    ) => BooleanExpressionSqlToken;
    /**
     * Binds an array as a single value. `memberType` is the name of the type of its members, or a fragment that contains
     * the type of the array, e.g. `` sql.fragment`int4[]` ``.
     * @example
     * ```ts
     * sql.unsafe`SELECT name FROM person WHERE id = ANY(${sql.array([1, 2, 3], "int4")})`;
     * ```
     */
    array: <T extends TypeNameIdentifier>(
      values: readonly PrimitiveValueExpression[],
      memberType: FragmentSqlToken | T,
    ) => ArraySqlToken<T>;
    /**
     * Binds a buffer (`bytea`).
     * @example
     * ```ts
     * sql.unsafe`UPDATE person SET avatar = ${sql.binary(await readFile("avatar.png"))} WHERE id = ${id}`;
     * ```
     */
    binary: (data: Buffer) => BinarySqlToken;
    /**
     * Binds a date (`date`). If the value is a `Date`, then the date is in the UTC time zone.
     * @example
     * ```ts
     * sql.unsafe`SELECT id FROM event WHERE day = ${sql.date(new Date())}`;
     * ```
     */
    date: (date: Date | TemporalPlainDate) => DateSqlToken;
    /**
     * Creates a part of a query. Unlike a query, it cannot be executed, and it does not describe the result.
     * @example
     * ```ts
     * const isAdult = sql.fragment`born_at < now() - interval '18 years'`;
     *
     * sql.unsafe`SELECT name FROM person WHERE ${isAdult}`;
     * ```
     */
    fragment: (template: TemplateStringsArray, ...values: ValueExpression[]) => FragmentSqlToken;
    /**
     * Creates a quoted identifier, i.e. the name of a table, column, etc. Multiple names create a qualified identifier.
     * @example
     * ```ts
     * // "public"."person"
     * sql.unsafe`SELECT name FROM ${sql.identifier(["public", "person"])}`;
     * ```
     */
    identifier: (names: readonly string[]) => IdentifierSqlToken;
    /**
     * Binds an interval, using `make_interval`.
     * @example
     * ```ts
     * sql.unsafe`SELECT id FROM event WHERE created_at > now() - ${sql.interval({ days: 1, hours: 12 })}`;
     * ```
     */
    interval: (interval: IntervalInput | TemporalDuration) => IntervalSqlToken;
    /**
     * Joins expressions using `glue`. There must be at least one member. Prefer `and`, `or` and `list` if they do what you
     * need.
     * @example
     * ```ts
     * // $1 || $2
     * sql.unsafe`SELECT ${sql.join(["foo", "bar"], sql.fragment` || `)}`;
     * ```
     */
    join: (members: readonly ValueExpression[], glue: FragmentSqlToken) => ListSqlToken;
    /**
     * Binds a value as `json`. The value must be a plain object, an array or a primitive value. Use `jsonb` if the type of
     * the column is `jsonb`.
     * @example
     * ```ts
     * sql.unsafe`UPDATE person SET settings = ${sql.json({ theme: "dark" })} WHERE id = ${id}`;
     * ```
     */
    json: (value: SerializableValue) => JsonSqlToken;
    /**
     * Binds a value as `jsonb`. The value must be a plain object, an array or a primitive value.
     * @example
     * ```ts
     * sql.unsafe`UPDATE person SET settings = ${sql.jsonb({ theme: "dark" })} WHERE id = ${id}`;
     * ```
     */
    jsonb: (value: SerializableValue) => JsonBinarySqlToken;
    /**
     * Joins expressions using commas. There must be at least one member.
     * @example
     * ```ts
     * const columns = ["id", "name"].map((name) => sql.identifier([name]));
     *
     * // "id", "name"
     * sql.unsafe`SELECT ${sql.list(columns)} FROM person`;
     * ```
     */
    list: (members: readonly ValueExpression[]) => ListSqlToken;
    /**
     * Embeds a value in the SQL as an escaped literal, instead of binding it. Use it only if the statement does not support
     * bound values, e.g. `CREATE ROLE`.
     * @example
     * ```ts
     * sql.unsafe`CREATE ROLE reader PASSWORD ${sql.literalValue(password)}`;
     * ```
     */
    literalValue: (value: string) => FragmentSqlToken;
    /**
     * Joins conditions using `OR`. Members that are `false`, `null` or `undefined` are skipped. The expression is `FALSE`
     * if there are no conditions.
     * @example
     * ```ts
     * sql.unsafe`
     *   SELECT id FROM person
     *   WHERE ${sql.or([sql.fragment`email = ${email}`, sql.fragment`phone = ${phone}`])}
     * `;
     * ```
     */
    or: (
      members: ReadonlyArray<boolean | null | SqlToken | undefined>,
    ) => BooleanExpressionSqlToken;
    /**
     * Creates a named prepared statement. The statement name is used by PostgreSQL
     * to cache the query plan, which can improve performance for frequently executed queries.
     * @example
     * ```ts
     * const query = sql.prepared('get_user_by_id', z.object({ id: z.number(), name: z.string() }))`
     *   SELECT id, name FROM users WHERE id = ${userId}
     * `;
     * ```
     */
    prepared: <Y extends StandardSchemaV1>(
      statementName: string,
      parser: Y,
    ) => (template: TemplateStringsArray, ...values: ValueExpression[]) => QuerySqlToken<Y>;
    /**
     * Binds a point in time (`timestamptz`), using `to_timestamp`.
     * @example
     * ```ts
     * sql.unsafe`SELECT id FROM event WHERE created_at < ${sql.timestamp(new Date())}`;
     * ```
     */
    timestamp: (date: Date | TemporalInstant) => TimestampSqlToken;
    /**
     * Creates a query whose rows are described by a schema, i.e. the schema determines the type of the result. The schema
     * can be created using Zod, or any other library that supports [Standard Schema](https://standardschema.dev/).
     *
     * Slonik does not validate the rows, unless you add a
     * [result parser interceptor](https://github.com/gajus/slonik#result-parser-interceptor).
     * @example
     * ```ts
     * const Person = z.object({ id: z.number(), name: z.string() });
     *
     * // { id: number; name: string }
     * const person = await pool.one(sql.type(Person)`SELECT id, name FROM person WHERE id = ${id}`);
     * ```
     */
    type: <Y extends StandardSchemaV1>(
      parser: Y,
    ) => (template: TemplateStringsArray, ...values: ValueExpression[]) => QuerySqlToken<Y>;
    /**
     * Creates a query whose rows are described by one of the schemas that were passed to `createSqlTag`. Throws an error if
     * the alias does not exist.
     * @example
     * ```ts
     * const sql = createSqlTag({
     *   typeAliases: { id: z.object({ id: z.number() }) },
     * });
     *
     * const ids = await pool.anyFirst(sql.typeAlias("id")`SELECT id FROM person`);
     * ```
     */
    typeAlias: <K extends keyof Z>(
      typeAlias: K,
    ) => (template: TemplateStringsArray, ...values: ValueExpression[]) => QuerySqlToken<Z[K]>;
    /**
     * Binds rows as an `unnest` expression, e.g. to insert many rows using one query. `columnTypes` are the names of the
     * types of the columns.
     * @example
     * ```ts
     * sql.unsafe`
     *   INSERT INTO person (id, name)
     *   SELECT * FROM ${sql.unnest([[1, "Alice"], [2, "Bob"]], ["int4", "text"])}
     * `;
     * ```
     */
    unnest: (
      // Value might be ReadonlyArray<ReadonlyArray<PrimitiveValueExpression>>,
      // or it can be infinitely nested array, e.g.
      // https://github.com/gajus/slonik/issues/44
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tuples: ReadonlyArray<readonly any[]>,
      columnTypes:
        | Array<[...string[], TypeNameIdentifier]>
        | Array<FragmentSqlToken | TypeNameIdentifier>,
    ) => UnnestSqlToken;
    /**
     * Creates a query whose rows are not described, i.e. the type of the result is `unknown`. The values that are
     * interpolated in it are still bound. It is intended for development: use `type` or `typeAlias` in production code.
     * @example
     * ```ts
     * await pool.query(sql.unsafe`DELETE FROM person WHERE id = ${id}`);
     * ```
     */
    unsafe: (template: TemplateStringsArray, ...values: ValueExpression[]) => QuerySqlToken;
    /**
     * Binds a UUID (`uuid`). The value must be a valid UUID.
     * @example
     * ```ts
     * sql.unsafe`SELECT name FROM person WHERE id = ${sql.uuid(id)}`;
     * ```
     */
    uuid: (uuid: string) => UuidSqlToken;
  };

export type SqlToken =
  | ArraySqlToken<TypeNameIdentifier>
  | BinarySqlToken
  | BooleanExpressionSqlToken
  | DateSqlToken
  | FragmentSqlToken
  | IdentifierSqlToken
  | IntervalSqlToken
  | JsonBinarySqlToken
  | JsonSqlToken
  | ListSqlToken
  | QuerySqlToken
  | TimestampSqlToken
  | UnnestSqlToken
  | UuidSqlToken;

export type TimestampSqlToken = {
  readonly date: Date | TemporalInstant;
  readonly type: typeof tokens.TimestampToken;
};

/**
 * "string" type covers all type name identifiers – the literal values are added only to assist developer
 * experience with auto suggestions for commonly used type name identifiers.
 */
export type TypeNameIdentifier =
  | "bool"
  | "bytea"
  | "float4"
  | "float8"
  | "int2"
  | "int4"
  | "int8"
  | "json"
  | "text"
  | "timestamptz"
  | "uuid"
  | string;

export type UnnestSqlToken = {
  readonly columnTypes:
    | Array<[...string[], TypeNameIdentifier]>
    | Array<FragmentSqlToken | TypeNameIdentifier>;
  readonly tuples: ReadonlyArray<readonly PrimitiveValueExpression[]>;
  readonly type: typeof tokens.UnnestToken;
};

export type UuidSqlToken = {
  readonly type: typeof tokens.UuidToken;
  readonly uuid: `${string}-${string}-${string}-${string}-${string}`;
};

/**
 * A value that can be interpolated in a query, or used as a member of `sql.join` and `sql.list`.
 * Arrays and buffers must be bound using `sql.array` and `sql.binary`.
 */
export type ValueExpression = bigint | boolean | null | number | SqlToken | string;
