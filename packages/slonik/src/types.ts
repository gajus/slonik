import type { ConnectionPoolClient } from "./factories/createConnectionPool.js";
import type { TransactionScope } from "./routines/createTransactionScope.js";
import type { IntegrityValidation } from "./routines/executeQuery.js";
import type {
  DriverCommand,
  DriverFactory,
  DriverNotice,
  DriverQuerySettings,
  DriverStream,
  DriverTypeParser,
} from "@slonik/driver";
import type { DataIntegrityError, SlonikError } from "@slonik/errors";
import type { PrimitiveValueExpression, QuerySqlToken, SqlToken } from "@slonik/sql-tag";
import type { StandardSchemaV1 } from "@standard-schema/spec";
import type EventEmitter from "node:events";
import type { ConnectionOptions as TlsConnectionOptions } from "node:tls";
import type { Logger } from "roarr";
import type { StrictEventEmitter } from "strict-event-emitter-types";

export type ClientConfiguration = {
  /**
   * Dictates whether to capture stack trace before executing query. Middlewares access stack trace through query execution context. (Default: false)
   */
  readonly captureStackTrace: boolean;
  /**
   * Number of times to retry establishing a new connection. (Default: 3)
   */
  readonly connectionRetryLimit: number;
  /**
   * Timeout (in milliseconds) after which an error is raised if connection cannot be established. (Default: 5000)
   */
  readonly connectionTimeout: "DISABLE_TIMEOUT" | number;
  /**
   * Connection URI, e.g. `postgres://user:password@localhost/database`.
   */
  readonly connectionUri: string;
  /**
   * Allow using connections that are not associated with the transaction. (Default: false)
   * @deprecated Use `foreignConnections: "allow"` instead.
   */
  readonly dangerouslyAllowForeignConnections?: boolean;
  /**
   * Overrides the default DriverFactory. (Default: "pg" driver factory)
   */
  readonly driverFactory?: DriverFactory;
  /**
   * What to do when a query that runs while a transaction is open uses a connection that is not
   * associated with the transaction. "reject" throws `UnexpectedForeignConnectionError`; "allow"
   * runs the query, outside of the transaction. Use `runOutsideTransaction` to allow such queries
   * individually. (Default: "reject")
   */
  readonly foreignConnections: "allow" | "reject";
  /**
   * Timeout (in milliseconds) that kicks in after a connection with an active query is requested to end, or an active query is cancelled. This is the amount of time that is allowed for query to complete before terminating it. (Default: 5000)
   */
  readonly gracefulTerminationTimeout: number;
  /**
   * Timeout (in milliseconds) after which the database closes a connection that is idle inside of an open transaction. The transaction then fails with `IdleTransactionTimeoutError`. Use 'DISABLE_TIMEOUT' constant to disable the timeout. (Default: 60000)
   */
  readonly idleInTransactionSessionTimeout: "DISABLE_TIMEOUT" | number;
  /**
   * Timeout (in milliseconds) after which idle clients are closed. Use 'DISABLE_TIMEOUT' constant to disable the timeout. (Default: 5000)
   */
  readonly idleTimeout: "DISABLE_TIMEOUT" | number;
  /**
   * An array of [Slonik interceptors](https://github.com/gajus/slonik#interceptors).
   */
  readonly interceptors: readonly Interceptor[];
  /**
   * The maximum age of a connection allowed in the pool.
   * After this age, the connection will be destroyed.
   * @default 30 minutes
   */
  readonly maximumConnectionAge?: "DISABLE_TIMEOUT" | number;
  /**
   * Do not allow more than this many connections. (Default: 10)
   * @deprecated Use `maxPoolSize` instead.
   */
  readonly maximumPoolSize?: number;
  /**
   * Do not allow more than this many connections. (Default: 10)
   */
  readonly maxPoolSize?: number;
  /**
   * Ensure that at least this many connections are available in the pool. (Default: 0)
   * @deprecated Use `minPoolSize` instead.
   */
  readonly minimumPoolSize?: number;
  /**
   * Ensure that at least this many connections are available in the pool. (Default: 0)
   */
  readonly minPoolSize?: number;
  /**
   * Overrides the password in the connection URI. Accepts a string, or a callback
   * (sync or async) that is invoked by the driver for every new connection.
   */
  readonly password?: (() => Promise<string> | string) | string;
  /**
   * Human-readable identifier for distinguishing multiple pools within the same application,
   * e.g. "read", "write", "replica-us-east-1".
   */
  readonly poolName?: string;
  /**
   * Number of times to retry a query outside a transaction after a Transaction Rollback class error. (Default: 5)
   * This option does not apply to streams. Retrying a transaction can still call the stream handler again.
   */
  readonly queryRetryLimit: number;
  /**
   * Timeout (in milliseconds) after which an error (`QueueTimeoutError`) is raised if the pool is full and no connection becomes available. The error is not retried (`connectionRetryLimit` applies to establishing a connection). Use 'DISABLE_TIMEOUT' constant to disable the timeout. (Default: 'DISABLE_TIMEOUT')
   */
  readonly queueTimeout?: "DISABLE_TIMEOUT" | number;
  /**
   * Routine that's invoked to reset the connection.
   * The default routine invokes `DISCARD ALL`.
   */
  readonly resetConnection?: (basicConnection: BasicConnection) => Promise<void>;
  /**
   * Timeout (in milliseconds) after which the connection is closed if the server does not send any data while a query is in progress, e.g. because a proxy stopped forwarding traffic without closing the connection. The query fails with `SocketTimeoutError`. It does not apply while the connection is idle, or while a stream waits for its consumer. Set it higher than the longest time a query runs without returning rows, e.g. higher than `statementTimeout`. Use 'DISABLE_TIMEOUT' constant to disable the timeout. (Default: 'DISABLE_TIMEOUT')
   */
  readonly socketTimeout?: "DISABLE_TIMEOUT" | number;
  /**
   * [tls.connect options](https://nodejs.org/api/tls.html#tlsconnectoptions-callback)
   */
  readonly ssl?: TlsConnectionOptions;
  /**
   * Timeout (in milliseconds) after which database is instructed to abort the query. Use 'DISABLE_TIMEOUT' constant to disable the timeout. (Default: 60000)
   */
  readonly statementTimeout: "DISABLE_TIMEOUT" | number;
  /**
   * Controls whether Slonik creates OpenTelemetry spans. (Default: false)
   */
  readonly tracing: boolean;
  /**
   * Number of times a transaction failing with Transaction Rollback class error is retried. (Default: 5)
   */
  readonly transactionRetryLimit: number;
  /**
   * An array of [Slonik type parsers](https://github.com/gajus/slonik#type-parsers).
   */
  readonly typeParsers: readonly DriverTypeParser[];
};

