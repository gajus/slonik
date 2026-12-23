import { any } from "../connectionMethods/any.js";
import { anyFirst } from "../connectionMethods/anyFirst.js";
import { exists } from "../connectionMethods/exists.js";
import { many } from "../connectionMethods/many.js";
import { manyFirst } from "../connectionMethods/manyFirst.js";
import { maybeOne } from "../connectionMethods/maybeOne.js";
import { maybeOneFirst } from "../connectionMethods/maybeOneFirst.js";
import { one } from "../connectionMethods/one.js";
import { oneFirst } from "../connectionMethods/oneFirst.js";
import { query as queryMethod } from "../connectionMethods/query.js";
import { record } from "../connectionMethods/record.js";
import { stream } from "../connectionMethods/stream.js";
import { transaction } from "../connectionMethods/transaction.js";
import { transactionContext } from "../contexts/transactionContext.js";
import type { ConnectionPoolClient } from "../factories/createConnectionPool.js";
import { createStartTransactionStatement } from "../routines/createStartTransactionStatement.js";
import { getTransactionRetryLimit } from "../routines/getTransactionRetryLimit.js";
import { getPoolClientState } from "../state.js";
import type { ClientConfiguration, DatabasePoolConnection, Logger } from "../types.js";

class BoundPoolConnection {
  parentLog: Logger;
  poolClient: ConnectionPoolClient;
  clientConfiguration: ClientConfiguration;

  constructor(
    parentLog: Logger,
    poolClient: ConnectionPoolClient,
    clientConfiguration: ClientConfiguration,
  ) {
    this.parentLog = parentLog;
    this.poolClient = poolClient;
    this.clientConfiguration = clientConfiguration;
  }

  get connectionId() {
    return getPoolClientState(this.poolClient).connectionId;
  }

  private get connection() {
    const { transactionId, transactionScope } = getPoolClientState(this.poolClient);

    if (transactionScope) {
      const context = transactionContext.getStore();

      // A query that uses the connection inside of its transaction is a part of the transaction.
      if (context?.open && context.transactionId === transactionId) {
        return transactionScope.getClient();
      }
    }

    return this.poolClient;
  }

  any(slonikSql, options) {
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

  async transaction(handler, options) {
    return await transaction(
      this.parentLog,
      this.poolClient,
      this.clientConfiguration,
      handler,
      createStartTransactionStatement(options),
      getTransactionRetryLimit(options),
    );
  }
}

export const bindPoolConnection = (
  parentLog: Logger,
  connection: ConnectionPoolClient,
  clientConfiguration: ClientConfiguration,
): DatabasePoolConnection => {
  return new BoundPoolConnection(
    parentLog,
    connection,
    clientConfiguration,
  ) as unknown as DatabasePoolConnection;
};
