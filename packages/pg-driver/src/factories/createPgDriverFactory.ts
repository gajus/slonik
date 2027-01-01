/* eslint-disable canonical/id-match */

import { throwIfCancelled } from "../routines/throwIfCancelled.js";
import { waitUntilReadyForQuery } from "../routines/waitUntilReadyForQuery.js";
import { createSocketTimeout } from "./createSocketTimeout.js";
import type { SocketTimeout } from "./createSocketTimeout.js";
import { createStatementQueue } from "./createStatementQueue.js";
import { createDriverFactory } from "@slonik/driver";
import type { DriverConfiguration, DriverFactory, DriverTypeParser } from "@slonik/driver";
import {
  BackendTerminatedError,
  BackendTerminatedUnexpectedlyError,
  CheckExclusionConstraintViolationError,
  CheckIntegrityConstraintViolationError,
  DatabaseError,
  ForeignKeyIntegrityConstraintViolationError,
  IdleTransactionTimeoutError,
  InputSyntaxError,
  InvalidInputError,
  NotNullIntegrityConstraintViolationError,
  SlonikError,
  SocketTimeoutError,
  StatementCancelledError,
  StatementTimeoutError,
  TupleMovedToAnotherPartitionError,
  UnexpectedStateError,
  UniqueIntegrityConstraintViolationError,
} from "@slonik/errors";
import type { PrimitiveValueExpression } from "@slonik/sql-tag";
import type { Field, Query } from "@slonik/types";
import { parseDsn } from "@slonik/utilities";
import { Transform } from "node:stream";
import { Client, DatabaseError as NativeDatabaseError } from "pg";
import type {
  Connection,
  CustomTypesConfig,
  ClientConfig as NativePostgresClientConfiguration,
} from "pg";
import QueryStream from "pg-query-stream";
import { getTypeParser as getNativeTypeParser } from "pg-types";
import { parse as parseArray } from "postgres-array";