export type ClientConfigurationInput = Partial<ClientConfiguration>;

/**
 * The methods that every connection has. A function that accepts `CommonQueryMethods` can be used with a pool, with a
 * connection, and inside of a transaction.
 *
 * Every method throws a subclass of `SlonikError` if the query fails.
 * @see https://github.com/gajus/slonik#query-methods
 */
export type CommonQueryMethods = {
  /**
   * Returns the rows.
   * @example
   * ```ts
   * const people = await pool.any(sql.type(Person)`SELECT id, name FROM person`);
   * ```
   */
  readonly any: QueryAnyFunction;
  /**
   * Returns the value of the only column of every row. Returns an empty array if the query returns no rows.
   * @throws `DataIntegrityError` if the rows have multiple columns.
   * @example
   * ```ts
   * const names = await pool.anyFirst(sql.type(z.object({ name: z.string() }))`SELECT name FROM person`);
   * ```
   */
  readonly anyFirst: QueryAnyFirstFunction;
  /**
   * Returns `true` if the query returns at least one row, and `false` otherwise. The query is wrapped in
   * `SELECT EXISTS(…)`, i.e. the database does not produce more rows than it needs to.
   * @example
   * ```ts
   * const isTaken = await pool.exists(sql.unsafe`SELECT FROM person WHERE email = ${email}`);
   * ```
   */
  readonly exists: QueryExistsFunction;
  /**
   * Returns the rows. Use `any` if the query can return no rows.
   * @throws `NotFoundError` if the query returns no rows.
   * @example
   * ```ts
   * const people = await pool.many(sql.type(Person)`SELECT id, name FROM person`);
   * ```
   */
  readonly many: QueryManyFunction;
  /**
   * Returns the value of the only column of every row. Use `anyFirst` if the query can return no rows.
   * @throws `NotFoundError` if the query returns no rows.
   * @throws `DataIntegrityError` if the rows have multiple columns.
   * @example
   * ```ts
   * const names = await pool.manyFirst(sql.type(z.object({ name: z.string() }))`SELECT name FROM person`);
   * ```
   */
  readonly manyFirst: QueryManyFirstFunction;
  /**
   * Returns the only row, or `null` if the query returns no rows.
   * @throws `DataIntegrityError` if the query returns multiple rows.
   * @example
   * ```ts
   * const person = await pool.maybeOne(sql.type(Person)`SELECT id, name FROM person WHERE id = ${id}`);
   * ```
   */
  readonly maybeOne: QueryMaybeOneFunction;
  /**
   * Returns the value of the only column of the only row, or `null` if the query returns no rows.
   * @throws `DataIntegrityError` if the query returns multiple rows, or a row with multiple columns.
   * @example
   * ```ts
   * const name = await pool.maybeOneFirst(
   *   sql.type(z.object({ name: z.string() }))`SELECT name FROM person WHERE id = ${id}`,
   * );
   * ```
   */
  readonly maybeOneFirst: QueryMaybeOneFirstFunction;
  /**
   * Returns the only row. Use `maybeOne` if the row might not exist.
   * @throws `NotFoundError` if the query returns no rows.
   * @throws `DataIntegrityError` if the query returns multiple rows.
   * @example
   * ```ts
   * const person = await pool.one(sql.type(Person)`SELECT id, name FROM person WHERE id = ${id}`);
   * ```
   */
  readonly one: QueryOneFunction;
  /**
   * Returns the value of the only column of the only row. Use `maybeOneFirst` if the row might not exist.
   * @throws `NotFoundError` if the query returns no rows.
   * @throws `DataIntegrityError` if the query returns multiple rows, or a row with multiple columns.
   * @example
   * ```ts
   * const count = await pool.oneFirst(
   *   sql.type(z.object({ count: z.number() }))`SELECT count(*)::int4 AS count FROM person`,
   * );
   * ```
   */
  readonly oneFirst: QueryOneFirstFunction;
  /**
   * Returns the result of the query, i.e. the rows and what the database reports about them, such as `rowCount`. Use it
   * for queries that do not return rows.
   * @example
   * ```ts
   * const { rowCount } = await pool.query(sql.unsafe`DELETE FROM person WHERE id = ${id}`);
   * ```
   */
  readonly query: QueryFunction;
  /**
   * Returns an object that maps the `key` column of every row to its `value` column. Returns an empty object if the
   * query returns no rows.
   * @throws `DataIntegrityError` if the rows have other columns, or if multiple rows have the same key.
   * @example
   * ```ts
   * const names = await pool.record(
   *   sql.type(z.object({ key: z.number(), value: z.string() }))`SELECT id AS key, name AS value FROM person`,
   * );
   * ```
   */
  readonly record: QueryRecordFunction;
  /**
   * Passes the rows to `streamHandler` one at a time, i.e. without loading all of them into memory. Resolves when the
   * stream has ended, and the promise that the handler returns (if any) has resolved.
   * @example
   * ```ts
   * await pool.stream(sql.type(Person)`SELECT id, name FROM person`, async (stream) => {
   *   for await (const { data } of stream) {
   *     console.log(data.name);
   *   }
   * });
   * ```
   */
  readonly stream: StreamFunction;
  /**
   * Runs queries in a transaction.
   */
  readonly transaction: {
    /**
     * Runs `handler` in a transaction, and returns the result of the handler. The transaction is committed when the
     * promise that the handler returns resolves, and rolled back if the promise rejects.
     *
     * The queries of the transaction must use the connection that is passed to the handler. The `transaction` method of
     * that connection creates a nested transaction (`SAVEPOINT`).
     *
     * If the transaction fails with a Transaction Rollback class error (e.g. a deadlock or a serialization failure),
     * then it is retried, i.e. the handler can be called multiple times.
     * @example
     * ```ts
     * await pool.transaction(async (transaction) => {
     *   await transaction.query(sql.unsafe`UPDATE account SET balance = balance - 10 WHERE id = 1`);
     *   await transaction.query(sql.unsafe`UPDATE account SET balance = balance + 10 WHERE id = 2`);
     * });
     * ```
     */
    <T>(
      handler: TransactionFunction<T>,
      options?: Pick<TransactionOptions, "retryLimit">,
    ): Promise<T>;
    /**
     * @deprecated Use `transaction(handler, { retryLimit })` instead.
     */
    <T>(handler: TransactionFunction<T>, transactionRetryLimit?: number): Promise<T>;
  };
};

