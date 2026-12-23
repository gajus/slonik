import { bindPoolConnection } from "../binders/bindPoolConnection.js";
import { establishConnection } from "../routines/establishConnection.js";
import { identifyFailedQuery } from "../routines/identifyFailedQuery.js";
import { getPoolClientState } from "../state.js";
import type {
  ClientConfiguration,
  Connection,
  DatabasePool,
  DatabasePoolConnection,
  Interceptor,
  Logger,
  MaybePromise,
} from "../types.js";
import type { ConnectionPool, ConnectionPoolClient } from "./createConnectionPool.js";
import { SpanStatusCode, trace } from "@opentelemetry/api";
import {
  DataIntegrityError,
  SchemaValidationError,
  StatementCancelledError,
  UnexpectedStateError,
} from "@slonik/errors";
import type { QuerySqlToken } from "@slonik/sql-tag";

const tracer = trace.getTracer("slonik.interceptors");

type ConnectionHandlerType = (
  connectionLog: Logger,
  connection: ConnectionPoolClient,
  boundConnection: DatabasePoolConnection,
  clientConfiguration: ClientConfiguration,
) => MaybePromise<unknown>;

type PoolHandlerType = (pool: DatabasePool) => Promise<unknown>;

type AfterPoolConnectionContext = Parameters<NonNullable<Interceptor["afterPoolConnection"]>>[0];

type BeforePoolConnectionContext = Parameters<NonNullable<Interceptor["beforePoolConnection"]>>[0];

type BeforePoolConnectionReleaseContext = Parameters<
  NonNullable<Interceptor["beforePoolConnectionRelease"]>
>[0];

type SharedConnectionContext = {
  connectionId?: string;
  connectionType?: Connection;
  log: Logger;
  poolId: string;
  query?: null | QuerySqlToken;
};

const throwReleasedError = async () => {
  throw new Error("Cannot use released connection");
};

const boundConnectionMethods = [
  "any",
  "anyFirst",
  "exists",
  "many",
  "manyFirst",
  "maybeOne",
  "maybeOneFirst",
  "one",
  "oneFirst",
  "query",
  "record",
  "stream",
  "transaction",
];

const destroyBoundConnection = (boundConnection: DatabasePoolConnection) => {
  for (const boundConnectionMethod of boundConnectionMethods) {
    boundConnection[boundConnectionMethod] = throwReleasedError;
  }
};

const raceError = async <T>(
  connection: ConnectionPoolClient,
  routine: () => Promise<T>,
): Promise<T> => {
  const connectionErrorPromise = Promise.withResolvers<T>();

  // `resolve` and `reject` are idempotent — the first settlement wins and later
  // calls are no-ops — so forwarding both the routine and the connection error
  // into the same deferred gives the same semantics as racing them, without
  // allocating the race machinery on every checkout. A connection error that
  // arrives after the routine has settled is discarded, as before.
  connection.on("error", connectionErrorPromise.reject);

  try {
    // eslint-disable-next-line promise/prefer-await-to-then
    routine().then(connectionErrorPromise.resolve, connectionErrorPromise.reject);

    return await connectionErrorPromise.promise;
  } finally {
    connection.removeListener("error", connectionErrorPromise.reject);
  }
};

