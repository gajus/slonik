/**
 * The parts of a connection URI (see `parseDsn` and `stringifyDsn`).
 * @see https://www.postgresql.org/docs/current/libpq-connect.html#LIBPQ-PARAMKEYWORDS
 */
export type ConnectionOptions = {
  applicationName?: string;
  databaseName?: string;
  host?: string;
  options?: string;
  password?: string;
  port?: number;
  ssl?: {
    ca?: string;
    cert?: string;
    key?: string;
    rejectUnauthorized: boolean;
  };
  /**
   * - "disable" (default) – the connection is not encrypted.
   * - "no-verify" – the connection is encrypted, but the certificate of the server is not verified.
   * - "require" and "verify-full" – the connection is encrypted, and the certificate of the server is verified,
   *   including its host name. `libpq` verifies the host name only if the mode is "verify-full".
   */
  sslMode?: "disable" | "no-verify" | "require" | "verify-full";
  username?: string;
};

/**
 * Describes how to parse the values of a PostgreSQL type.
 * @see https://github.com/gajus/slonik#type-parsers
 */
export type DriverTypeParser<T = unknown> = {
  /**
   * Value of "pg_type"."typname" (e.g. "int8", "timestamp", "timestamptz").
   */
  readonly name: string;
  /**
   * Returns the value to use instead of the text that the database sends. Not called for `NULL`.
   */
  readonly parse: (value: string) => T;
};

export type Field = {
  readonly dataTypeId: number;
  readonly name: string;
};

export type PrimitiveValueExpression =
  | bigint
  | boolean
  | Buffer
  | null
  | number
  | readonly PrimitiveValueExpression[]
  | string;

export type Query = {
  /**
   * Optional name for the prepared statement. When provided, PostgreSQL will
   * create a named prepared statement that can be reused across multiple executions.
   */
  readonly name?: string;
  readonly sql: string;
  /**
   * Type parsers that apply to this query only. For the types they name, they
   * take precedence over the type parsers configured for the pool.
   */
  readonly typeParsers?: readonly DriverTypeParser[];
  readonly values: readonly PrimitiveValueExpression[];
};

export type QueryResultRow = Record<string, PrimitiveValueExpression>;

export type SerializableValue = boolean | null | number | object | string;