export type Connection = "EXPLICIT" | "IMPLICIT_QUERY" | "IMPLICIT_TRANSACTION";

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
  /**
   * - "disable" (default) – the connection is not encrypted.
   * - "no-verify" – the connection is encrypted, but the certificate of the server is not verified.
   * - "require" and "verify-full" – the connection is encrypted, and the certificate of the server is verified,
   *   including its host name. `libpq` verifies the host name only if the mode is "verify-full".
   */
  sslMode?: "disable" | "no-verify" | "require" | "verify-full";
  username?: string;
};

export type ConnectionRoutine<T> = (connection: DatabasePoolConnection) => Promise<T>;

export type DatabaseConnection = DatabasePool | DatabasePoolConnection;

export type DatabasePool = CommonQueryMethods &
  DatabasePoolEventEmitter & {
    /**
     * The configuration of the pool, including the default values of the options that were not specified.
     */
    readonly configuration: ClientConfiguration;
    /**
     * Runs `connectionRoutine` using a connection that is reserved for it, and returns the result of the routine. Use it
     * for queries that must use the same connection, e.g. because they depend on a temporary table or an advisory lock.
     *
     * The connection is reset and returned to the pool when the promise that the routine returns resolves. If the promise
     * rejects, then the connection is closed, because the routine can leave it in any state.
     * @example
     * ```ts
     * await pool.connect(async (connection) => {
     *   await connection.query(sql.unsafe`SELECT pg_advisory_lock(1)`);
     *   await connection.query(sql.unsafe`REFRESH MATERIALIZED VIEW report`);
     * });
     * ```
     */
    readonly connect: <T>(connectionRoutine: ConnectionRoutine<T>) => Promise<T>;
    /**
     * Closes the connections of the pool. The queries that are in progress have `gracefulTerminationTimeout` to complete.
     * New queries fail, including the queries of transactions and `connect` routines that are still running, i.e. wait for
     * them before you end the pool.
     */
    readonly end: () => Promise<void>;
    /**
     * Ends the pool when the scope that declares it using `await using` exits, e.g.
     * `await using pool = await createPool("postgres://");`
     */
    readonly [Symbol.asyncDispose]: () => Promise<void>;
    /**
     * Returns the state of the pool, i.e. how many connections it has, and how many clients are waiting for a connection.
     */
    readonly state: () => PoolState;
    readonly transaction: TransactionWithModesFunction;
  };

