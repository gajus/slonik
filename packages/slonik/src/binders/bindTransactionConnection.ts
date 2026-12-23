import { any } from "../connectionMethods/any.js";
import { anyFirst } from "../connectionMethods/anyFirst.js";
import { exists } from "../connectionMethods/exists.js";
import { many } from "../connectionMethods/many.js";
import { manyFirst } from "../connectionMethods/manyFirst.js";
import { maybeOne } from "../connectionMethods/maybeOne.js";
import { maybeOneFirst } from "../connectionMethods/maybeOneFirst.js";
import { nestedTransaction } from "../connectionMethods/nestedTransaction.js";
import { one } from "../connectionMethods/one.js";
import { oneFirst } from "../connectionMethods/oneFirst.js";
import { query as queryMethod } from "../connectionMethods/query.js";
import { record } from "../connectionMethods/record.js";
import { stream } from "../connectionMethods/stream.js";
import type { TransactionScope } from "../routines/createTransactionScope.js";
import { getTransactionRetryLimit } from "../routines/getTransactionRetryLimit.js";
import { getPoolClientState } from "../state.js";
import type { PoolClientState } from "../state.js";
import type {
  ClientConfiguration,
  DatabaseTransactionConnection,
  DatabaseTransactionEventEmitter,
  Logger,
} from "../types.js";
import { InvalidInputError } from "@slonik/errors";

class BoundTransactionConnection {
  parentLog: Logger;
  scope: TransactionScope;
  clientConfiguration: ClientConfiguration;
  transactionDepth: number;
  eventEmitter: DatabaseTransactionEventEmitter;
  transactionId: string;
  private poolClientState: PoolClientState;

  constructor(
    parentLog: Logger,
    scope: TransactionScope,
    clientConfiguration: ClientConfiguration,
    transactionDepth: number,
    eventEmitter: DatabaseTransactionEventEmitter,
    transactionId: string,
    poolClientState: PoolClientState,
  ) {
    this.parentLog = parentLog;
    this.scope = scope;
    this.clientConfiguration = clientConfiguration;
    this.transactionDepth = transactionDepth;
    this.eventEmitter = eventEmitter;
    this.transactionId = transactionId;
    this.poolClientState = poolClientState;
  }

  get connectionId() {
    return this.poolClientState.connectionId;
  }

  private get connection() {
    return this.scope.getClient();
  }

  private assertTransactionDepth() {
    if (this.transactionDepth !== this.poolClientState.transactionDepth) {
      this.scope.assertNotEnded();

      throw new Error("Cannot run a query using parent transaction.");
    }
  }

  any(slonikSql, options) {
    this.assertTransactionDepth();
    return any(
      this.parentLog,
      this.connection,
      this.clientConfiguration,
      slonikSql,
      undefined,
      options,
    );
  }

  anyFirst(slonikSql, options) {
    this.assertTransactionDepth();
    return anyFirst(
      this.parentLog,
      this.connection,
      this.clientConfiguration,
      slonikSql,
      undefined,
      options,
    );
  }

  exists(slonikSql, options) {
    this.assertTransactionDepth();
    return exists(
      this.parentLog,
      this.connection,
      this.clientConfiguration,
      slonikSql,
      undefined,
      options,
    );
  }

  many(slonikSql, options) {
    this.assertTransactionDepth();
    return many(
      this.parentLog,
      this.connection,
      this.clientConfiguration,
      slonikSql,
      undefined,
      options,
    );
  }

  manyFirst(slonikSql, options) {
    this.assertTransactionDepth();
    return manyFirst(
      this.parentLog,
      this.connection,
      this.clientConfiguration,
      slonikSql,
      undefined,
      options,
    );
  }

  maybeOne(slonikSql, options) {
    this.assertTransactionDepth();
    return maybeOne(
      this.parentLog,
      this.connection,
      this.clientConfiguration,
      slonikSql,
      undefined,
      options,
    );
  }

