import type { ConnectionPoolClient } from "./factories/createConnectionPool.js";
import type { TransactionScope } from "./routines/createTransactionScope.js";
import { UnexpectedStateError } from "@slonik/errors";

export type PoolClientState = {
  activeQuery?: PromiseWithResolvers<null>;
  connectionId: string;
  /**
   * Runs the queries that are issued by the listeners of an event about the end of a transaction. Set only while such an
   * event is emitted.
   */
  listenerClient?: ConnectionPoolClient | null;
  /**
   * The queries that wait for their turn or are in progress. Does not include streams.
   */
  readonly pendingQueries: Set<Promise<null>>;
  poolId: string;
  terminated: Error | null;
  transactionDepth: null | number;
  transactionId: null | string;
  /**
   * The scope of the innermost transaction that is in progress.
   */
  transactionScope?: null | TransactionScope;
};

export const poolClientStateMap = new WeakMap<ConnectionPoolClient, PoolClientState>();

export const getPoolClientState = (poolClient: ConnectionPoolClient): PoolClientState => {
  const poolClientState = poolClientStateMap.get(poolClient);

  if (!poolClientState) {
    throw new UnexpectedStateError("Pool Client state is unavailable.");
  }

  return poolClientState;
};