export type DatabasePoolConnection = CommonQueryMethods & {
  /**
   * Unique ID of the connection. A connection that is returned to the pool gets a new ID when it is used again.
   */
  readonly connectionId: string;
  readonly transaction: TransactionWithModesFunction;
};

export type DatabasePoolEventEmitter = StrictEventEmitter<
  EventEmitter,
  {
    /**
     * Emitted when a query fails with a `SlonikError`.
     */
    error: (error: SlonikError) => void;
  }
>;

export type DatabaseTransactionConnection = CommonQueryMethods &
  DatabaseTransactionEventEmitter & {
    /**
     * Unique ID of the connection that the transaction uses.
     */
    readonly connectionId: string;
    /**
     * 0 for the outermost transaction, 1 for a transaction that is nested in it, etc.
     */
    readonly transactionDepth: number;
    /**
     * Unique ID of the transaction. Nested transactions have the same ID as the outermost transaction.
     */
    readonly transactionId: string;
  };

export type DatabaseTransactionEventEmitter = StrictEventEmitter<
  EventEmitter,
  {
    /**
     * Emitted when the outermost transaction is committed.
     */
    commit: (event: { transactionDepth: number; transactionId: string }) => void;
    /**
     * Emitted when the outermost transaction is rolled back.
     */
    rollback: (event: { error: Error; transactionDepth: number; transactionId: string }) => void;
    /**
     * Emitted when a nested transaction is rolled back.
     */
    rollbackToSavepoint: (event: {
      error: Error;
      transactionDepth: number;
      transactionId: string;
    }) => void;
    /**
     * Emitted when a nested transaction starts.
     */
    savepoint: (event: { transactionDepth: number; transactionId: string }) => void;
  }
