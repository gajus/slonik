import { bindTransactionConnection } from "../binders/bindTransactionConnection.js";
import { TRANSACTION_ROLLBACK_ERROR_PREFIX } from "../constants.js";
import { createTransactionScope } from "../routines/createTransactionScope.js";
import { getPoolClientState } from "../state.js";
import type {
  DatabaseTransactionEventEmitter,
  InternalNestedTransactionFunction,
} from "../types.js";
import { UnexpectedStateError } from "@slonik/errors";
import { generateUid } from "@slonik/utilities";
import { serializeError } from "serialize-error";

const execNestedTransaction: InternalNestedTransactionFunction = async (
  parentLog,
  parentScope,
  clientConfiguration,
  handler,
  newTransactionDepth,
  transactionRetryLimit,
  eventEmitter?: DatabaseTransactionEventEmitter,
  transactionId?: string,
) => {
  const { client: connection } = parentScope;

  const poolClientState = getPoolClientState(connection);

  await connection.query("SAVEPOINT slonik_savepoint_" + String(newTransactionDepth));

  if (!eventEmitter || !transactionId) {
    throw new UnexpectedStateError(
      "Event emitter and transaction ID are required for nested transaction execution.",
    );
  }

  eventEmitter.emit("savepoint", {
    transactionDepth: newTransactionDepth,
    transactionId,
  });

  const scope = createTransactionScope(connection, parentScope);

  // If this is a retry, then a nested transaction of the previous attempt can still be in progress.
  poolClientState.transactionDepth = newTransactionDepth;
  poolClientState.transactionScope = scope;

  try {
    const result = await handler(
      bindTransactionConnection(
        parentLog,
        scope,
        clientConfiguration,
        newTransactionDepth,
        eventEmitter,
        transactionId,
      ),
    );

    // The handler can return before its queries end, e.g. because of a missing `await`.
    await scope.complete();

    return result;
  } catch (error) {
    await scope.abort();

    // The parent transaction can end first, in which case it has rolled back the nested transaction too.
    if (parentScope.hasEnded()) {
      throw error;
    }

    await connection.query("ROLLBACK TO SAVEPOINT slonik_savepoint_" + String(newTransactionDepth));

    if (eventEmitter && transactionId) {
      scope.notify(() => {
        eventEmitter.emit("rollbackToSavepoint", {
          error: error as Error,
          transactionDepth: newTransactionDepth,
          transactionId,
        });
      });
    }

    parentLog.error(
      {
        error: serializeError(error),
      },
      "rolling back transaction due to an error",
    );

    throw error;
  }
};

type Awaited<T> = T extends PromiseLike<infer U> ? U : T;

const retryNestedTransaction: InternalNestedTransactionFunction = async (
  parentLog,
  parentScope,
  clientConfiguration,
  handler,
  transactionDepth,
  transactionRetryLimit,
  eventEmitter?: DatabaseTransactionEventEmitter,
  transactionId?: string,
) => {
  const poolClientState = getPoolClientState(parentScope.client);

  let remainingRetries = transactionRetryLimit ?? clientConfiguration.transactionRetryLimit;
  let attempt = 0;
  let result: Awaited<ReturnType<typeof handler>>;

  while (remainingRetries-- > 0) {
    attempt++;

    try {
      parentLog.trace(
        {
          attempt,
          parentTransactionId: poolClientState.transactionId,
        },
        "retrying nested transaction",
      );

      result = await execNestedTransaction(
        parentLog,
        parentScope,
        clientConfiguration,
        handler,
        transactionDepth,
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

export const nestedTransaction: InternalNestedTransactionFunction = async (
  parentLog,
  parentScope,
  clientConfiguration,
  handler,
  transactionDepth,
  transactionRetryLimit,
  eventEmitter?: DatabaseTransactionEventEmitter,
  transactionId?: string,
) => {
  const poolClientState = getPoolClientState(parentScope.client);

  const newTransactionDepth = transactionDepth + 1;

  const log = parentLog.child({
    transactionId: generateUid(),
  });

  const precedingQueries = parentScope.getPendingQueries();
  const endNestedTransaction = parentScope.registerQuery();

  try {
    poolClientState.transactionDepth = newTransactionDepth;

    // The queries that the parent transaction has issued must not become a part of the nested transaction. This does not
    // wait for streams and the queries that wait for them, because the nested transaction can be the consumer of a stream.
    if (precedingQueries.length > 0) {
      await Promise.allSettled(precedingQueries);
    }

    return await execNestedTransaction(
      log,
      parentScope,
      clientConfiguration,
      handler,
      newTransactionDepth,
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
      return await retryNestedTransaction(
        parentLog,
        parentScope,
        clientConfiguration,
        handler,
        newTransactionDepth,
        transactionRetryLimit,
        eventEmitter,
        transactionId,
      );
    } else {
      throw error;
    }
  } finally {
    endNestedTransaction();

    // If the parent transaction has ended, then the connection can be in another transaction.
    if (!parentScope.hasEnded()) {
      poolClientState.transactionDepth = newTransactionDepth - 1;
      poolClientState.transactionScope = parentScope;
    }
  }
};