  maybeOneFirst(slonikSql, options) {
    this.assertTransactionDepth();
    return maybeOneFirst(
      this.parentLog,
      this.connection,
      this.clientConfiguration,
      slonikSql,
      undefined,
      options,
    );
  }

  one(slonikSql, options) {
    this.assertTransactionDepth();
    return one(
      this.parentLog,
      this.connection,
      this.clientConfiguration,
      slonikSql,
      undefined,
      options,
    );
  }

  oneFirst(slonikSql, options) {
    this.assertTransactionDepth();
    return oneFirst(
      this.parentLog,
      this.connection,
      this.clientConfiguration,
      slonikSql,
      undefined,
      options,
    );
  }

  query(slonikSql, options) {
    this.assertTransactionDepth();
    return queryMethod(
      this.parentLog,
      this.connection,
      this.clientConfiguration,
      slonikSql,
      undefined,
      options,
    );
  }

  record(slonikSql, options) {
    this.assertTransactionDepth();
    return record(
      this.parentLog,
      this.connection,
      this.clientConfiguration,
      slonikSql,
      undefined,
      options,
    );
  }

  stream(slonikSql, streamHandler, options) {
    this.assertTransactionDepth();
    return stream(
      this.parentLog,
      this.connection,
      this.clientConfiguration,
      slonikSql,
      streamHandler,
      undefined,
      options,
    );
  }

  transaction(handler, options) {
    this.assertTransactionDepth();

    if (options?.isolationLevel !== undefined || options?.readOnly !== undefined) {
      return Promise.reject(
        new InvalidInputError(
          "isolationLevel and readOnly are not supported by nested transactions. A nested transaction uses the modes of its parent transaction.",
        ),
      );
    }

    return nestedTransaction(
      this.parentLog,
      this.scope,
      this.clientConfiguration,
      handler,
      this.transactionDepth,
      getTransactionRetryLimit(options),
      this.eventEmitter,
      this.transactionId,
    );
  }

  addListener(event, listener) {
    return this.eventEmitter.addListener(event, listener);
  }
  emit(event, ...args) {
    return this.eventEmitter.emit(event, ...args);
  }
  eventNames() {
    return this.eventEmitter.eventNames();
  }
  getMaxListeners() {
    return this.eventEmitter.getMaxListeners();
  }
  listenerCount(event) {
    return this.eventEmitter.listenerCount(event);
  }
  listeners(event) {
    return this.eventEmitter.listeners(event);
  }
  off(event, listener) {
    return this.eventEmitter.off(event, listener);
  }
  on(event, listener) {
    return this.eventEmitter.on(event, listener);
  }
  once(event, listener) {
    return this.eventEmitter.once(event, listener);
  }
  prependListener(event, listener) {
    return this.eventEmitter.prependListener(event, listener);
  }
  prependOnceListener(event, listener) {
    return this.eventEmitter.prependOnceListener(event, listener);
  }
  rawListeners(event) {
    return this.eventEmitter.rawListeners(event);
  }
  removeAllListeners(event?) {
    return this.eventEmitter.removeAllListeners(event);
  }
  removeListener(event, listener) {
    return this.eventEmitter.removeListener(event, listener);
  }
  setMaxListeners(n) {
    return this.eventEmitter.setMaxListeners(n);
  }
}

export const bindTransactionConnection = (
  parentLog: Logger,
  scope: TransactionScope,
  clientConfiguration: ClientConfiguration,
  transactionDepth: number,
  eventEmitter: DatabaseTransactionEventEmitter,
  transactionId: string,
): DatabaseTransactionConnection => {
  const poolClientState = getPoolClientState(scope.client);

  return new BoundTransactionConnection(
    parentLog,
    scope,
    clientConfiguration,
    transactionDepth,
    eventEmitter,
    transactionId,
    poolClientState,
  ) as unknown as DatabaseTransactionConnection;
};