>;

export type Field = {
  /**
   * The OID of the type of the column (`pg_type.oid`).
   */
  readonly dataTypeId: number;
  /**
   * The name of the column.
   */
  readonly name: string;
};

export type IdentifierNormalizer = (identifierName: string) => string;

/**
 * Changes how queries are executed. All methods are optional. If multiple interceptors have the same method, then they are
 * called in the order in which the interceptors are configured.
 * @see https://github.com/gajus/slonik#interceptors
 */
export type Interceptor = {
  /**
   * Called after a connection is acquired from the pool, before it is used. The interceptor can use the connection to run
   * queries. If it throws an error, then the connection is closed, and the query fails with that error.
   */
  readonly afterPoolConnection?: (
    connectionContext: ConnectionContext,
    connection: DatabasePoolConnection,
  ) => MaybePromise<null>;
  /**
   * Called after a query has succeeded and its result satisfies the assertions of the query method, before the rows are
   * transformed. Not called for `stream`.
   */
  readonly afterQueryExecution?: (
    queryContext: QueryContext,
    query: Query,
    result: QueryResult<QueryResultRow>,
  ) => MaybePromise<null>;
  /**
   * Called before a connection is acquired from the pool. If it returns another pool, then that pool is used instead, e.g.
   * to send read-only queries to a replica. `connectionContext.query` is `null` if the connection is for `connect` or
   * `transaction`.
   */
  readonly beforePoolConnection?: (
    connectionContext: PoolContext,
  ) => MaybePromise<DatabasePool | null | undefined>;
  /**
   * Called before a connection is returned to the pool. Not called if the connection is closed instead, e.g. because the
   * query failed. If it throws an error, then the connection is closed.
   */
  readonly beforePoolConnectionRelease?: (
    connectionContext: ConnectionContext,
    connection: DatabasePoolConnection,
  ) => MaybePromise<null>;
  /**
   * Called before a query is sent to the database. If it returns a result, then the query is not sent, and the result is
   * used as it is, i.e. the assertions of the query method and the methods that follow do not apply to it. Not called for
   * `stream`.
   */
  readonly beforeQueryExecution?: (
    queryContext: QueryContext,
    query: Query,
  ) => MaybePromise<null | QueryResult<QueryResultRow>>;
  /**
   * Called with the final result, i.e. after the rows are transformed, before the result is returned. Not called for
   * `stream`.
   */
  readonly beforeQueryResult?: (
    queryContext: QueryContext,
    query: Query,
    result: QueryResult<QueryResultRow>,
  ) => MaybePromise<null>;
  /**
   * Called before the query is transformed using `transformQuery`, e.g. to log the original query.
   */
  readonly beforeTransformQuery?: (queryContext: QueryContext, query: Query) => MaybePromise<null>;
  /**
   * Called if a query succeeds, but its result violates the assertions of the query method, e.g. if `one` returns multiple
   * rows. The query fails with `error`, unless the interceptor throws another error.
   */
  readonly dataIntegrityError?: (
    queryContext: QueryContext,
    query: Query,
    error: DataIntegrityError,
    result: QueryResult<QueryResultRow>,
  ) => MaybePromise<null>;
  /**
   * Identifies the interceptor in OpenTelemetry spans.
   */
  readonly name: string;
  /**
   * Called if the execution of a query fails, e.g. because the database reports an error, or because the query is
   * cancelled. The query fails with `error`, unless the interceptor throws another error.
   */
  readonly queryExecutionError?: (
    queryContext: QueryContext,
    query: Query,
    error: SlonikError,
    notices: readonly DriverNotice[],
  ) => MaybePromise<null>;
  /**
   * Returns the query to execute instead of `query`.
   */
  readonly transformQuery?: (queryContext: QueryContext, query: Query) => Query;
  /**
   * Called for every row. Returns the row to use instead of `row`. Use `transformRowAsync` if it needs to be asynchronous.
   */
  readonly transformRow?: (
    queryContext: QueryContext,
    query: Query,
    row: QueryResultRow,
    fields: readonly Field[],
  ) => QueryResultRow;
  /**
   * Called for every row, after `transformRow` of all interceptors. Returns the row to use instead of `row`. Up to 10 rows
   * are transformed at the same time (one, if the query is executed using `stream`).
   */
  readonly transformRowAsync?: (
    queryContext: QueryContext,
    query: Query,
    row: QueryResultRow,
    fields: readonly Field[],
  ) => Promise<QueryResultRow>;
};

