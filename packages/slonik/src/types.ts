import type { ConnectionPoolClient } from "./factories/createConnectionPool.js";
import type { TransactionScope } from "./routines/createTransactionScope.js";
import type { IntegrityValidation } from "./routines/executeQuery.js";
import type {
  DriverCommand,
  DriverFactory,
  DriverNotice,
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
   * Timeout (in milliseconds) after which idle clients are closed. Use 'DISABLE_TIMEOUT' constant to disable the timeout. (Default: 60000)
   */
  readonly idleInTransactionSessionTimeout: "DISABLE_TIMEOUT" | number;
  /**
   * Timeout (in milliseconds) after which idle clients are closed. Use 'DISABLE_TIMEOUT' constant to disable the timeout. (Default: 5000)
   */
  readonly idleTimeout: "DISABLE_TIMEOUT" | number;
  /**
   * An array of [Slonik interceptors](https://github.com/gajus/slonik#slonik-interceptors).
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
   * Number of times a query failing with Transaction Rollback class error, that doesn't belong to a transaction, is retried. (Default: 5)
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
   * An array of [Slonik type parsers](https://github.com/gajus/slonik#slonik-type-parsers).
   */
  readonly typeParsers: readonly DriverTypeParser[];
};

export type ClientConfigurationInput = Partial<ClientConfiguration>;

export type CommonQueryMethods = {
  readonly any: QueryAnyFunction;
  readonly anyFirst: QueryAnyFirstFunction;
  readonly exists: QueryExistsFunction;
  readonly many: QueryManyFunction;
  readonly manyFirst: QueryManyFirstFunction;
  readonly maybeOne: QueryMaybeOneFunction;
  readonly maybeOneFirst: QueryMaybeOneFirstFunction;
  readonly one: QueryOneFunction;
  readonly oneFirst: QueryOneFirstFunction;
  readonly query: QueryFunction;
  readonly record: QueryRecordFunction;
  readonly stream: StreamFunction;
  readonly transaction: {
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
    readonly configuration: ClientConfiguration;
    readonly connect: <T>(connectionRoutine: ConnectionRoutine<T>) => Promise<T>;
    readonly end: () => Promise<void>;
    /**
     * Ends the pool when the scope that declares it using `await using` exits, e.g.
     * `await using pool = await createPool("postgres://");`
     */
    readonly [Symbol.asyncDispose]: () => Promise<void>;
    readonly state: () => PoolState;
    readonly transaction: TransactionWithModesFunction;
  };

export type DatabasePoolConnection = CommonQueryMethods & {
  readonly connectionId: string;
  readonly transaction: TransactionWithModesFunction;
};

export type DatabasePoolEventEmitter = StrictEventEmitter<
  EventEmitter,
  {
    error: (error: SlonikError) => void;
  }
>;

export type DatabaseTransactionConnection = CommonQueryMethods &
  DatabaseTransactionEventEmitter & {
    readonly connectionId: string;
    readonly transactionDepth: number;
    readonly transactionId: string;
  };

export type DatabaseTransactionEventEmitter = StrictEventEmitter<
  EventEmitter,
  {
    commit: (event: { transactionDepth: number; transactionId: string }) => void;
    rollback: (event: { error: Error; transactionDepth: number; transactionId: string }) => void;
    rollbackToSavepoint: (event: {
      error: Error;
      transactionDepth: number;
      transactionId: string;
    }) => void;
    savepoint: (event: { transactionDepth: number; transactionId: string }) => void;
  }
>;

export type Field = {
  readonly dataTypeId: number;
  readonly name: string;
};

export type IdentifierNormalizer = (identifierName: string) => string;

export type Interceptor = {
  readonly afterPoolConnection?: (
    connectionContext: ConnectionContext,
    connection: DatabasePoolConnection,
  ) => MaybePromise<null>;
  readonly afterQueryExecution?: (
    queryContext: QueryContext,
    query: Query,
    result: QueryResult<QueryResultRow>,
  ) => MaybePromise<null>;
  readonly beforePoolConnection?: (
    connectionContext: PoolContext,
  ) => MaybePromise<DatabasePool | null | undefined>;
  readonly beforePoolConnectionRelease?: (
    connectionContext: ConnectionContext,
    connection: DatabasePoolConnection,
  ) => MaybePromise<null>;
  readonly beforeQueryExecution?: (
    queryContext: QueryContext,
    query: Query,
  ) => MaybePromise<null | QueryResult<QueryResultRow>>;
  readonly beforeQueryResult?: (
    queryContext: QueryContext,
    query: Query,
    result: QueryResult<QueryResultRow>,
  ) => MaybePromise<null>;
  readonly beforeTransformQuery?: (queryContext: QueryContext, query: Query) => MaybePromise<null>;
  readonly dataIntegrityError?: (
    queryContext: QueryContext,
    query: Query,
    error: DataIntegrityError,
    result: QueryResult<QueryResultRow>,
  ) => MaybePromise<null>;
  readonly name: string;
  readonly queryExecutionError?: (
    queryContext: QueryContext,
    query: Query,
    error: SlonikError,
    notices: readonly DriverNotice[],
  ) => MaybePromise<null>;
  readonly transformQuery?: (queryContext: QueryContext, query: Query) => Query;
  readonly transformRow?: (
    queryContext: QueryContext,
    query: Query,
    row: QueryResultRow,
    fields: readonly Field[],
  ) => QueryResultRow;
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

/**
 * @property log Instance of Roarr logger with bound connection context parameters.
 * @property poolId Unique connection pool ID.
 * @property query The query that is initiating the connection.
 */
export type PoolContext = {
  readonly log: Logger;
  readonly poolId: string;
  readonly query: null | QuerySqlToken;
};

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

/**
 * @property connectionId Unique connection ID.
 * @property log Instance of Roarr logger with bound query context parameters.
 * @property originalQuery A copy of the query before `transformQuery` middleware.
 * @property poolId Unique connection pool ID.
 * @property queryId Unique query ID.
 * @property queryInputTime `process.hrtime.bigint()` for when query was received.
 * @property resultParser A Zod function that parses the query result.
 * @property sandbox Object used by interceptors to assign interceptor-specific, query-specific context.
 * @property transactionId Unique transaction ID.
 */
export type QueryContext = {
  readonly connectionId: string;
  readonly log: Logger;
  readonly originalQuery: Query;
  readonly poolId: string;
  readonly queryId: QueryId;
  readonly queryInputTime: bigint | number;
  readonly resultParser?: StandardSchemaV1;
  readonly sandbox: Record<string, unknown>;
  readonly stackTrace: null | readonly CallSite[];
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
  readonly fields: readonly Field[];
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

/**
 * @property connectionId Unique connection ID.
 * @property log Instance of Roarr logger with bound connection context parameters.
 * @property poolId Unique connection pool ID.
 */
type ConnectionContext = {
  readonly connectionId: string;
  readonly connectionType: Connection;
  readonly log: Logger;
  readonly poolId: string;
};

type PoolState = {
  readonly acquiredConnections: number;
  readonly idleConnections: number;
  readonly pendingConnections: number;
  readonly pendingDestroyConnections: number;
  readonly pendingReleaseConnections: number;
  readonly state: PoolStateName;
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
