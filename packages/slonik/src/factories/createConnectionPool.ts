/* eslint-disable promise/prefer-await-to-then */

import { Logger } from "../Logger.js";
import { waitUnlessCancelled } from "../routines/waitUnlessCancelled.js";
import type { DatabasePoolEventEmitter } from "../types.js";
import type { Span } from "@opentelemetry/api";
import { SpanStatusCode, trace } from "@opentelemetry/api";
import type {
  Driver,
  DriverClientEventEmitter,
  DriverClientState,
  DriverQueryOptions,
  DriverQueryResult,
  DriverStream,
  DriverStreamOptions,
  DriverStreamResult,
} from "@slonik/driver";
import { QueueTimeoutError, StatementCancelledError, UnexpectedStateError } from "@slonik/errors";
import { generateUid } from "@slonik/utilities";
import { setTimeout as delay } from "node:timers/promises";
import { serializeError } from "serialize-error";

const tracer = trace.getTracer("pg-slonik-connection-pool");

const logger = Logger.child({
  namespace: "createConnectionPool",
});

export type ConnectionPool = {
  /**
   * Stops waiting for a connection when the signal is aborted.
   */
  acquire: (signal?: AbortSignal) => Promise<ConnectionPoolClient>;
  end: () => Promise<void>;
  id: () => string;
  state: () => ConnectionPoolState;
  warmup: () => Promise<void>;
};

export type ConnectionPoolClient = {
  acquire: () => void;
  destroy: () => Promise<void>;
  events: DatabasePoolEventEmitter;
  id: () => string;
  off: DriverClientEventEmitter["off"];
  on: DriverClientEventEmitter["on"];
  query: (
    query: string,
    values?: unknown[],
    queryOptions?: DriverQueryOptions,
  ) => Promise<DriverQueryResult>;
  /**
   * Must be called when a query is issued, i.e. before the query waits for its turn. Returns a function that must be
   * called once the query has been executed. Only transactions keep track of their queries.
   */
  registerQuery?: (isStream: boolean) => (error?: Error) => void;
  release: () => Promise<void>;
  removeListener: DriverClientEventEmitter["removeListener"];
  state: () => DriverClientState;
  stream: (
    query: string,
    values?: unknown[],
    streamOptions?: DriverStreamOptions,
  ) => DriverStream<DriverStreamResult>;
};

type ConnectionMetadata = {
  createdAt: number;
  // Per-connection jittered max age to prevent thundering herd when many
  // connections are created at the same time (e.g. minimumPoolSize at startup).
  // Without jitter, all connections hit maximumConnectionAge simultaneously,
  // triggering mass recycling that can exhaust the pool.
  effectiveMaxAge: number;
  idleTimer?: ReturnType<typeof setTimeout>;
};

/**
 * @property {number} acquiredConnections - The number of connections that are currently acquired.
 */
type ConnectionPoolState = {
  acquiredConnections: number;
  idleConnections: number;
  pendingConnections: number;
  pendingDestroyConnections: number;
  pendingReleaseConnections: number;
  state: ConnectionPoolStateName;
  waitingClients: number;
};

type ConnectionPoolStateName = "ACTIVE" | "ENDED" | "ENDING";

type WaitingClient = {
  deferred: PromiseWithResolvers<ConnectionPoolClient>;
};