export type InternalNestedTransactionFunction = <T>(
  log: Logger,
  parentScope: TransactionScope,
  clientConfiguration: ClientConfiguration,
  handler: TransactionFunction<T>,
  transactionDepth: number,
  transactionRetryLimit?: number,
  eventEmitter?: DatabaseTransactionEventEmitter,
  transactionId?: string,
) => Promise<T>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type InternalQueryMethod<R = any> = (
  log: Logger,
  connection: ConnectionPoolClient,
  clientConfiguration: ClientConfiguration,
  slonikSql: QuerySqlToken,
  uid?: QueryId,
  queryOptions?: QueryOptions,
  integrityValidation?: IntegrityValidation,
) => R;

export type InternalStreamFunction = <T>(
  log: Logger,
  connection: ConnectionPoolClient,
  clientConfiguration: ClientConfiguration,
  slonikSql: QuerySqlToken,
  streamHandler: StreamHandler<T>,
  uid?: QueryId,
  queryOptions?: QueryOptions,
) => Promise<StreamResult>;

export type InternalTransactionFunction = <T>(
  log: Logger,
  connection: ConnectionPoolClient,
  clientConfiguration: ClientConfiguration,
  handler: TransactionFunction<T>,
  startStatement: string,
  transactionRetryLimit?: number,
  eventEmitter?: DatabaseTransactionEventEmitter,
  transactionId?: string,
) => Promise<T>;

export type MaybePromise<T> = Promise<T> | T;

export type PoolContext = {
  /**
   * Instance of Roarr logger with bound connection context parameters.
   */
  readonly log: Logger;
  /**
   * Unique connection pool ID.
   */
  readonly poolId: string;
  /**
   * The query that is initiating the connection. `null` if the connection is for `connect` or `transaction`.
   */
  readonly query: null | QuerySqlToken;
};

export type Query = {
  /**
   * Optional name for the prepared statement. When provided, PostgreSQL will
   * create a named prepared statement that can be reused across multiple executions.
   */
  readonly name?: string;
  /**
   * The SQL, in which `$1`, `$2`, etc. refer to `values`.
   */
  readonly sql: string;
  /**
   * Type parsers that apply to this query only. For the types they name, they
   * take precedence over the type parsers configured for the pool.
   */
  readonly typeParsers?: readonly DriverTypeParser[];
  /**
   * The values that are bound to the query.
   */
  readonly values: readonly PrimitiveValueExpression[];
};

export type QueryContext = {
  /**
   * Unique connection ID.
   */
  readonly connectionId: string;
  /**
   * Instance of Roarr logger with bound query context parameters.
   */
  readonly log: Logger;
  /**
   * A copy of the query before `transformQuery` middleware.
   */
  readonly originalQuery: Query;
  /**
   * Unique connection pool ID.
   */
  readonly poolId: string;
  /**
   * Unique query ID.
   */
  readonly queryId: QueryId;
  /**
   * `process.hrtime.bigint()` for when query was received.
   */
  readonly queryInputTime: bigint | number;
  /**
   * The schema that was passed to `sql.type`. Slonik does not validate the rows using it. That is the responsibility of a
   * [result parser interceptor](https://github.com/gajus/slonik#result-parser-interceptor).
   */
  readonly resultParser?: StandardSchemaV1;
  /**
   * Object used by interceptors to assign interceptor-specific, query-specific context.
   */
  readonly sandbox: Record<string, unknown>;
  /**
   * Where the query was executed. `null` unless `captureStackTrace` is enabled.
   */
  readonly stackTrace: null | readonly CallSite[];
  /**
   * Unique transaction ID. `null` if the query is not a part of a transaction.
   */
  readonly transactionId: null | string;
};