type PostgresType = {
  oid: string;
  typarray: string;
  typname: string;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TypeOverrides = (oid: number) => any;

const queryPostgresTypes = async (
  connection: Client,
  typeNames: readonly string[],
): Promise<PostgresType[]> => {
  return (
    await connection.query(
      `
        SELECT
          oid,
          typarray,
          typname
        FROM pg_type
        WHERE typname = ANY($1::text[])
      `,
      [typeNames],
    )
  ).rows as PostgresType[];
};

const cachePostgresTypes = (
  postgresTypeCache: Map<string, PostgresType>,
  postgresTypes: readonly PostgresType[],
) => {
  for (const postgresType of postgresTypes) {
    // Type names are unique only within a schema. Keep the first match.
    if (!postgresTypeCache.has(postgresType.typname)) {
      postgresTypeCache.set(postgresType.typname, postgresType);
    }
  }
};

const createTypeOverrides = (
  postgresTypeCache: ReadonlyMap<string, PostgresType>,
  typeParsers: readonly DriverTypeParser[],
  fallback: TypeOverrides,
): TypeOverrides => {
  const parsers = {};

  for (const typeParser of typeParsers) {
    const postgresType = postgresTypeCache.get(typeParser.name);

    if (!postgresType) {
      throw new Error('Database type "' + typeParser.name + '" not found.');
    }

    parsers[postgresType.oid] = (value) => {
      return typeParser.parse(value);
    };

    if (postgresType.typarray) {
      parsers[postgresType.typarray] = (arrayValue) => {
        return parseArray(arrayValue, (value) => {
          return typeParser.parse(value);
        });
      };
    }
  }

  return (oid: number) => {
    if (parsers[oid]) {
      return parsers[oid];
    }

    return fallback(oid);
  };
};

const createClientConfiguration = (
  clientConfiguration: DriverConfiguration,
): NativePostgresClientConfiguration => {
  const connectionOptions = parseDsn(clientConfiguration.connectionUri);

  const poolConfiguration: NativePostgresClientConfiguration = {
    application_name: connectionOptions.applicationName,
    database: connectionOptions.databaseName,
    host: connectionOptions.host,
    options: connectionOptions.options,
    password: clientConfiguration.password ?? connectionOptions.password,
    port: connectionOptions.port,
    // @ts-expect-error - https://github.com/brianc/node-postgres/pull/3214
    queryMode: "extended",
    ssl: false,
    user: connectionOptions.username,
  };

  if (clientConfiguration.ssl) {
    poolConfiguration.ssl = clientConfiguration.ssl;
  } else if (connectionOptions.sslMode === "disable") {
    poolConfiguration.ssl = false;
  } else if (
    connectionOptions.sslMode === "require" ||
    connectionOptions.sslMode === "verify-full"
  ) {
    poolConfiguration.ssl = true;
  } else if (connectionOptions.sslMode === "no-verify") {
    poolConfiguration.ssl = {
      rejectUnauthorized: false,
    };
  }

  if (clientConfiguration.connectionTimeout !== "DISABLE_TIMEOUT") {
    if (clientConfiguration.connectionTimeout === 0) {
      poolConfiguration.connectionTimeoutMillis = 1;
    } else {
      poolConfiguration.connectionTimeoutMillis = clientConfiguration.connectionTimeout;
    }
  }

  if (clientConfiguration.statementTimeout !== "DISABLE_TIMEOUT") {
    if (clientConfiguration.statementTimeout === 0) {
      poolConfiguration.statement_timeout = 1;
    } else {
      poolConfiguration.statement_timeout = clientConfiguration.statementTimeout;
    }
  }

  if (clientConfiguration.idleInTransactionSessionTimeout !== "DISABLE_TIMEOUT") {
    if (clientConfiguration.idleInTransactionSessionTimeout === 0) {
      poolConfiguration.idle_in_transaction_session_timeout = 1;
    } else {
      poolConfiguration.idle_in_transaction_session_timeout =
        clientConfiguration.idleInTransactionSessionTimeout;
    }
  }

  return poolConfiguration;
};

const queryPoolPostgresTypes = async (
  pgClientConfiguration: NativePostgresClientConfiguration,
  driverConfiguration: DriverConfiguration,
): Promise<PostgresType[]> => {
  const client = new Client(pgClientConfiguration);

  try {
    await client.connect();
    return await queryPostgresTypes(
      client,
      driverConfiguration.typeParsers.map((typeParser) => {
        return typeParser.name;
      }),
    );
  } finally {
    await client.end();
  }
};

type CursorReadCallback = (error: Error | null, ...rows: unknown[]) => void;

/**
 * Makes a stream wait for the server only while it fetches rows, and not while it waits for its consumer.
 */
const waitWhileFetchingRows = (
  queryStream: QueryStream,
  socketTimeout: SocketTimeout,
  statementTimeout?: "DISABLE_TIMEOUT" | number,
) => {
  const cursor: { read: (rowCount: number, callback: CursorReadCallback) => void } =
    queryStream.cursor;

  const read = cursor.read.bind(cursor);

  cursor.read = (rowCount, callback) => {
    const stopWaiting = socketTimeout.wait(statementTimeout);

    // The callback is not called if the stream is destroyed while it fetches rows.
    queryStream.once("close", stopWaiting);

    read(rowCount, (error, ...rows) => {
      queryStream.removeListener("close", stopWaiting);

      stopWaiting();

      callback(error, ...rows);
    });
  };
};

/**
 * Makes a stream fail if a type parser throws. `pg-cursor` parses rows while the socket emits their data and does not
 * catch the error, which would end the process.
 */
const catchTypeParserErrors = (queryStream: QueryStream) => {
  const { handleDataRow } = queryStream;

  queryStream.handleDataRow = (message: unknown) => {
    // The rows that the server has already sent keep arriving after the stream is destroyed.
    if (queryStream.destroyed) {
      return;
    }

    try {
      handleDataRow(message);
    } catch (error) {
      queryStream.destroy(
        error instanceof Error ? error : new Error("Type parser failed.", { cause: error }),
      );
    }
  };
};

/**
 * `pg` prepares a named statement the first time a connection uses it, and only executes it from then on. It does not
 * notice when the server deallocates the statement, after which executing it fails ("prepared statement … does not
 * exist"). This makes `pg` forget the statements once the server deallocates all of them, so that it prepares them again.
 */
const forgetDeallocatedStatements = (client: Client) => {
  const connection = client.connection as Connection & {
    parsedStatements: Record<string, string>;
  };

  // The command of a query result is only the first word of the command tag, which is not enough to distinguish between
  // `DISCARD ALL` (resets the connection by default) and e.g. `DISCARD PLANS`, which does not deallocate statements.
  connection.on("commandComplete", ({ text }: { text: string }) => {
    if (text === "DISCARD ALL" || text === "DEALLOCATE ALL") {
      connection.parsedStatements = {};
    }
  });
};

// The errors that connections failed with. `pg` rejects the queries that are in progress with the error that it emits.
const connectionErrors = new WeakSet<Error>();

const mapError = (error: Error, query: null | Query): Error => {
  // The driver closes the connection using these errors. The same error rejects the query and is emitted by the client,
  // and `pg` replaces the stack trace of the error that rejects a query. A separate error for each keeps both of them.
  if (error instanceof SocketTimeoutError) {
    return new SocketTimeoutError(error.message);
  }

  if (error instanceof StatementCancelledError) {
    return new StatementCancelledError(error.cause as Error, error.message);
  }

  if (error.message.toLowerCase().includes("connection terminated unexpectedly")) {
    return new BackendTerminatedUnexpectedlyError(error);
  }

  if (error.message.toLowerCase().includes("connection terminated")) {
    return new BackendTerminatedError(error);
  }

  if (error.message.startsWith("Prepared statements must be unique")) {
    return new InvalidInputError(error.message, { cause: error });
  }

  if (!(error instanceof NativeDatabaseError)) {
    // The connection failed, e.g. "read ECONNRESET". Otherwise, the error is not related to the database, e.g. it is
    // thrown by a type parser.
    return connectionErrors.has(error) ? new BackendTerminatedUnexpectedlyError(error) : error;
  }

  if (error.code === "22P02") {
    return new InvalidInputError(error.message, { cause: error });
  }

  if (error.code === "25P03") {
    return new IdleTransactionTimeoutError(error);
  }

  if (error.code === "57P01") {
    return new BackendTerminatedError(error);
  }

  if (
    error.code === "57014" &&
    // The code alone is not enough to distinguish between a statement timeout and a statement cancellation.
    error.message.includes("canceling statement due to user request")
  ) {
    return new StatementCancelledError(error);
  }

  if (error.code === "57014") {
    return new StatementTimeoutError(error);
  }

  if (error.code === "23502") {
    return new NotNullIntegrityConstraintViolationError(error);
  }

  if (error.code === "23503") {
    return new ForeignKeyIntegrityConstraintViolationError(error);
  }

  if (error.code === "23505") {
    return new UniqueIntegrityConstraintViolationError(error);
  }

  if (error.code === "23P01") {
    return new CheckExclusionConstraintViolationError(error);
  }

  if (error.code === "23514") {
    return new CheckIntegrityConstraintViolationError(error);
  }

  if (
    error.code === "40001" &&
    // The code alone is not enough to distinguish between a moved tuple and other serialization failures.
    error.message.includes(
      "tuple to be locked was already moved to another partition due to concurrent update",
    )
  ) {
    return new TupleMovedToAnotherPartitionError(error);
  }

  if (error.code === "42601") {
    if (!query) {
      return new UnexpectedStateError("Expected query to be provided");
    }

    return new InputSyntaxError(error, query);
  }

  return new DatabaseError(error);
};

// query is available for connection-level errors only if the connection fails while a query is in progress.
// TODO evaluate if we can remove query from the error object.
// I suspect we should not be even using InputSyntaxError as one of the error types.
// @see https://github.com/gajus/slonik/issues/557
const wrapError = (error: Error, query: null | Query) => {
  const wrappedError = mapError(error, query);

  if (query && wrappedError instanceof SlonikError) {
    wrappedError.sql ??= query.sql;
  }

  return wrappedError;
};

export const createPgDriverFactory = (): DriverFactory => {
  return createDriverFactory(async ({ driverConfiguration }) => {
    const clientConfiguration = createClientConfiguration(driverConfiguration);

    // Postgres types by name. Starts with the types named by the pool's type parsers;
    // types named only by per-query type parsers are looked up the first time they are used.
    const postgresTypeCache = new Map<string, PostgresType>();

    cachePostgresTypes(
      postgresTypeCache,
      await queryPoolPostgresTypes(clientConfiguration, driverConfiguration),
    );

    const getTypeParser = createTypeOverrides(
      postgresTypeCache,
      driverConfiguration.typeParsers,
      getNativeTypeParser,
    );

    // eslint-disable-next-line require-atomic-updates
    clientConfiguration.types = {
      getTypeParser,
    };

    // Per-query type parsers take precedence over the pool's type parsers for the types they name.
    const createQueryTypes = async (client: Client, typeParsers: readonly DriverTypeParser[]) => {
      const uncachedTypeNames = typeParsers
        .map((typeParser) => {
          return typeParser.name;
        })
        .filter((typeName) => {
          return !postgresTypeCache.has(typeName);
        });

      if (uncachedTypeNames.length > 0) {
        cachePostgresTypes(postgresTypeCache, await queryPostgresTypes(client, uncachedTypeNames));
      }

      return {
        getTypeParser: createTypeOverrides(postgresTypeCache, typeParsers, getTypeParser),
      };
    };

    const { gracefulTerminationTimeout = 5_000, socketTimeout } = driverConfiguration;

    return {
      createPoolClient: async ({ clientEventEmitter }) => {
        let perConnectionConfig = clientConfiguration;

        if (typeof driverConfiguration.password === "function") {
          const resolvedPassword = await driverConfiguration.password();
          perConnectionConfig = { ...clientConfiguration, password: resolvedPassword };
        }

        const client = new Client(perConnectionConfig);

        forgetDeallocatedStatements(client);

        const clientSocketTimeout =
          typeof socketTimeout === "number" ? createSocketTimeout(client, socketTimeout) : null;

        const statementQueue = createStatementQueue(client, {
          gracefulTerminationTimeout,
          socketTimeout: clientSocketTimeout,
        });

        // The queries that did not complete yet, in the order in which the client runs them.
        const pendingQueries = new Set<Query>();

        // We will see this triggered when the connection is terminated, e.g.
        // "terminates transactions that are idle beyond idleInTransactionSessionTimeout" test.
        const onError = (error) => {
          connectionErrors.add(error);

          const [activeQuery = null] = pendingQueries;

          clientEventEmitter.emit("error", wrapError(error, activeQuery));
        };

        const onNotice = (notice) => {
          if (notice.message) {
            clientEventEmitter.emit("notice", {
              message: notice.message,
            });
          }
        };

        client.on("error", onError);
        client.on("notice", onNotice);

        return {
          connect: async () => {
            try {
              await client.connect();
            } catch (error) {
              client.removeListener("error", onError);
              client.removeListener("notice", onNotice);

              throw error;
            }
          },
          end: async () => {
            await client.end();

            client.removeListener("error", onError);
            client.removeListener("notice", onNotice);
          },
          query: async (sql, values, queryOptions) => {
            const query: Query = {
              sql,
              values: values as readonly PrimitiveValueExpression[],
            };

            const { name, settings, signal, statementTimeout, typeParsers } = queryOptions ?? {};

            const runStatement = async () => {
              const stopWaiting = clientSocketTimeout?.wait(statementTimeout);

              try {
                // Use query config object when statement name or per-query type parsers are provided
                // to enable PostgreSQL named prepared statements and per-query type parsing
                if (name || typeParsers?.length) {
                  const types = typeParsers?.length
                    ? await createQueryTypes(client, typeParsers)
                    : undefined;

                  // The signal can be aborted while the types are looked up.
                  throwIfCancelled(signal);

                  return await client.query({
                    name,
                    text: sql,
                    types,
                    values: values as unknown[],
                  });
                }

                return await client.query(sql, values as unknown[]);
              } finally {
                stopWaiting?.();
              }
            };

            pendingQueries.add(query);

            let result;

            try {
              result =
                settings ||
                signal ||
                statementTimeout !== undefined ||
                typeParsers?.length ||
                !statementQueue.isIdle()
                  ? await statementQueue.run({ settings, signal, statementTimeout }, runStatement)
                  : await runStatement();
            } catch (error) {
              throw wrapError(error, query);
            } finally {
              pendingQueries.delete(query);
            }

            if (Array.isArray(result)) {
              throw new InvalidInputError("Must not use multiple statements in a single query.");
            }

            return {
              command: result.command,
              fields: result.fields.map((field) => {
                return {
                  dataTypeId: field.dataTypeID,
                  name: field.name,
                };
              }),
              rowCount: result.rowCount,
              rows: result.rows,
            };
          },
          stream: (sql, values, streamOptions) => {
            const query: Query = {
              sql,
              values: values as readonly PrimitiveValueExpression[],
            };

            const { settings, signal, statementTimeout, typeParsers } = streamOptions ?? {};

            let fields: readonly Field[] = [];

            // `rowDescription` will not fire if the query produces a syntax error.
            // Also, `rowDescription` won't fire until client starts consuming the stream.
            // This is why we cannot simply await for `rowDescription` event before starting to pipe the stream.
            const onRowDescription = (rowDescription) => {
              fields = rowDescription.fields.map((field) => {
                return {
                  dataTypeId: field.dataTypeID,
                  name: field.name,
                };
              });
            };

            const transform = new Transform({
              objectMode: true,
              async transform(datum, enc, callback) {
                if (!fields) {
                  callback(new Error("Fields not available"));

                  return;
                }

                this.push({
                  fields,
                  row: datum,
                });

                callback();
              },
            });

            pendingQueries.add(query);

            transform.once("close", () => {
              pendingQueries.delete(query);
            });

            if (signal) {
              const onAbort = () => {
                transform.destroy(wrapError(new StatementCancelledError(signal.reason), query));
              };

              if (signal.aborted) {
                onAbort();

                return transform;
              }

              signal.addEventListener("abort", onAbort);

              transform.once("close", () => {
                signal.removeEventListener("abort", onAbort);
              });
            }

            const startStream = (types?: CustomTypesConfig) => {
              const queryStream = new QueryStream(sql, values as unknown[], { types });

              catchTypeParserErrors(queryStream);

              if (clientSocketTimeout) {
                waitWhileFetchingRows(queryStream, clientSocketTimeout, statementTimeout);
              }

              const stream = client.query(queryStream);

              client.connection.once("rowDescription", onRowDescription);

              stream.once("close", () => {
                client.connection.removeListener("rowDescription", onRowDescription);
              });

              stream.on("error", (error) => {
                transform.emit("error", wrapError(error, query));
              });

              stream.pipe(transform);

              // `pipe` does not destroy the query stream when `transform` is destroyed (e.g. because
              // the consumer failed to process a row). That would leave the cursor open and block
              // every subsequent query of the connection; destroying the query stream closes it.
              transform.once("close", () => {
                if (!stream.destroyed) {
                  stream.destroy();
                }
              });
            };

            const runStream = async () => {
              // Resolving per-query type parsers may require a lookup query.
              const types = typeParsers?.length
                ? await createQueryTypes(client, typeParsers)
                : undefined;

              // The consumer may have destroyed the stream in the meantime.
              if (transform.destroyed) {
                return;
              }

              startStream(types);

              // The server is ready for the next statement once the cursor is closed.
              await waitUntilReadyForQuery(client);
            };

            // eslint-disable-next-line promise/prefer-await-to-then
            statementQueue.run({ settings, signal, statementTimeout }, runStream).catch((error) => {
              transform.destroy(wrapError(error, query));
            });

            return transform;
          },
        };
      },
    };
  });
};