export const createConnectionPool = ({
  driver,
  events,
  idleTimeout,
  maximumConnectionAge,
  maximumPoolSize,
  minimumPoolSize,
  poolName,
  queueTimeout,
  tracing = true,
}: {
  driver: Driver;
  events: DatabasePoolEventEmitter;
  /**
   * Idle timeout in milliseconds. Use Number.POSITIVE_INFINITY to disable.
   */
  idleTimeout: number;
  /**
   * The maximum age of a connection in milliseconds.
   * After this age, the connection will be destroyed.
   * Use Number.POSITIVE_INFINITY to disable.
   */
  maximumConnectionAge: number;
  maximumPoolSize: number;
  minimumPoolSize: number;
  poolName?: string;
  /**
   * How long (in milliseconds) a client waits in the queue for a connection when the pool is full.
   * Use Number.POSITIVE_INFINITY to disable.
   */
  queueTimeout: number;
  tracing?: boolean;
}): ConnectionPool => {
  // See test "waits for all connections to be established before attempting to terminate the pool"
  // for explanation of why `pendingConnections` is needed.
  const pendingConnections = new Set<Promise<ConnectionPoolClient>>();

  const connections = new Set<ConnectionPoolClient>();

  // Track metadata for each connection
  const connectionMetadata = new WeakMap<ConnectionPoolClient, ConnectionMetadata>();

  const waitingClients: WaitingClient[] = [];

  // O(1) idle connection queue - connections are added when released, removed when acquired
  // This avoids O(n) linear search through all connections on every acquire
  // Using both a queue (for FIFO ordering) and a Set (for O(1) membership checks)
  const idleConnectionsQueue: ConnectionPoolClient[] = [];
  const idleConnectionsSet = new Set<ConnectionPoolClient>();

  const id = generateUid();

  let isEnding = false;
  let isEnded = false;

  let poolEndPromise: null | Promise<void> = null;

  // Count connections that are usable (not being destroyed). Connections in
  // PENDING_DESTROY may never complete destruction (e.g. broken TCP), so they
  // must not count toward maximumPoolSize — otherwise the pool considers itself
  // full and cannot create replacements, starving all waiting clients.
  const activeConnectionCount = () => {
    let count = 0;

    for (const connection of connections) {
      if (connection.state() !== "PENDING_DESTROY") {
        count++;
      }
    }

    return count;
  };

  // When a connection fails to be created and the pool has no usable
  // connections and no pending connections, all waiting clients are orphaned —
  // no onRelease or onDestroy event will ever fire to serve them. Reject
  // them immediately so callers can retry through normal error handling.
  // This also covers the case where all connections are stuck in
  // PENDING_DESTROY (e.g. database became unreachable).
  const drainWaitingClientsOnConnectionFailure = (originalError: unknown) => {
    if (
      activeConnectionCount() === 0 &&
      pendingConnections.size === 0 &&
      waitingClients.length > 0 &&
      !isEnding &&
      !isEnded
    ) {
      const error =
        originalError instanceof Error ? originalError : new Error(String(originalError));

      logger.warn(
        {
          waitingClients: waitingClients.length,
        },
        "pool has no connections and no pending connections; rejecting all waiting clients",
      );

      while (waitingClients.length > 0) {
        const orphanedClient = waitingClients.shift();
        if (orphanedClient) {
          orphanedClient.deferred.reject(error);
        }
      }
    }
  };

  const clearIdleTimer = (connection: ConnectionPoolClient) => {
    const metadata = connectionMetadata.get(connection);

    if (metadata?.idleTimer) {
      clearTimeout(metadata.idleTimer);

      metadata.idleTimer = undefined;
    }
  };

  const setIdleTimer = (connection: ConnectionPoolClient) => {
    if (!Number.isFinite(idleTimeout) || connections.size <= minimumPoolSize) {
      return;
    }

    const metadata = connectionMetadata.get(connection);

    if (!metadata) {
      return;
    }

    clearIdleTimer(connection);

    metadata.idleTimer = setTimeout(async () => {
      if (connection.state() === "IDLE" && connections.size > minimumPoolSize) {
        logger.debug(
          {
            connectionId: connection.id(),
            idleTimeout,
          },
          "destroying idle connection due to idle timeout",
        );

        try {
          await connection.destroy();
        } catch (error) {
          logger.error(
            {
              connectionId: connection.id(),
              error: serializeError(error),
            },
            "error destroying idle connection",
          );
        }
      }
    }, idleTimeout);

    metadata.idleTimer.unref?.();
  };

  const isConnectionTooOld = (connection: ConnectionPoolClient): boolean => {
    const metadata = connectionMetadata.get(connection);

    if (!metadata) {
      return false;
    }

    const age = Date.now() - metadata.createdAt;

    return age > metadata.effectiveMaxAge;
  };

  const addConnection = async (span?: Span) => {
    const pendingConnection = driver
      .createClient()

      .then((resolvedConnection) => {
        return {
          ...resolvedConnection,
          events,
        };
      });

    pendingConnections.add(pendingConnection);

    const connection = await pendingConnection.catch((error) => {
      pendingConnections.delete(pendingConnection);

      throw error;
    });

    // Apply ±10% jitter to maximumConnectionAge so connections created at the
    // same time (e.g. minimumPoolSize at startup) don't all expire together.
    // For a 60-minute max age, this spreads recycling over a ~12-minute window.
    // When maximumConnectionAge is Infinity (disabled), jitter preserves it.
    const effectiveMaxAge = maximumConnectionAge * (0.9 + Math.random() * 0.2);

    connectionMetadata.set(connection, {
      createdAt: Date.now(),
      effectiveMaxAge,
    });

    const onRelease = () => {
      if (connection.state() !== "IDLE") {
        return;
      }

      if (isConnectionTooOld(connection)) {
        logger.debug(
          {
            connectionId: connection.id(),
            maxAge: maximumConnectionAge,
          },
          "destroying connection due to maximum age",
        );

        connection.destroy().catch((error) => {
          logger.error(
            {
              connectionId: connection.id(),
              error: serializeError(error),
            },
            "error destroying old connection",
          );
        });

        return;
      }

      // Don't assign connections to waiting clients if pool is ending
      if (isEnding || isEnded) {
        return;
      }

      const waitingClient = waitingClients.shift();

      if (!waitingClient) {
        // Add to idle queue for O(1) lookup on next acquire
        idleConnectionsQueue.push(connection);
        idleConnectionsSet.add(connection);
        // Set idle timer when connection becomes idle with no waiting clients
        setIdleTimer(connection);
        return;
      }

      // Clear idle timer when connection is being reused
      clearIdleTimer(connection);
      connection.acquire();

      waitingClient.deferred.resolve(connection);
    };

    connection.on("release", onRelease);

    const onDestroy = () => {
      // Clear idle timer when connection is destroyed
      clearIdleTimer(connection);

      connection.removeListener("release", onRelease);
      connection.removeListener("destroy", onDestroy);

      connectionMetadata.delete(connection);

      // Remove from idle queue if present - O(1) operation with Set
      idleConnectionsSet.delete(connection);
      // Note: We don't remove from idleConnectionsQueue array to avoid O(n) indexOf/splice
      // The queue will be cleaned naturally during acquire when we check Set membership

      // O(1) removal from connections Set
      if (!connections.delete(connection)) {
        throw new UnexpectedStateError("Unable to find connection in `connections` Set to remove.");
      }

      // Don't try to fulfill waiting clients if pool is ending
      if (!isEnding && !isEnded) {
        // Try to serve waiting clients by creating new connections or using existing idle ones
        // This is more efficient than recursively calling acquire()
        let createdConnectionForWaitingClient = false;

        // Match all available idle connections to waiting clients
        while (waitingClients.length > 0) {
          let idleConnectionToServe: ConnectionPoolClient | undefined;
          while (idleConnectionsQueue.length > 0) {
            const candidate = idleConnectionsQueue.shift();
            if (candidate && idleConnectionsSet.has(candidate)) {
              idleConnectionToServe = candidate;
              idleConnectionsSet.delete(candidate);
              break;
            }
          }

          if (idleConnectionToServe) {
            const waitingClient = waitingClients.shift();
            if (waitingClient) {
              clearIdleTimer(idleConnectionToServe);
              idleConnectionToServe.acquire();
              waitingClient.deferred.resolve(idleConnectionToServe);
            } else {
              // Put it back if no waiting client (race condition)
              idleConnectionsQueue.unshift(idleConnectionToServe);
              idleConnectionsSet.add(idleConnectionToServe);
            }
          } else if (pendingConnections.size + activeConnectionCount() < maximumPoolSize) {
            // Create a new connection for the waiting client
            const waitingClient = waitingClients.shift();
            if (waitingClient) {
              createdConnectionForWaitingClient = true;
              addConnection().then(
                (newConnection) => {
                  newConnection.acquire();
                  waitingClient.deferred.resolve(newConnection);
                },
                (error) => {
                  waitingClient.deferred.reject(error);
                  drainWaitingClientsOnConnectionFailure(error);
                },
              );
            }
            // Only create one connection at a time to avoid overshooting pool size

            break;
          } else {
            // Pool is at capacity and no idle connections available
            break;
          }
        }

        // If we're below the minimum pool size, add a new connection.
        // Don't create if we just created one for a waiting client (it will satisfy minimumPoolSize).
        // If there are waiting clients, create for them instead of an idle connection.
        // Connections that are being established count toward the minimum, otherwise the pool
        // exceeds maximumPoolSize once they are established.
        if (
          !createdConnectionForWaitingClient &&
          pendingConnections.size + activeConnectionCount() < minimumPoolSize
        ) {
          addConnection().then(
            (newConnection) => {
              // Check for waiting clients at resolution time, not at creation time,
              // because new clients may have queued while the connection was being created.
              const waitingClient = waitingClients.shift();
              if (waitingClient) {
                newConnection.acquire();
                waitingClient.deferred.resolve(newConnection);
              } else {
                // No waiting client — add to idle queue so acquire() can find it
                idleConnectionsQueue.push(newConnection);
                idleConnectionsSet.add(newConnection);
                setIdleTimer(newConnection);
              }
            },
            (error) => {
              logger.error(
                {
                  error: serializeError(error),
                },
                "error while adding a new connection to satisfy the minimum pool size",
              );
              drainWaitingClientsOnConnectionFailure(error);
            },
          );
        }
      }
    };

    connection.on("destroy", onDestroy);

    connections.add(connection);

    pendingConnections.delete(pendingConnection);

    if (span) {
      span.setAttribute("slonik.connection.id", connection.id());
      span.setAttribute("method", "acquire:add-connection");
      span.setStatus({ code: SpanStatusCode.OK });
    }

    return connection;
  };

  const endPool = async () => {
    // Clear all idle timers first
    for (const connection of connections) {
      clearIdleTimer(connection);
    }

    // Clear idle queue
    idleConnectionsQueue.length = 0;
    idleConnectionsSet.clear();

    // Waiting clients are already rejected in end() method

    try {
      await Promise.all(Array.from(pendingConnections));
    } catch (error) {
      logger.error(
        {
          error: serializeError(error),
        },
        "error in pool termination sequence while waiting for pending connections to be established",
      );
    }

    // This is needed to ensure that all pending connections were assigned a waiting client.
    await delay(0);

    // Make a copy of `connections` Set as items are removed from it during the map iteration.
    await Promise.all([...connections].map((connection) => connection.destroy()));

    // Mark as ended after cleanup
    isEnded = true;
  };

  const acquireConnection = async (span?: Span, signal?: AbortSignal) => {
    if (isEnded) {
      throw new UnexpectedStateError("Connection pool has ended.");
    }

    if (isEnding) {
      throw new UnexpectedStateError("Connection pool is being terminated.");
    }

    // O(1) lookup: Try to get an idle connection from the queue
    // We iterate through the queue to skip old/destroyed connections, but typically this is just 1-2 iterations
    let idleConnection: ConnectionPoolClient | undefined;

    while (idleConnectionsQueue.length > 0) {
      const connection = idleConnectionsQueue.shift();

      if (!connection) {
        break;
      }

      // Check if connection is still in the Set (not destroyed)
      if (!idleConnectionsSet.has(connection)) {
        // Connection was destroyed, skip it
        continue;
      }

      // Remove from Set now that we're taking it from the queue
      idleConnectionsSet.delete(connection);

      // Double-check state (should always be IDLE, but defensive programming)
      if (connection.state() !== "IDLE") {
        logger.warn(
          {
            connectionId: connection.id(),
            state: connection.state(),
          },
          "connection in idle queue is not in IDLE state",
        );
        continue;
      }

      clearIdleTimer(connection);

      if (isConnectionTooOld(connection)) {
        logger.debug(
          {
            connectionId: connection.id(),
            maxAge: maximumConnectionAge,
          },
          "destroying old connection from idle queue",
        );

        // Destroy asynchronously, don't block acquire
        connection.destroy().catch((error) => {
          logger.error(
            {
              connectionId: connection.id(),
              error: serializeError(error),
            },
            "error destroying old connection during acquire",
          );
        });

        continue;
      }

      // Connection is valid and not too old
      try {
        connection.acquire();
        idleConnection = connection;
        break;
      } catch (error) {
        logger.error(
          {
            connectionId: connection.id(),
            error: serializeError(error),
          },
          "error acquiring connection from idle queue",
        );
        // Try next connection
        continue;
      }
    }

    if (idleConnection) {
      if (span) {
        span.setAttribute("slonik.connection.id", idleConnection.id());
        span.setAttribute("method", "acquire:reuse-idle");
        span.setStatus({ code: SpanStatusCode.OK });
      }

      return idleConnection;
    }

    // A connection that is being destroyed has already been removed from the pool's count (see `activeConnectionCount`),
    // and any replacement that its destruction started is counted as pending.
    if (pendingConnections.size + activeConnectionCount() < maximumPoolSize) {
      const newConnection = await addConnection(span).catch((error) => {
        // Clients that were queued while this connection was being established are served only
        // when a connection is released or destroyed. Without one, they would wait forever.
        drainWaitingClientsOnConnectionFailure(error);

        throw error;
      });

      newConnection.acquire();

      if (span) {
        span.setAttribute("slonik.connection.id", newConnection.id());
        span.setAttribute("method", "acquire:add-connection");
        span.setStatus({ code: SpanStatusCode.OK });
      }

      return newConnection;
    }

    if (isEnding || isEnded) {
      throw new UnexpectedStateError("Connection pool is being terminated.");
    }

    const deferred = Promise.withResolvers<ConnectionPoolClient>();

    const waitingClient: WaitingClient = {
      deferred,
    };

    waitingClients.push(waitingClient);

    const leaveQueue = () => {
      const waitingClientIndex = waitingClients.indexOf(waitingClient);

      // A client that has left the queue has been given a connection, or a new connection is being created for it.
      if (waitingClientIndex === -1) {
        return false;
      }

      // Removing the client from the queue ensures that a connection released later goes to the next client.
      waitingClients.splice(waitingClientIndex, 1);

      return true;
    };

    if (signal) {
      const onAbort = () => {
        if (leaveQueue()) {
          deferred.reject(new StatementCancelledError(signal.reason));
        }
      };

      signal.addEventListener("abort", onAbort);

      const removeAbortListener = () => {
        signal.removeEventListener("abort", onAbort);
      };

      deferred.promise.then(removeAbortListener, removeAbortListener);
    }

    if (Number.isFinite(queueTimeout)) {
      const queueTimeoutTimer = setTimeout(() => {
        if (!leaveQueue()) {
          return;
        }

        // A connection that is being destroyed no longer counts toward maximumPoolSize, but the queue is served
        // only once the connection has been destroyed (e.g. after its active query ends). Until then, the pool
        // can have capacity for the client.
        if (pendingConnections.size + activeConnectionCount() < maximumPoolSize) {
          addConnection().then(
            (newConnection) => {
              newConnection.acquire();
              deferred.resolve(newConnection);
            },
            (error) => {
              deferred.reject(error);
              drainWaitingClientsOnConnectionFailure(error);
            },
          );

          return;
        }

        deferred.reject(
          new QueueTimeoutError(
            `Connection pool is full and no connection became available within ${queueTimeout} ms.`,
          ),
        );
      }, queueTimeout);

      const clearQueueTimeoutTimer = () => {
        clearTimeout(queueTimeoutTimer);
      };

      deferred.promise.then(clearQueueTimeoutTimer, clearQueueTimeoutTimer);
    }

    const queuedAt = process.hrtime.bigint();

    logger.warn(
      {
        connections: connections.size,
        idleConnections: idleConnectionsSet.size,
        maximumPoolSize,
        minimumPoolSize,
        pendingConnections: pendingConnections.size,
        poolId: id,
        poolName,
        waitingClients: waitingClients.length,
      },
      `connection pool full; client has been queued`,
    );

    return deferred.promise.then(
      (connection) => {
        logger.debug(
          {
            connectionId: connection.id(),
            duration: Number(process.hrtime.bigint() - queuedAt) / 1e6,
          },
          "connection has been acquired from the queue",
        );

        if (span) {
          span.setAttribute("queuedMs", Number(process.hrtime.bigint() - queuedAt) / 1e6);
          span.setAttribute("slonik.connection.id", connection.id());
          span.setAttribute("method", "acquire:queued");
          span.setStatus({ code: SpanStatusCode.OK });
        }

        return connection;
      },
      (error: unknown) => {
        if (span) {
          span.setAttribute("queuedMs", Number(process.hrtime.bigint() - queuedAt) / 1e6);
          span.setAttribute("method", "acquire:queued");
        }

        throw error;
      },
    );
  };

  const acquireConnectionUnlessCancelled = async (signal: AbortSignal, span?: Span) => {
    if (signal.aborted) {
      throw new StatementCancelledError(signal.reason);
    }

    const connectionPromise = acquireConnection(span, signal);

    try {
      return await waitUnlessCancelled(connectionPromise, signal);
    } catch (error) {
      // The pool still provides the connection if it was being established for this client.
      connectionPromise
        .then(
          async (connection) => {
            await connection.release();
          },
          () => {
            // The error has been thrown, or the client has left the queue.
          },
        )
        .catch((releaseError) => {
          logger.warn(
            {
              error: serializeError(releaseError),
            },
            "error releasing a connection that is no longer needed",
          );
        });

      throw error;
    }
  };

  const acquire = async (signal?: AbortSignal) => {
    if (!tracing) {
      return signal ? acquireConnectionUnlessCancelled(signal) : acquireConnection();
    }

    return tracer.startActiveSpan("slonik.connection.acquire", async (span) => {
      try {
        span.setAttribute("slonik.pool.id", id);
        if (poolName) {
          span.setAttribute("slonik.pool.name", poolName);
        }
        span.setAttribute("slonik.pool.connections.total", connections.size);
        span.setAttribute("slonik.pool.connections.pending", pendingConnections.size);
        span.setAttribute("slonik.pool.waitingClients", waitingClients.length);
        span.setAttribute("slonik.pool.maximumSize", maximumPoolSize);

        return await (signal
          ? acquireConnectionUnlessCancelled(signal, span)
          : acquireConnection(span));
      } catch (error) {
        span.recordException(error);
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: error instanceof Error ? error.message : String(error),
        });

        throw error;
      } finally {
        span.end();
      }
    });
  };

  const warmup = async () => {
    if (minimumPoolSize <= 0 || isEnding || isEnded) {
      return;
    }

    const warmupPromises: Array<Promise<void>> = [];

    for (let index = 0; index < minimumPoolSize; index++) {
      warmupPromises.push(
        addConnection().then((connection) => {
          idleConnectionsQueue.push(connection);
          idleConnectionsSet.add(connection);
          setIdleTimer(connection);
        }),
      );
    }

    await Promise.all(warmupPromises);
  };

  return {
    acquire,
    end: async () => {
      isEnding = true;

      while (waitingClients.length > 0) {
        const waitingClient = waitingClients.shift();
        if (waitingClient) {
          waitingClient.deferred.reject(new Error("Connection pool is being terminated."));
        }
      }

      if (poolEndPromise) {
        return poolEndPromise;
      }

      poolEndPromise = endPool();

      return poolEndPromise;
    },
    id: () => {
      return id;
    },
    state: () => {
      const state: ConnectionPoolState = {
        acquiredConnections: 0,
        idleConnections: 0,
        pendingConnections: pendingConnections.size,
        pendingDestroyConnections: 0,
        pendingReleaseConnections: 0,
        state: isEnded ? "ENDED" : isEnding ? "ENDING" : "ACTIVE",
        waitingClients: waitingClients.length,
      };

      for (const connection of connections) {
        const connState = connection.state();

        switch (connState) {
          case "ACQUIRED":
            state.acquiredConnections++;
            break;
          case "IDLE":
            state.idleConnections++;
            break;
          case "PENDING_DESTROY":
            state.pendingDestroyConnections++;
            break;
          case "PENDING_RELEASE":
            state.pendingReleaseConnections++;
            break;
        }
      }

      return state;
    },
    warmup,
  };
};