export type QueryFunction = <T extends StandardSchemaV1>(
  sql: QuerySqlToken<T>,
  options?: QueryOptions,
) => Promise<QueryResult<StandardSchemaV1.InferOutput<T>>>;

export type QueryId = string;

/**
 * Options that apply to a single query.
 */
export type QueryOptions = {
  /**
   * Settings of the database that apply only to this query, e.g. `{ work_mem: "256MB" }`.
   */
  readonly settings?: DriverQuerySettings;
  /**
   * Cancels the query when the signal is aborted. The query then fails with `StatementCancelledError`, unless it has
   * already completed.
   */
  readonly signal?: AbortSignal;
  /**
   * Timeout (in milliseconds) after which database is instructed to abort the query. Use 'DISABLE_TIMEOUT' constant to disable the timeout. (Default: `statementTimeout` of the client configuration)
   */
  readonly statementTimeout?: "DISABLE_TIMEOUT" | number;
};

export type QueryResult<T> = {
  /**
   * `null` if the query has no statement (e.g. it consists only of a comment).
   */
  readonly command: DriverCommand | null;
  /**
   * The columns of the rows.
   */
  readonly fields: readonly Field[];
  /**
   * The messages that the database sent while it was executing the query, e.g. using `RAISE NOTICE`.
   */
  readonly notices: readonly DriverNotice[];
  /**
   * The number of rows that the statement affected or returned, as reported by the database (e.g.
   * the number of rows updated by `UPDATE`). For statements that do not report a count (e.g. `SHOW`
   * and `EXPLAIN`), the number of returned rows.
   */
  readonly rowCount: number;
  readonly rows: readonly T[];
  readonly type: "QueryResult";
};

export type QueryResultRow = Record<string, PrimitiveValueExpression>;

export type QueryResultRowColumn = PrimitiveValueExpression;

export type StreamHandler<T> = (stream: DriverStream<T>) => MaybePromise<void>;

export type StreamResult = {
  readonly notices: readonly DriverNotice[];
  readonly type: "StreamResult";
};

