import { bindTransactionConnection } from "../binders/bindTransactionConnection.js";
import { TRANSACTION_ROLLBACK_ERROR_PREFIX } from "../constants.js";
import { transactionContext } from "../contexts/transactionContext.js";
import type { TransactionContext } from "../contexts/transactionContext.js";
import { createTransactionScope } from "../routines/createTransactionScope.js";
import { getPoolClientState } from "../state.js";
import type { DatabaseTransactionEventEmitter, InternalTransactionFunction } from "../types.js";
import { BackendTerminatedError, UnexpectedStateError } from "@slonik/errors";
import { generateUid } from "@slonik/utilities";
import EventEmitter from "node:events";
import { serializeError } from "serialize-error";

const execTransaction: InternalTransactionFunction = async (
  parentLog,
  connection,
  clientConfiguration,
  handler,
  startStatement,
  transactionRetryLimit,
  eventEmitter?: DatabaseTransactionEventEmitter,
  transactionId?: string,
) => {
  const poolClientState = getPoolClientState(connection);

  // The context created by `transaction` for this transaction.
  const context = transactionContext.getStore();

  if (!context) {
    throw new UnexpectedStateError("Transaction context is required for transaction execution.");
  }

  // The queries that were issued before the transaction, or at the same time, must not become a part of it. This does not
  // wait for streams and the queries that wait for them, because the transaction can be the consumer of a stream.
  do {
    await [...poolClientState.pendingQueries].at(-1);
  } while (poolClientState.pendingQueries.size > 0);

  await connection.query(startStatement);

  context.open = true;

  const { transactionDepth } = poolClientState;

  if (typeof transactionDepth !== "number") {
    throw new UnexpectedStateError(
      "Cannot execute transaction without knowing the transaction depth.",
    );
  }

  if (!eventEmitter || !transactionId) {
    throw new UnexpectedStateError(
      "Event emitter and transaction ID are required for transaction execution.",
    );
  }

  const scope = createTransactionScope(connection);

  poolClientState.transactionScope = scope;

  try {
    const result = await handler(
      bindTransactionConnection(
        parentLog,
        scope,
        clientConfiguration,
        transactionDepth,
        eventEmitter,
        transactionId,
      ),
    );

    // The handler can return before its queries end, e.g. because of a missing `await`.
    await scope.complete();

    if (poolClientState.terminated) {
      throw new BackendTerminatedError(poolClientState.terminated);
    }

    const { command } = await connection.query("COMMIT");

    // PostgreSQL does not report an error if it rolls back the transaction, because one of its queries failed.
    if (command === "ROLLBACK") {
      throw new UnexpectedStateError(
        "Cannot commit the transaction, because one of its queries failed. To recover from a failed query, run it in a nested transaction and catch the error of the nested transaction.",
        { cause: scope.getQueryError() },
      );
    }

    // Closed before emitting the event, so that listeners can use other connections.
    context.open = false;

    if (transactionDepth === 0) {
      scope.notify(() => {
        eventEmitter.emit("commit", {
          transactionDepth,
          transactionId,
        });
      });
    }

    return result;
  } catch (error) {
    await scope.abort();

    if (!poolClientState.terminated) {
      await connection.query("ROLLBACK");

      parentLog.error(
        {
          error: serializeError(error),
        },
        "rolling back transaction due to an error",
      );
    }

    // Closed before emitting the event, so that listeners can use other connections.
    // A retry opens the transaction again (see above).
    context.open = false;

    scope.notify(() => {
      eventEmitter.emit("rollback", {
        error: error as Error,
        transactionDepth,
        transactionId,
      });
    });

    throw error;
  }
};

type Awaited<T> = T extends PromiseLike<infer U> ? U : T;

const retryTransaction: InternalTransactionFunction = async (
  parentLog,
  connection,
  clientConfiguration,
  handler,
  startStatement,
  transactionRetryLimit,
  eventEmitter?: DatabaseTransactionEventEmitter,
  transactionId?: string,
) => {
  const poolClientState = getPoolClientState(connection);

  let remainingRetries = transactionRetryLimit ?? clientConfiguration.transactionRetryLimit;
  let attempt = 0;
  let result: Awaited<ReturnType<typeof handler>>;

  while (remainingRetries-- > 0) {
    attempt++;

    try {
      parentLog.trace(
        {
          attempt,
          transactionId: poolClientState.transactionId,
        },
        "retrying transaction",
      );

      // A nested transaction of the previous attempt can still be in progress.
      poolClientState.transactionDepth = 0;

      result = await execTransaction(
        parentLog,
        connection,
        clientConfiguration,
        handler,
        startStatement,
        transactionRetryLimit,
        eventEmitter,
        transactionId,
      );

      // If the attempt succeeded break out of the loop
      break;
    } catch (error) {
      if (
        typeof error.code === "string" &&
        error.code.startsWith(TRANSACTION_ROLLBACK_ERROR_PREFIX) &&
        remainingRetries > 0
      ) {
        continue;
      }

      throw error;
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  return result!;
};

export const transaction: InternalTransactionFunction = async (
  parentLog,
  connection,
  clientConfiguration,
  handler,
  startStatement,
  transactionRetryLimit,
) => {
  const transactionId = generateUid();
  const eventEmitter = new EventEmitter() as DatabaseTransactionEventEmitter;

  // Opened by `execTransaction` once the transaction starts.
  const context: TransactionContext = {
    open: false,
    transactionId,
  };

  return transactionContext.run(context, async () => {
    const poolClientState = getPoolClientState(connection);

    if (poolClientState.transactionDepth !== null) {
      throw new UnexpectedStateError(
        "Cannot use the same connection to start a new transaction before completing the last transaction.",
      );
    }

    poolClientState.transactionDepth = 0;
    poolClientState.transactionId = transactionId;

    const log = parentLog.child({
      transactionId: poolClientState.transactionId,
    });

    try {
      return await execTransaction(
        log,
        connection,
        clientConfiguration,
        handler,
        startStatement,
        transactionRetryLimit,
        eventEmitter,
        transactionId,
      );
    } catch (error) {
      const transactionRetryLimitToUse =
        transactionRetryLimit ?? clientConfiguration.transactionRetryLimit;

      const shouldRetry =
        typeof error.code === "string" &&
        error.code.startsWith(TRANSACTION_ROLLBACK_ERROR_PREFIX) &&
        transactionRetryLimitToUse > 0;

      if (shouldRetry) {
        return await retryTransaction(
          log,
          connection,
          clientConfiguration,
          handler,
          startStatement,
          transactionRetryLimit,
          eventEmitter,
          transactionId,
        );
      } else {
        throw error;
      }
    } finally {
      poolClientState.transactionDepth = null;
      poolClientState.transactionId = null;
      poolClientState.transactionScope = null;

      // In case the transaction ended without COMMIT or ROLLBACK, e.g. the connection was terminated.
      context.open = false;
    }
  });
};
