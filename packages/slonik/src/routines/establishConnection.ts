import type { ConnectionPool, ConnectionPoolClient } from "../factories/createConnectionPool.js";
import { poolClientStateMap } from "../state.js";
import type { Logger } from "../types.js";
import { SpanStatusCode, trace } from "@opentelemetry/api";
import {
  ConnectionError,
  QueueTimeoutError,
  StatementCancelledError,
  UnexpectedStateError,
} from "@slonik/errors";
import { generateUid } from "@slonik/utilities";
import { serializeError } from "serialize-error";

const tracer = trace.getTracer("slonik");

const acquireConnection = async (
  parentLog: Logger,
  pool: ConnectionPool,
  connectionRetryLimit: number,
  signal?: AbortSignal,
) => {
  let connection: ConnectionPoolClient;

  let remainingConnectionRetryLimit = connectionRetryLimit + 1;
  while (true) {
    remainingConnectionRetryLimit--;

    try {
      connection = await pool.acquire(signal);

      poolClientStateMap.set(connection, {
        activeStreamCount: 0,
        connectionId: generateUid(),
        pendingQueries: new Set(),
        poolId: pool.id(),
        terminated: null,
        transactionDepth: null,
        transactionId: null,
      });

      break;
    } catch (error) {
      if (error instanceof StatementCancelledError) {
        throw error;
      }

      parentLog.error(
        {
          error: serializeError(error),
          remainingConnectionRetryLimit,
        },
        "cannot establish connection",
      );

      // A retry would wait again, at the back of the queue.
      if (error instanceof QueueTimeoutError) {
        throw new QueueTimeoutError(error.message, {
          cause: error,
        });
      }

      if (remainingConnectionRetryLimit > 1) {
        parentLog.info("retrying connection");

        continue;
      } else {
        throw new ConnectionError(error.message, {
          cause: error,
        });
      }
    }
  }

  if (!connection) {
    throw new UnexpectedStateError("Connection handle is not present.");
  }

  return connection;
};

export const establishConnection = async (
  parentLog: Logger,
  pool: ConnectionPool,
  connectionRetryLimit: number,
  tracing: boolean = true,
  signal?: AbortSignal,
) => {
  if (!tracing) {
    return await acquireConnection(parentLog, pool, connectionRetryLimit, signal);
  }

  return await tracer.startActiveSpan("slonik.acquireConnection", async (span) => {
    try {
      return await acquireConnection(parentLog, pool, connectionRetryLimit, signal);
    } catch (error) {
      span.recordException(error);
      span.setStatus({
        code: SpanStatusCode.ERROR,
        message: String(error),
      });

      throw error;
    } finally {
      span.end();
    }
  });
};