export type TransactionOptions = {
  /**
   * Isolation level of the transaction. (Default: `default_transaction_isolation` of the database, i.e. "READ COMMITTED" unless it was changed)
   * @see https://www.postgresql.org/docs/current/transaction-iso.html
   */
  readonly isolationLevel?:
    | "READ COMMITTED"
    | "READ UNCOMMITTED"
    | "REPEATABLE READ"
    | "SERIALIZABLE";
  /**
   * Whether the database rejects queries that write. (Default: `default_transaction_read_only` of the database, i.e. `false` unless it was changed)
   */
  readonly readOnly?: boolean;
  /**
   * Number of times the transaction is retried if it fails with a Transaction Rollback class
   * error. (Default: `transactionRetryLimit` of the client configuration)
   */
  readonly retryLimit?: number;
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

export type ValueExpression = PrimitiveValueExpression | SqlToken;

type BasicConnection = {
  readonly query: (query: string) => Promise<void>;
};

type CallSite = {
  readonly columnNumber: null | number;
  readonly fileName: null | string;
  readonly functionName: null | string;
  readonly lineNumber: null | number;
};

type ConnectionContext = {
  /**
   * Unique connection ID.
   */
  readonly connectionId: string;
  /**
   * What the connection is used for: `connect` ("EXPLICIT"), a query ("IMPLICIT_QUERY") or `transaction`
   * ("IMPLICIT_TRANSACTION").
   */
  readonly connectionType: Connection;
  /**
   * Instance of Roarr logger with bound connection context parameters.
   */
  readonly log: Logger;
  /**
   * Unique connection pool ID.
   */
  readonly poolId: string;
};

type PoolState = {
  /**
   * The number of connections that are in use.
   */
  readonly acquiredConnections: number;
  /**
   * The number of connections that are available.
   */
  readonly idleConnections: number;
  /**
   * The number of connections that are being established.
   */
  readonly pendingConnections: number;
  /**
   * The number of connections that are being closed.
   */
  readonly pendingDestroyConnections: number;
  /**
   * The number of connections that are being returned to the pool.
   */
  readonly pendingReleaseConnections: number;
  /**
   * "ACTIVE" until `end` is called, "ENDING" while the connections are being closed, and then "ENDED".
   */
  readonly state: PoolStateName;
  /**
   * The number of clients that are waiting for a connection.
   */
  readonly waitingClients: number;
};

type PoolStateName = "ACTIVE" | "ENDED" | "ENDING";

type InferColumnValue<T extends StandardSchemaV1> =
  StandardSchemaV1.InferOutput<T> extends Record<string, unknown>
    ? StandardSchemaV1.InferOutput<T>[keyof StandardSchemaV1.InferOutput<T>]
    : unknown;

type QueryAnyFirstFunction = <T extends StandardSchemaV1>(
  sql: QuerySqlToken<T>,
  options?: QueryOptions,
) => Promise<ReadonlyArray<InferColumnValue<T>>>;
type QueryAnyFunction = <T extends StandardSchemaV1>(
  sql: QuerySqlToken<T>,
  options?: QueryOptions,
) => Promise<ReadonlyArray<StandardSchemaV1.InferOutput<T>>>;
type QueryExistsFunction = <T extends StandardSchemaV1>(
  sql: QuerySqlToken<T>,
  options?: QueryOptions,
) => Promise<boolean>;
type QueryManyFirstFunction = <T extends StandardSchemaV1>(
  sql: QuerySqlToken<T>,
  options?: QueryOptions,
) => Promise<ReadonlyArray<InferColumnValue<T>>>;
type QueryManyFunction = <T extends StandardSchemaV1>(
  sql: QuerySqlToken<T>,
  options?: QueryOptions,
) => Promise<ReadonlyArray<StandardSchemaV1.InferOutput<T>>>;
type QueryMaybeOneFirstFunction = <T extends StandardSchemaV1>(
  sql: QuerySqlToken<T>,
  options?: QueryOptions,
) => Promise<InferColumnValue<T> | null>;
type QueryMaybeOneFunction = <T extends StandardSchemaV1>(
  sql: QuerySqlToken<T>,
  options?: QueryOptions,
) => Promise<null | StandardSchemaV1.InferOutput<T>>;
type QueryOneFirstFunction = <T extends StandardSchemaV1>(
  sql: QuerySqlToken<T>,
  options?: QueryOptions,
) => Promise<InferColumnValue<T>>;
type QueryOneFunction = <T extends StandardSchemaV1>(
  sql: QuerySqlToken<T>,
  options?: QueryOptions,
) => Promise<StandardSchemaV1.InferOutput<T>>;

type QueryRecordFunction = <
  T extends StandardSchemaV1<unknown, { key: PropertyKey; value: unknown }>,
>(
  sql: QuerySqlToken<T>,
  options?: QueryOptions,
) => Promise<
  Readonly<Record<StandardSchemaV1.InferOutput<T>["key"], StandardSchemaV1.InferOutput<T>["value"]>>
>;

type StreamFunction = <T extends StandardSchemaV1>(
  sql: QuerySqlToken<T>,
  streamHandler: StreamHandler<StandardSchemaV1.InferOutput<T>>,
  options?: QueryOptions,
) => Promise<StreamResult>;

type TransactionFunction<T> = (connection: DatabaseTransactionConnection) => Promise<T>;

/**
 * An overload of `CommonQueryMethods["transaction"]` for connections that are not in a transaction. The transactions of
 * other connections are nested, i.e. they use the modes of their parent transaction.
 *
 * It must remain an additional overload: TypeScript can only call `transaction` of a union of connections (e.g.
 * `DatabasePool | DatabaseTransactionConnection`) using the overloads that all of them have.
 */
type TransactionWithModesFunction = <T>(
  handler: TransactionFunction<T>,
  options: TransactionOptions,
) => Promise<T>;

export type { Logger } from "roarr";
