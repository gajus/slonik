/* eslint-disable @typescript-eslint/consistent-type-definitions */
import { Logger } from "../Logger.js";
import type { DriverTypeParser, Field } from "@slonik/types";
import { generateUid } from "@slonik/utilities";
import EventEmitter from "node:events";
import type { Readable } from "node:stream";
import type { ConnectionOptions as TlsConnectionOptions } from "node:tls";
import { serializeError } from "serialize-error";
import type { StrictEventEmitter } from "strict-event-emitter-types";

export { type DriverTypeParser } from "@slonik/types";

const delay = (ms: number | undefined) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    timer.unref();
  });

export type Driver = {
  createClient: () => Promise<DriverClient>;
};

export type DriverClient = {
  acquire: () => void;
  destroy: () => Promise<void>;
  id: () => string;
  off: DriverClientEventEmitter["off"];
  on: DriverClientEventEmitter["on"];
  query: (
    query: string,
    values?: unknown[],
    queryOptions?: DriverQueryOptions,
  ) => Promise<DriverQueryResult>;
  release: () => Promise<void>;
  removeListener: DriverClientEventEmitter["removeListener"];
  state: () => DriverClientState;
  stream: (
    query: string,
    values?: unknown[],
    streamOptions?: DriverStreamOptions,
  ) => DriverStream<DriverStreamResult>;
};

export type DriverClientEventEmitter = StrictEventEmitter<
  EventEmitter,
  {
    acquire: () => void;
    destroy: () => void;
    error: (error: Error) => void;
    notice: (event: DriverNotice) => void;
    release: () => void;
  }
>;

export type DriverClientState =
  | "ACQUIRED"
  | "DESTROYED"
  | "IDLE"
  | "PENDING_DESTROY"
  | "PENDING_RELEASE";

/**
 * The first word of the command tag of a statement, e.g. "CREATE" for `CREATE TABLE`. Any command can
 * be reported; the literal values only assist auto suggestions.
 */
export type DriverCommand =
  | "COPY"
  | "DELETE"
  | "INSERT"
  | "MERGE"
  | "SELECT"
  | "UPDATE"
  | (string & {});

export type DriverConfiguration = {
  readonly connectionTimeout: "DISABLE_TIMEOUT" | number;
  readonly connectionUri: string;
  readonly gracefulTerminationTimeout?: number;
  readonly idleInTransactionSessionTimeout: "DISABLE_TIMEOUT" | number;
  readonly idleTimeout?: "DISABLE_TIMEOUT" | number;
  readonly maximumConnectionAge?: "DISABLE_TIMEOUT" | number;
  /**
   * @deprecated Use `maxPoolSize` instead.
   */
  readonly maximumPoolSize?: number;
  readonly maxPoolSize?: number;
  /**
   * @deprecated Use `minPoolSize` instead.
   */
  readonly minimumPoolSize?: number;
  readonly minPoolSize?: number;
  readonly password?: (() => Promise<string> | string) | string;
  readonly resetConnection?: (connection: BasicConnection) => Promise<void>;
  readonly socketTimeout?: "DISABLE_TIMEOUT" | number;
  readonly ssl?: TlsConnectionOptions;
  readonly statementTimeout: "DISABLE_TIMEOUT" | number;
  readonly typeParsers: readonly DriverTypeParser[];
};

export type DriverEventEmitter = StrictEventEmitter<
  EventEmitter,
  {
    error: (error: Error) => void;
  }
>;

export type DriverFactory = ({
  driverConfiguration,
}: {
  driverConfiguration: DriverConfiguration;
}) => Promise<Driver>;

export type DriverNotice = {
  message: string;
};

