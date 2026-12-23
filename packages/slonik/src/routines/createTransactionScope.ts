import type { ConnectionPoolClient } from "../factories/createConnectionPool.js";
import { getPoolClientState, poolClientStateMap } from "../state.js";
import { UnexpectedStateError } from "@slonik/errors";
import { setImmediate } from "node:timers/promises";

export type TransactionScope = {
  /**
   * Prevents the queries that have not started from running, and waits for the query that is in progress.
   */
  readonly abort: () => Promise<void>;
  /**
   * Throws an error if the transaction (or its parent transaction) has ended.
   */
  readonly assertNotEnded: () => void;
  /**
   * Runs the queries of the transaction.
   */
  readonly client: ConnectionPoolClient;
  /**
   * Waits for the queries that have been issued, and prevents any further queries from running. Throws the error of the
   * first query that fails.
   */
  readonly complete: () => Promise<void>;
  /**
   * The client for a query that is issued now.
   */
  readonly getClient: () => ConnectionPoolClient;
  /**
   * The queries that have been issued, but have not been executed. Does not include streams and the queries that wait for
   * them.
   */
  readonly getPendingQueries: () => ReadonlyArray<Promise<void>>;
  /**
   * The error of the query that made PostgreSQL abort the transaction. Does not matter if a later query succeeded, i.e. if
   * the transaction recovered from the error by rolling back to a savepoint.
   */
  readonly getQueryError: () => Error | undefined;
  readonly hasEnded: () => boolean;
  /**
   * Emits an event about the end of the transaction. The queries that its listeners issue run after the transaction.
   */
  readonly notify: (emit: () => void) => void;
  /**
   * Makes the transaction wait for a query (or a nested transaction). Returns a function that must be called once the
   * query has been executed.
   */
  readonly registerQuery: () => (error?: Error) => void;
};

/**
 * Keeps the queries of a transaction inside of the transaction. The `connection` of a nested transaction is the client
 * of its parent transaction.
 *
 * Queries wait for each other, i.e. a transaction can end before all of its queries have started, e.g. because one of
 * the queries that were issued at the same time failed. If the rest of them ran after `ROLLBACK`, then PostgreSQL would
 * commit them, even though the transaction was rolled back.
 */
export const createTransactionScope = (
  connection: ConnectionPoolClient,
  parentScope?: TransactionScope,
): TransactionScope => {
  const poolClientState = getPoolClientState(connection);

  // Queries that have been issued, but have not been executed.
  const pendingQueries = new Set<Promise<void>>();

  // Streams that have been issued, but have not started, and the queries that wait for a stream.
  const pendingStreams = new Set<Promise<void>>();

  let ended = false;
  let queryError: Error | undefined;
  let runningQuery: null | Promise<unknown> = null;

  const hasEnded = () => {
    return ended || parentScope?.hasEnded() === true;
  };

  const assertNotEnded = () => {
    if (hasEnded()) {
      throw new UnexpectedStateError("Cannot run a query, because its transaction has ended.");
    }
  };

  const registerQuery = () => {
    assertNotEnded();

    const queries = poolClientState.activeStreamCount > 0 ? pendingStreams : pendingQueries;

    const { promise, reject, resolve } = Promise.withResolvers<void>();

    // The query reports its own error. It matters to the transaction only if the transaction waits for the query.
    // eslint-disable-next-line promise/prefer-await-to-then
    promise.catch(() => {});

    queries.add(promise);

    return (error?: Error) => {
      queries.delete(promise);

      if (error) {
        reject(error);
      } else {
        resolve();
      }
    };
  };

  const client: ConnectionPoolClient = {
    ...connection,
    query: async (sql, values, queryOptions) => {
      assertNotEnded();

      const query = connection.query(sql, values, queryOptions);

      runningQuery = query;

      try {
        const result = await query;

        queryError = undefined;

        return result;
      } catch (error) {
        // The queries that follow fail too, because the transaction is aborted.
        queryError ??= error;

        throw error;
      } finally {
        if (runningQuery === query) {
          runningQuery = null;
        }
      }
    },
    registerQuery,
    stream: (sql, values, streamOptions) => {
      assertNotEnded();

      const stream = connection.stream(sql, values, streamOptions);

      stream.once("error", (error) => {
        queryError ??= error;
      });

      return stream;
    },
  };

  poolClientStateMap.set(client, poolClientState);

  return {
    abort: async () => {
      ended = true;

      await Promise.allSettled([runningQuery]);
    },
    assertNotEnded,
    client,
    complete: async () => {
      while (pendingQueries.size > 0 || pendingStreams.size > 0) {
        await Promise.all([...pendingQueries, ...pendingStreams]);

        // Lets the code that waited for these queries issue the queries that follow.
        await setImmediate();
      }

      ended = true;
    },
    getClient: () => {
      // Listeners can use the connection of an attempt that failed, i.e. the event is not necessarily about this scope.
      return poolClientState.listenerClient ?? client;
    },
    getPendingQueries: () => {
      return [...pendingQueries];
    },
    getQueryError: () => {
      return queryError;
    },
    hasEnded,
    notify: (emit) => {
      poolClientState.listenerClient = connection;

      try {
        emit();
      } finally {
        poolClientState.listenerClient = null;
      }
    },
    registerQuery,
  };
};
