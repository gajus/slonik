import { transaction } from "../connectionMethods/transaction.js";
import { createConnection } from "../factories/createConnection.js";
import type { ConnectionPool } from "../factories/createConnectionPool.js";
import { createStartTransactionStatement } from "../routines/createStartTransactionStatement.js";
import { getTransactionRetryLimit } from "../routines/getTransactionRetryLimit.js";
import type {
  ClientConfiguration,
  DatabasePool,
  DatabasePoolEventEmitter,
  Logger,
} from "../types.js";

export const bindPool = (
  events: DatabasePoolEventEmitter,
  parentLog: Logger,
  pool: ConnectionPool,
  clientConfiguration: ClientConfiguration,
): DatabasePool => {
  const boundPool = {
    any: (query, options) => {
      return createConnection(
        parentLog,
        pool,
        clientConfiguration,
        "IMPLICIT_QUERY",
        (connectionLog, connection, boundConnection) => {
          return boundConnection.any(query, options);
        },
        (newPool) => {
          return newPool.any(query, options);
        },
        query,
        options?.signal,
      );
    },
    anyFirst: (query, options) => {
      return createConnection(
        parentLog,
        pool,
        clientConfiguration,
        "IMPLICIT_QUERY",
        (connectionLog, connection, boundConnection) => {
          return boundConnection.anyFirst(query, options);
        },
        (newPool) => {
          return newPool.anyFirst(query, options);
        },
        query,
        options?.signal,
      );
    },
    configuration: clientConfiguration,
    connect: (connectionHandler) => {
      return createConnection(
        parentLog,
        pool,
        clientConfiguration,
        "EXPLICIT",
        (connectionLog, connection, boundConnection) => {
          return connectionHandler(boundConnection);
        },
        (newPool) => {
          return newPool.connect(connectionHandler);
        },
      );
    },
    end: async () => {
      await pool.end();
    },
    exists: (query, options) => {
      return createConnection(
        parentLog,
        pool,
        clientConfiguration,
        "IMPLICIT_QUERY",
        (connectionLog, connection, boundConnection) => {
          return boundConnection.exists(query, options);
        },
        (newPool) => {
          return newPool.exists(query, options);
        },
        query,
        options?.signal,
      );
    },
    many: (query, options) => {
      return createConnection(
        parentLog,
        pool,
        clientConfiguration,
        "IMPLICIT_QUERY",
        (connectionLog, connection, boundConnection) => {
          return boundConnection.many(query, options);
        },
        (newPool) => {
          return newPool.many(query, options);
        },
        query,
        options?.signal,
      );
    },
    manyFirst: (query, options) => {
      return createConnection(
        parentLog,
        pool,
        clientConfiguration,
        "IMPLICIT_QUERY",
        (connectionLog, connection, boundConnection) => {
          return boundConnection.manyFirst(query, options);
        },
        (newPool) => {
          return newPool.manyFirst(query, options);
        },
        query,
        options?.signal,
      );
    },
    maybeOne: (query, options) => {
      return createConnection(
        parentLog,
        pool,
        clientConfiguration,
        "IMPLICIT_QUERY",
        (connectionLog, connection, boundConnection) => {
          return boundConnection.maybeOne(query, options);
        },
        (newPool) => {
          return newPool.maybeOne(query, options);
        },
        query,
        options?.signal,
      );
    },
    maybeOneFirst: (query, options) => {
      return createConnection(
        parentLog,
        pool,
        clientConfiguration,
        "IMPLICIT_QUERY",
        (connectionLog, connection, boundConnection) => {
          return boundConnection.maybeOneFirst(query, options);
        },
        (newPool) => {
          return newPool.maybeOneFirst(query, options);
        },
        query,
        options?.signal,
      );
    },
    one: (query, options) => {
      return createConnection(
        parentLog,
        pool,
        clientConfiguration,
        "IMPLICIT_QUERY",
        (connectionLog, connection, boundConnection) => {
          return boundConnection.one(query, options);
        },
        (newPool) => {
          return newPool.one(query, options);
        },
        query,
        options?.signal,
      );
    },
    oneFirst: (query, options) => {
      return createConnection(
        parentLog,
        pool,
        clientConfiguration,
        "IMPLICIT_QUERY",
        (connectionLog, connection, boundConnection) => {
          return boundConnection.oneFirst(query, options);
        },
        (newPool) => {
          return newPool.oneFirst(query, options);
        },
        query,
        options?.signal,
      );
    },
    query: (query, options) => {
      return createConnection(
        parentLog,
        pool,
        clientConfiguration,
        "IMPLICIT_QUERY",
        (connectionLog, connection, boundConnection) => {
          return boundConnection.query(query, options);
        },
        (newPool) => {
          return newPool.query(query, options);
        },
        query,
        options?.signal,
      );
    },
    record: (query, options) => {
      return createConnection(
        parentLog,
        pool,
        clientConfiguration,
        "IMPLICIT_QUERY",
        (connectionLog, connection, boundConnection) => {
          return boundConnection.record(query, options);
        },
        (newPool) => {
          return newPool.record(query, options);
        },
        query,
        options?.signal,
      );
    },
    state: () => {
      return pool.state();
    },
    stream: (streamQuery, streamHandler, options) => {
      return createConnection(
        parentLog,
        pool,
        clientConfiguration,
        "IMPLICIT_QUERY",
        (connectionLog, connection, boundConnection) => {
          return boundConnection.stream(streamQuery, streamHandler, options);
        },
        (newPool) => {
          return newPool.stream(streamQuery, streamHandler, options);
        },
        streamQuery,
        options?.signal,
      );
    },
    [Symbol.asyncDispose]: async () => {
      await pool.end();
    },
    transaction: async (transactionHandler, options) => {
      // Rejects invalid options before a connection is acquired.
      const startStatement = createStartTransactionStatement(options);

      return await createConnection(
        parentLog,
        pool,
        clientConfiguration,
        "IMPLICIT_TRANSACTION",
        (connectionLog, connection) => {
          return transaction(
            connectionLog,
            connection,
            clientConfiguration,
            transactionHandler,
            startStatement,
            getTransactionRetryLimit(options),
          );
        },
        (newPool) => {
          return newPool.transaction(transactionHandler, options);
        },
      );
    },
    ...events,
  };

  Object.setPrototypeOf(boundPool, events);

  return boundPool;
};