/**
 * Options for query execution.
 * @property name - Optional name for the prepared statement. When provided,
 *   PostgreSQL will create a named prepared statement that can be reused.
 * @property settings - Optional settings of the database that apply to this query only.
 * @property signal - Optional signal that cancels the query when it is aborted.
 *   The query must then fail with `StatementCancelledError`, unless it has already completed.
 * @property statementTimeout - Optional timeout that applies to this query only.
 *   It takes precedence over `statementTimeout` of the driver configuration.
 * @property typeParsers - Optional type parsers that apply to this query only.
 *   For the types they name, they take precedence over the pool's type parsers.
 */
export type DriverQueryOptions = {
  readonly name?: string;
  readonly settings?: DriverQuerySettings;
  readonly signal?: AbortSignal;
  readonly statementTimeout?: "DISABLE_TIMEOUT" | number;
  readonly typeParsers?: readonly DriverTypeParser[];
};

export type DriverQueryResult = {
  /**
   * `null` if the query has no statement (e.g. it consists only of a comment).
   */
  readonly command: DriverCommand | null;
  readonly fields: DriverField[];
  readonly rowCount: null | number;
  readonly rows: Array<Record<string, unknown>>;
};

/**
 * Settings of the database that can be changed for a single query. Numbers use the base unit of the setting.
 */
export type DriverQuerySettings = {
  /**
   * How much more memory than `work_mem` hash-based operations can use, e.g. `2`.
   */
  readonly hash_mem_multiplier?: number | string;
  /**
   * Whether the query can be JIT compiled.
   */
  readonly jit?: boolean;
  /**
   * Memory that maintenance operations (e.g. `VACUUM` and `CREATE INDEX`) can use, e.g. `"1GB"`. Numbers are kilobytes.
   */
  readonly maintenance_work_mem?: number | string;
  /**
   * How many workers a `Gather` node can start. `0` disables parallel execution of the query.
   */
  readonly max_parallel_workers_per_gather?: number | string;
  /**
   * The planner's estimate of the cost of fetching a page non-sequentially, e.g. `1.1`.
   */
  readonly random_page_cost?: number | string;
  /**
   * Memory that each sort or hash operation of the query can use before it writes to temporary files, e.g. `"256MB"`.
   * Numbers are kilobytes.
   */
  readonly work_mem?: number | string;
};

/**
 * The names of the settings that `DriverQuerySettings` supports.
 *
 * Settings that affect permissions or the meaning of queries (e.g. `role` and `search_path`) must not be added.
 */
export const querySettingNames = [
  "hash_mem_multiplier",
  "jit",
  "maintenance_work_mem",
  "max_parallel_workers_per_gather",
  "random_page_cost",
  "work_mem",
] as const satisfies ReadonlyArray<keyof DriverQuerySettings>;

export interface DriverStream<T> extends Omit<Readable, "on" | typeof Symbol.asyncIterator> {
  [Symbol.asyncIterator]: () => AsyncIterableIterator<StreamDataEvent<T>>;
  on: ((event: "data", listener: (chunk: StreamDataEvent<T>) => void) => this) &
    ((event: string | symbol, listener: (...args: any[]) => void) => this);
}

export type DriverStreamOptions = Omit<DriverQueryOptions, "name">;

export type DriverStreamResult = {
  readonly fields: DriverField[];
  readonly row: Record<string, unknown>;
};

type BasicConnection = {
  readonly query: (query: string) => Promise<void>;
};

type DriverField = {
  dataTypeId: number;
  name: string;
};

type DriverSetup = ({
  driverConfiguration,
  driverEventEmitter,
}: {
  driverConfiguration: DriverConfiguration;
  driverEventEmitter: DriverEventEmitter;
}) => Promise<InternalPoolClientFactory>;

/**
 * @property {Function} connect - Connect to the database. The client must not be used before this method is called.
 * @property {Function} end - Disconnect from the database. The client must not be used after this method is called.
 * @property {Function} query - Execute a SQL query.
 */
