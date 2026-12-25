import { bindPool } from "../binders/bindPool.js";
import { Logger } from "../Logger.js";
import type { ClientConfigurationInput, DatabasePool, DatabasePoolEventEmitter } from "../types.js";
import { createClientConfiguration } from "./createClientConfiguration.js";
import { createConnectionPool } from "./createConnectionPool.js";
import { createPoolConfiguration } from "./createPoolConfiguration.js";
import type { DriverConfiguration, DriverFactory } from "@slonik/driver";
import { createPgDriverFactory } from "@slonik/pg-driver";
import EventEmitter from "node:events";

/**
 * Creates a connection pool. Connects to the database to look up the types that the type parsers apply to, i.e. it rejects
 * if it cannot connect to the database.
 * @param connectionUri PostgreSQL [Connection URI](https://www.postgresql.org/docs/current/libpq-connect.html#LIBPQ-CONNSTRING).
 * @example
 * ```ts
 * const pool = await createPool("postgres://user:password@localhost/database");
 *
 * const id = await pool.oneFirst(sql.type(z.object({ id: z.number() }))`SELECT 1 AS id`);
 * ```
 */
export const createPool = async (
  connectionUri: string,
  clientConfigurationInput?: ClientConfigurationInput,
): Promise<DatabasePool> => {
  const clientConfiguration = createClientConfiguration(connectionUri, clientConfigurationInput);

  const createDriver: DriverFactory = clientConfiguration.driverFactory ?? createPgDriverFactory();

  const driver = await createDriver({
    // TODO resolve name conflict between ClientConfiguration and DriverConfiguration
    driverConfiguration: clientConfiguration as unknown as DriverConfiguration,
  });

  const events = new EventEmitter() as DatabasePoolEventEmitter;

  const pool = createConnectionPool({
    driver,
    events,
    ...createPoolConfiguration(clientConfiguration),
  });

  await pool.warmup();

  return bindPool(
    events,
    Logger.child({
      poolId: pool.id(),
      poolName: clientConfiguration.poolName,
    }),
    pool,
    clientConfiguration,
  );
};