const createConnectionInternal = async (
  parentLog: Logger,
  pool: ConnectionPool,
  clientConfiguration: ClientConfiguration,
  connectionType: Connection,
  connectionHandler: ConnectionHandlerType,
  poolHandler: PoolHandlerType,
  query: null | QuerySqlToken,
  signal?: AbortSignal,
) => {
  const { state } = pool.state();

  const poolId = pool.id();
  const connectionContext: SharedConnectionContext = {
    log: parentLog,
    poolId,
    query,
  };

  if (state === "ENDING") {
    throw new UnexpectedStateError(
      "Connection pool is being shut down. Cannot create a new connection.",
    );
  }

  if (state === "ENDED") {
    throw new UnexpectedStateError(
      "Connection pool has been shut down. Cannot create a new connection.",
    );
  }

  for (const interceptor of clientConfiguration.interceptors) {
    const beforePoolConnection = interceptor.beforePoolConnection;

    if (beforePoolConnection) {
      let maybeNewPool;

      if (clientConfiguration.tracing) {
        maybeNewPool = await tracer.startActiveSpan(
          "slonik.interceptor.beforePoolConnection",
          async (interceptorSpan) => {
            interceptorSpan.setAttribute("interceptor.name", interceptor.name);

            try {
              return await beforePoolConnection(connectionContext as BeforePoolConnectionContext);
            } catch (error) {
              interceptorSpan.recordException(error);
              interceptorSpan.setStatus({
                code: SpanStatusCode.ERROR,
                message: String(error),
              });

              throw error;
            } finally {
              interceptorSpan.end();
            }
          },
        );
      } else {
        maybeNewPool = await beforePoolConnection(connectionContext as BeforePoolConnectionContext);
      }

      if (maybeNewPool) {
        return await poolHandler(maybeNewPool);
      }
    }
  }

  const connection = await establishConnection(
    parentLog,
    pool,
    clientConfiguration.connectionRetryLimit,
    clientConfiguration.tracing,
    signal,
  );

  const { connectionId } = getPoolClientState(connection);

  return await raceError(connection, async () => {
    const connectionLog = parentLog.child({
      connectionId,
    });

    connectionContext.connectionId = connectionId;
    connectionContext.connectionType = connectionType;
    connectionContext.log = connectionLog;

    delete connectionContext.query;

    const boundConnection = bindPoolConnection(connectionLog, connection, clientConfiguration);

    try {
      for (const interceptor of clientConfiguration.interceptors) {
        if (interceptor.afterPoolConnection) {
          await interceptor.afterPoolConnection(
            connectionContext as AfterPoolConnectionContext,
            boundConnection,
          );
        }
      }
    } catch (error) {
      await connection.destroy();

      throw error;
    }

    const releaseConnection = async () => {
      try {
        for (const interceptor of clientConfiguration.interceptors) {
          if (interceptor.beforePoolConnectionRelease) {
            await interceptor.beforePoolConnectionRelease(
              connectionContext as BeforePoolConnectionReleaseContext,
              boundConnection,
            );
          }
        }
      } catch (error) {
        await connection.destroy();

        throw error;
      }

      destroyBoundConnection(boundConnection);

      try {
        await connection.release();
      } catch {
        await connection.destroy();
      }
    };

    let result;

    try {
      result = await connectionHandler(
        connectionLog,
        connection,
        boundConnection,
        clientConfiguration,
      );
    } catch (error) {
      // These errors describe the result of a query (e.g. a row that failed validation), or a query
      // that was cancelled using its signal, i.e. the connection is healthy (the cursor of a failed
      // stream is closed by the driver). A routine passed to `connect()` can leave the connection in
      // any state, though.
      if (
        connectionType !== "EXPLICIT" &&
        (error instanceof DataIntegrityError ||
          error instanceof SchemaValidationError ||
          (signal?.aborted && error instanceof StatementCancelledError))
      ) {
        releaseConnection().catch(() => {});
      } else {
        await connection.destroy();
      }

      throw error;
    }

    releaseConnection().catch(() => {});

    return result;
  });
};

export const createConnection = async (
  parentLog: Logger,
  pool: ConnectionPool,
  clientConfiguration: ClientConfiguration,
  connectionType: Connection,
  connectionHandler: ConnectionHandlerType,
  poolHandler: PoolHandlerType,
  query: null | QuerySqlToken = null,
  signal?: AbortSignal,
) => {
  try {
    return await createConnectionInternal(
      parentLog,
      pool,
      clientConfiguration,
      connectionType,
      connectionHandler,
      poolHandler,
      query,
      signal,
    );
  } catch (error) {
    // Errors that prevented the query from running, e.g. a failure to connect to the database.
    identifyFailedQuery(error, query?.sql);

    throw error;
  }
};