type InternalPoolClient = {
  connect: () => Promise<void>;
  end: () => Promise<void>;
  query: (
    query: string,
    values?: unknown[],
    queryOptions?: DriverQueryOptions,
  ) => Promise<DriverQueryResult>;
  stream: (
    query: string,
    values?: unknown[],
    streamOptions?: DriverStreamOptions,
  ) => DriverStream<DriverStreamResult>;
};

type InternalPoolClientFactory = {
  createPoolClient: ({
    clientEventEmitter,
  }: {
    clientEventEmitter: DriverClientEventEmitter;
  }) => Promise<InternalPoolClient>;
};

type StreamDataEvent<T> = { data: T; fields: readonly Field[] };

export const createDriverFactory = (setup: DriverSetup): DriverFactory => {
  return async ({ driverConfiguration }): Promise<Driver> => {
    const { resetConnection } = driverConfiguration;

    const driverEventEmitter: DriverEventEmitter = new EventEmitter();

    const { createPoolClient } = await setup({
      driverConfiguration,
      driverEventEmitter,
    });

    return {
      createClient: async () => {
        const clientEventEmitter: DriverClientEventEmitter = new EventEmitter();

        // eslint-disable-next-line prefer-const
        let destroy: () => Promise<void>;

        const onError = (error: Error) => {
          if (destroy) {
            // eslint-disable-next-line promise/prefer-await-to-then
            void destroy().catch(() => {
              // Do nothing. The error has been emitted already.
              // See "handles unexpected backend termination" test.
            });
          }

          Logger.warn(
            {
              error: serializeError(error),
              namespace: "driverClient",
            },
            "unhandled driver client error",
          );
        };

        clientEventEmitter.on("error", onError);

        const { connect, end, query, stream } = await createPoolClient({
          clientEventEmitter,
        });

        let isAcquired = false;
        let isDestroyed = false;

        let activeQueryPromise: null | Promise<DriverQueryResult> = null;
        let destroyPromise: null | Promise<void> = null;
        let releasePromise: null | Promise<void> = null;

        const id = generateUid();

        const state = () => {
          if (destroyPromise) {
            return "PENDING_DESTROY";
          }

          if (releasePromise) {
            return "PENDING_RELEASE";
          }

          if (isDestroyed) {
            return "DESTROYED";
          }

          if (isAcquired) {
            return "ACQUIRED";
          }

          return "IDLE";
        };

        const internalDestroy = async () => {
          const currentState = state();

          if (currentState === "PENDING_DESTROY") {
            throw new Error("Client is pending destroy.");
          }

          if (currentState === "DESTROYED") {
            throw new Error("Client is destroyed.");
          }

          // activeQueryPromise and releasePromise are mutually exclusive
          // (release throws if a query is active). Either one can hang if the
          // database is unreachable (e.g. DISCARD ALL during release), causing
          // the connection to stay in PENDING_DESTROY and count toward
          // maxPoolSize, which blocks the pool from creating new connections.
          const pendingOperation = activeQueryPromise ?? releasePromise;

          if (pendingOperation) {
            try {
              await Promise.race([
                delay(driverConfiguration.gracefulTerminationTimeout),
                pendingOperation,
              ]);
            } catch (error) {
              Logger.warn(
                {
                  error: serializeError(error),
                  namespace: "driverClient",
                },
                "pending driver operation failed while destroying client",
              );
            }
          }

          isDestroyed = true;

          clientEventEmitter.emit("destroy");

          // end() calls pg client.end() which sends a termination message and
          // waits for the TCP connection to close. On broken connections (half-open
          // TCP, network partition) this can hang indefinitely. Apply the same
          // graceful termination timeout to prevent leaked promises that block
          // pool.end() and callers awaiting connection.destroy().
          await Promise.race([end(), delay(driverConfiguration.gracefulTerminationTimeout)]);

          clientEventEmitter.off("error", onError);
        };

        destroy = async () => {
          if (destroyPromise) {
            return destroyPromise;
          }

          destroyPromise = internalDestroy();

          return destroyPromise;
        };

        const internalRelease = async () => {
          const currentState = state();

          if (currentState === "PENDING_DESTROY") {
            throw new Error("Client is pending destroy.");
          }

          if (currentState === "DESTROYED") {
            throw new Error("Client is destroyed.");
          }

          if (currentState !== "ACQUIRED") {
            throw new Error("Client is not acquired.");
          }

          if (activeQueryPromise) {
            throw new Error("Client has an active query.");
          }

          try {
            if (resetConnection) {
              await resetConnection({
                query: async (sql) => {
                  await query(sql);
                },
              });
            }
          } catch (error) {
            // A failed reset leaves the session state unknown, so the client
            // must not be returned to the pool.
            releasePromise = null;

            // A destroy that is already in progress (e.g. because the connection failed
            // during the reset) waits for this release, so it must not be waited for here.
            if (!destroyPromise) {
              try {
                await destroy();
              } catch (destroyError) {
                Logger.warn(
                  {
                    destroyError: serializeError(destroyError),
                    error: serializeError(error),
                    namespace: "driverClient",
                  },
                  "failed to destroy client after resetConnection error",
                );
              }
            }

            throw error;
          }

          isAcquired = false;

          releasePromise = null;

          clientEventEmitter.emit("release");
        };

        const release = () => {
          if (destroyPromise) {
            return destroyPromise;
          }

          if (releasePromise) {
            return releasePromise;
          }

          releasePromise = internalRelease();

          return releasePromise;
        };

        const client = {
          acquire: () => {
            const currentState = state();

            if (currentState === "PENDING_DESTROY") {
              throw new Error("Client is pending destroy.");
            }

            if (currentState === "PENDING_RELEASE") {
              throw new Error("Client is pending release.");
            }

            if (currentState === "DESTROYED") {
              throw new Error("Client is destroyed.");
            }

            if (currentState === "ACQUIRED") {
              throw new Error("Client is already acquired.");
            }

            isAcquired = true;

            clientEventEmitter.emit("acquire");
          },
          destroy,
          id: () => id,
          off: (event, listener) => {
            return clientEventEmitter.off(event, listener);
          },
          on: (event, listener) => {
            return clientEventEmitter.on(event, listener);
          },
          query: async (sql, values, queryOptions) => {
            const currentState = state();

            if (currentState === "PENDING_DESTROY") {
              throw new Error("Client is pending destroy.");
            }

            if (currentState === "PENDING_RELEASE") {
              throw new Error("Client is pending release.");
            }

            if (currentState === "DESTROYED") {
              throw new Error("Client is destroyed.");
            }

            if (currentState !== "ACQUIRED") {
              throw new Error("Client is not acquired.");
            }

            const queryPromise = query(sql, values, queryOptions);

            activeQueryPromise = queryPromise;

            try {
              return await queryPromise;
            } finally {
              // If another query was issued in the meantime, then the client is active until that query ends.
              if (activeQueryPromise === queryPromise) {
                activeQueryPromise = null;
              }
            }
          },
          release,
          removeListener: (event, listener) => {
            return clientEventEmitter.removeListener(event, listener);
          },
          state,
          stream: (sql, values, streamOptions) => {
            const currentState = state();

            if (currentState === "PENDING_DESTROY") {
              throw new Error("Client is pending destroy.");
            }

            if (currentState === "PENDING_RELEASE") {
              throw new Error("Client is pending release.");
            }

            if (currentState === "DESTROYED") {
              throw new Error("Client is destroyed.");
            }

            if (currentState !== "ACQUIRED") {
              throw new Error("Client is not acquired.");
            }

            // Note: Stream lifecycle management should be handled by the caller.
            // The client can be released while streaming, but the stream will continue to work.

            return stream(sql, values, streamOptions);
          },
        };

        try {
          await connect();
        } catch (error) {
          clientEventEmitter.off("error", onError);

          throw error;
        }

        return client;
      },
    };
  };
};
