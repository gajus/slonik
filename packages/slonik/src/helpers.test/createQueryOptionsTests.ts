/* eslint-disable id-length */

import {
  createPool,
  InvalidInputError,
  parseDsn,
  SocketTimeoutError,
  sql,
  StatementCancelledError,
  StatementTimeoutError,
  stringifyDsn,
} from "../index.js";
import type {
  ClientConfigurationInput,
  CommonQueryMethods,
  DatabasePool,
  QueryOptions,
} from "../index.js";
import { createSilentProxy } from "./createSilentProxy.js";
import type { TestContextType } from "./createTestRunner.js";
import { waitForConnectionRelease } from "./waitForConnectionRelease.js";
import { type DriverFactory, querySettingNames } from "@slonik/driver";
import type { ExecutionContext, TestFn } from "ava";
import { getEventListeners } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";

type Scope = (
  pool: DatabasePool,
  routine: (connection: CommonQueryMethods) => Promise<void>,
) => Promise<void>;

const scopes: Record<string, Scope> = {
  connection: async (pool, routine) => {
    await pool.connect(routine);
  },
  "nested transaction": async (pool, routine) => {
    await pool.transaction(async (transaction) => {
      await transaction.transaction(routine);
    });
  },
  pool: async (pool, routine) => {
    await routine(pool);
  },
  transaction: async (pool, routine) => {
    await pool.transaction(routine);
  },
};

// Every query method, called with a query that succeeds only if the timeout of the query is 5 seconds.
const queryMethods: Record<
  string,
  (connection: CommonQueryMethods, options?: QueryOptions) => Promise<unknown>
> = {
  any: async (connection, options) => {
    return (await connection.any(timeoutQuery, options)).length > 0;
  },
  anyFirst: async (connection, options) => {
    return (await connection.anyFirst(timeoutQuery, options)).length > 0;
  },
  exists: async (connection, options) => {
    return await connection.exists(timeoutQuery, options);
  },
  many: async (connection, options) => {
    return await connection.many(timeoutQuery, options);
  },
  manyFirst: async (connection, options) => {
    return await connection.manyFirst(timeoutQuery, options);
  },
  maybeOne: async (connection, options) => {
    return await connection.maybeOne(timeoutQuery, options);
  },
  maybeOneFirst: async (connection, options) => {
    return await connection.maybeOneFirst(timeoutQuery, options);
  },
  one: async (connection, options) => {
    return await connection.one(timeoutQuery, options);
  },
  oneFirst: async (connection, options) => {
    return await connection.oneFirst(timeoutQuery, options);
  },
  query: async (connection, options) => {
    return (await connection.query(timeoutQuery, options)).rowCount;
  },
  record: async (connection, options) => {
    const record = await connection.record(
      sql.type(
        z.object({ key: z.string(), value: z.string() }),
      )`SELECT 'timeout' AS key, current_setting('statement_timeout') AS value`,
      options,
    );

    return record.timeout === "5s";
  },
  stream: async (connection, options) => {
    let rowCount = 0;

    await connection.stream(
      timeoutQuery,
      (stream) => {
        stream.on("data", () => {
          rowCount++;
        });
      },
      options,
    );

    return rowCount;
  },
};

const timeoutQuery = sql.type(
  z.object({ timeout: z.string() }),
)`SELECT '5s' AS timeout WHERE current_setting('statement_timeout') = '5s'`;

/**
 * Returns the timeout that applies to this query.
 */
const getStatementTimeout = async (connection: CommonQueryMethods, options?: QueryOptions) => {
  return await connection.oneFirst(
    sql.type(z.object({ statement_timeout: z.string() }))`SHOW statement_timeout`,
    options,
  );
};

/**
 * Returns the settings that apply to this query.
 */
const getSettings = async (connection: CommonQueryMethods, options?: QueryOptions) => {
  return await connection.one(
    sql.type(z.object({ jit: z.string(), timeout: z.string(), work_mem: z.string() }))`
      SELECT
        current_setting('jit') AS jit,
        current_setting('statement_timeout') AS timeout,
        current_setting('work_mem') AS work_mem
    `,
    options,
  );
};

const getBackendPid = async (connection: CommonQueryMethods) => {
  return await connection.oneFirst(
    sql.type(z.object({ pid: z.number() }))`SELECT pg_backend_pid() AS pid`,
  );
};

const abortAfter = (milliseconds: number) => {
  const controller = new AbortController();

  setTimeout(() => {
    controller.abort(new Error("The client disconnected."));
  }, milliseconds);

  return controller.signal;
};

export const createQueryOptionsTests = (
  test: TestFn<TestContextType>,
  driverFactory: DriverFactory,
) => {
  const createTestPool = async (
    t: ExecutionContext<TestContextType>,
    configuration: ClientConfigurationInput = {},
  ) => {
    return await createPool(t.context.dsn, {
      driverFactory,
      maxPoolSize: 1,
      statementTimeout: 10_000,
      ...configuration,
    });
  };

  const createProxiedTestPool = async (
    t: ExecutionContext<TestContextType>,
    configuration: ClientConfigurationInput = {},
  ) => {
    const connectionOptions = parseDsn(t.context.dsn);

    const proxy = await createSilentProxy({
      host: connectionOptions.host ?? "localhost",
      port: connectionOptions.port ?? 5_432,
    });

    t.teardown(proxy.close);

    const pool = await createPool(
      stringifyDsn({ ...connectionOptions, host: "127.0.0.1", port: proxy.port }),
      {
        driverFactory,
        maxPoolSize: 1,
        ...configuration,
      },
    );

    return { pool, proxy };
  };

  for (const [scope, run] of Object.entries(scopes)) {
    test(`statementTimeout of a query applies only to that query (${scope})`, async (t) => {
      const pool = await createTestPool(t);

      await run(pool, async (connection) => {
        t.is(await getStatementTimeout(connection), "10s");
        t.is(await getStatementTimeout(connection, { statementTimeout: 5_000 }), "5s");
        t.is(await getStatementTimeout(connection), "10s");
        t.is(await getStatementTimeout(connection, { statementTimeout: 20_000 }), "20s");
        t.is(await getStatementTimeout(connection, { statementTimeout: 20_000 }), "20s");
        t.is(await getStatementTimeout(connection, { statementTimeout: 30_000.5 }), "30001ms");
        t.is(await getStatementTimeout(connection, { statementTimeout: "DISABLE_TIMEOUT" }), "0");
        t.is(await getStatementTimeout(connection, {}), "10s");
      });

      t.is(await getStatementTimeout(pool), "10s");

      await pool.end();
    });

    test(`options apply to every query method (${scope})`, async (t) => {
      const pool = await createTestPool(t);

      for (const [method, query] of Object.entries(queryMethods)) {
        await run(pool, async (connection) => {
          t.truthy(await query(connection, { statementTimeout: 5_000 }), method);
        });

        await t.throwsAsync(
          run(pool, async (connection) => {
            await query(connection, { signal: AbortSignal.abort() });
          }),
          { instanceOf: StatementCancelledError },
          method,
        );
      }

      await pool.end();
    });
  }

  for (const [scope, run] of Object.entries(scopes)) {
    test(`settings of a query apply only to that query (${scope})`, async (t) => {
      const pool = await createTestPool(t, { resetConnection: async () => {} });

      const initialSettings = await getSettings(pool);

      await run(pool, async (connection) => {
        t.deepEqual(await getSettings(connection, { settings: { jit: false, work_mem: "64MB" } }), {
          ...initialSettings,
          jit: "off",
          work_mem: "64MB",
        });
        // Restores one setting, changes another, and adds a third.
        t.deepEqual(
          await getSettings(connection, {
            settings: { work_mem: 131_072 },
            statementTimeout: 5_000,
          }),
          { ...initialSettings, timeout: "5s", work_mem: "128MB" },
        );
        t.deepEqual(await getSettings(connection, { statementTimeout: 5_000 }), {
          ...initialSettings,
          timeout: "5s",
        });
        t.deepEqual(await getSettings(connection, { settings: {} }), initialSettings);
        t.deepEqual(
          await getSettings(connection, { settings: { jit: undefined, work_mem: "64MB" } }),
          { ...initialSettings, work_mem: "64MB" },
        );
        t.deepEqual(await getSettings(connection), initialSettings);
        await getSettings(connection, { settings: { work_mem: "64MB" } });
      });

      t.deepEqual(await getSettings(pool), initialSettings);

      await pool.end();
    });
  }

  test("every supported setting can be changed for a query", async (t) => {
    const pool = await createTestPool(t);

    const settings = {
      hash_mem_multiplier: 3.5,
      jit: false,
      maintenance_work_mem: "96MB",
      max_parallel_workers_per_gather: 0,
      random_page_cost: 1.1,
      work_mem: "64MB",
    };

    t.deepEqual(Object.keys(settings), [...querySettingNames]);

    t.deepEqual(
      await pool.record(
        sql.type(z.object({ key: z.string(), value: z.string() }))`
          SELECT name AS key, current_setting(name) AS value
          FROM pg_settings
          WHERE name = ANY(${sql.array([...querySettingNames], "text")})
        `,
        { settings },
      ),
      {
        hash_mem_multiplier: "3.5",
        jit: "off",
        maintenance_work_mem: "96MB",
        max_parallel_workers_per_gather: "0",
        random_page_cost: "1.1",
        work_mem: "64MB",
      },
    );

    await pool.end();
  });

  test("settings of a query apply to a stream", async (t) => {
    const pool = await createTestPool(t);
    const values: string[] = [];

    await pool.stream(
      sql.type(z.object({ work_mem: z.string() }))`SHOW work_mem`,
      (stream) => {
        stream.on("data", ({ data }) => {
          values.push(data.work_mem);
        });
      },
      { settings: { work_mem: "64MB" } },
    );

    t.deepEqual(values, ["64MB"]);

    await pool.end();
  });

  test("settings of a query apply to a query that cannot run inside of a transaction", async (t) => {
    const pool = await createTestPool(t);

    await t.notThrowsAsync(
      pool.query(sql.unsafe`CREATE INDEX CONCURRENTLY ON person (name)`, {
        settings: { maintenance_work_mem: "128MB" },
      }),
    );

    await pool.end();
  });

  test("settings of a query preserve the settings that a transaction uses", async (t) => {
    const pool = await createTestPool(t);

    await pool.transaction(async (transaction) => {
      await transaction.query(sql.unsafe`SET LOCAL work_mem = '32MB'`);

      t.is((await getSettings(transaction, { settings: { work_mem: "64MB" } })).work_mem, "64MB");
      t.is((await getSettings(transaction)).work_mem, "32MB");

      await t.throwsAsync(
        transaction.transaction(async (nestedTransaction) => {
          await nestedTransaction.query(sql.unsafe`SELECT 1 / 0`, {
            settings: { work_mem: "64MB" },
          });
        }),
      );

      t.is((await getSettings(transaction)).work_mem, "32MB");
    });

    await pool.end();
  });

  test("the first query of a transaction can have settings and set the isolation level", async (t) => {
    const pool = await createTestPool(t);

    await t.notThrowsAsync(
      pool.transaction(async (transaction) => {
        await transaction.query(sql.unsafe`SET TRANSACTION ISOLATION LEVEL SERIALIZABLE`, {
          settings: { work_mem: "64MB" },
        });
      }),
    );

    await pool.end();
  });

  test("a value that the database rejects does not change any settings", async (t) => {
    const pool = await createTestPool(t);

    await pool.connect(async (connection) => {
      const initialSettings = await getSettings(connection);

      for (const value of ["nonsense", "64MB'; SET jit = 'off", "\\'; SET jit = 'off"]) {
        await t.throwsAsync(
          getSettings(connection, {
            settings: { work_mem: value },
            statementTimeout: 5_000,
          }),
          { message: /invalid value for parameter "work_mem"/u },
        );

        t.deepEqual(await getSettings(connection), initialSettings);
      }

      // The active override must survive the failure to replace it.
      await getSettings(connection, { settings: { jit: false } });
      await t.throwsAsync(getSettings(connection, { settings: { work_mem: "nonsense" } }));
      t.deepEqual(await getSettings(connection), initialSettings);
    });

    await pool.end();
  });

  test("rejects settings that are not supported", async (t) => {
    const pool = await createTestPool(t);

    for (const settings of [
      { search_path: "foo" },
      { statement_timeout: "5s" },
      { "work_mem = '1MB'; --": "1MB" },
      { work_mem: null },
      { work_mem: Number.NaN },
      { work_mem: {} },
      null,
      "work_mem",
    ]) {
      await t.throwsAsync(
        pool.query(sql.unsafe`SELECT 1`, { settings } as unknown as QueryOptions),
        { instanceOf: InvalidInputError },
      );
    }

    await pool.end();
  });

  test("statementTimeout of a query does not outlive the query if connections are not reset", async (t) => {
    const pool = await createTestPool(t, {
      resetConnection: async () => {},
    });

    t.is(await getStatementTimeout(pool, { statementTimeout: 5_000 }), "5s");
    t.is(await getStatementTimeout(pool), "10s");

    await pool.end();
  });

  test("aborts a query that exceeds its statementTimeout", async (t) => {
    const pool = await createTestPool(t);

    await pool.connect(async (connection) => {
      await t.throwsAsync(
        connection.query(sql.unsafe`SELECT pg_sleep(5)`, { statementTimeout: 50 }),
        { instanceOf: StatementTimeoutError },
      );

      t.is(await getStatementTimeout(connection), "10s");
    });

    await pool.end();
  });

  test("a query can run for longer than statementTimeout and socketTimeout of the pool", async (t) => {
    const pool = await createTestPool(t, {
      socketTimeout: 200,
      statementTimeout: 100,
    });

    const query = sql.unsafe`SELECT pg_sleep(0.5)`;

    await t.throwsAsync(pool.query(query), { instanceOf: StatementTimeoutError });
    await t.notThrowsAsync(pool.query(query, { statementTimeout: 5_000 }));
    await t.notThrowsAsync(pool.query(query, { statementTimeout: "DISABLE_TIMEOUT" }));

    await pool.end();
  });

  test("statementTimeout of a query applies to a stream", async (t) => {
    const pool = await createTestPool(t, {
      statementTimeout: 100,
    });

    const query = sql.unsafe`
      SELECT id, pg_sleep(0.01)
      FROM generate_series(1, 50) AS id
    `;

    let rowCount = 0;

    const countRows = async (stream: AsyncIterable<unknown>) => {
      for await (const row of stream) {
        rowCount += row ? 1 : 0;
      }
    };

    await t.throwsAsync(pool.stream(query, countRows), { instanceOf: StatementTimeoutError });

    rowCount = 0;

    await pool.stream(query, countRows, { statementTimeout: 5_000 });

    t.is(rowCount, 50);
    t.is(await getStatementTimeout(pool), "100ms");

    await pool.end();
  });

  test("statementTimeout of a query applies to a query that cannot run inside of a transaction", async (t) => {
    const pool = await createTestPool(t);

    await t.notThrowsAsync(
      pool.query(sql.unsafe`VACUUM person`, { statementTimeout: "DISABLE_TIMEOUT" }),
    );

    await pool.end();
  });

  test("statementTimeout of a query preserves the timeout that a transaction uses", async (t) => {
    const pool = await createTestPool(t);

    await pool.transaction(async (transaction) => {
      await transaction.query(sql.unsafe`SET LOCAL statement_timeout = '20s'`);

      t.is(await getStatementTimeout(transaction, { statementTimeout: 5_000 }), "5s");
      t.is(await getStatementTimeout(transaction), "20s");

      await t.throwsAsync(
        transaction.transaction(async (nestedTransaction) => {
          await nestedTransaction.query(sql.unsafe`SET LOCAL statement_timeout = '30s'`);
          await nestedTransaction.query(sql.unsafe`SELECT pg_sleep(5)`, { statementTimeout: 50 });
        }),
        { instanceOf: StatementTimeoutError },
      );

      // The nested transaction was rolled back.
      t.is(await getStatementTimeout(transaction), "20s");
      t.is(await getStatementTimeout(transaction, { statementTimeout: 5_000 }), "5s");
    });

    t.is(await getStatementTimeout(pool), "10s");

    await pool.end();
  });

  test("a transaction fails with the error of the query that has its own timeout", async (t) => {
    const pool = await createTestPool(t);

    // The server reports that the transaction has failed after it reports the error, i.e. this depends on timing.
    for (let index = 0; index < 50; index++) {
      await t.throwsAsync(
        pool.transaction(async (transaction) => {
          await transaction.query(sql.unsafe`SELECT 1 / 0`, { statementTimeout: 5_000 });
        }),
        { message: "division by zero" },
      );
    }

    await pool.end();
  });

  test("the first query of a transaction can have a timeout and set the isolation level", async (t) => {
    const pool = await createTestPool(t);

    await pool.transaction(async (transaction) => {
      // Fails if the transaction has already run a query.
      await transaction.query(sql.unsafe`SET TRANSACTION ISOLATION LEVEL SERIALIZABLE`, {
        statementTimeout: 5_000,
      });

      t.is(
        await transaction.oneFirst(sql.unsafe`SELECT current_setting('transaction_isolation')`),
        "serializable",
      );
    });

    await pool.end();
  });

  test("does not run a query that changes its timeout after the transaction is rolled back", async (t) => {
    const pool = await createTestPool(t);

    await t.throwsAsync(
      pool.transaction(async (transaction) => {
        await Promise.all([
          // Fails without failing the transaction, i.e. the query that follows is able to run.
          transaction.one(sql.unsafe`SELECT 1 WHERE false`),
          transaction.query(sql.unsafe`INSERT INTO person (name) VALUES ('foo')`, {
            statementTimeout: 5_000,
          }),
        ]);
      }),
    );

    t.false(await pool.exists(sql.unsafe`SELECT 1 FROM person`));

    await pool.end();
  });

  test("options apply to a query that beforePoolConnection routes to another pool", async (t) => {
    const replicaPool = await createTestPool(t);

    const pool = await createTestPool(t, {
      interceptors: [
        {
          beforePoolConnection: async () => replicaPool,
          name: "route-queries",
        },
      ],
    });

    for (const [method, query] of Object.entries(queryMethods)) {
      t.truthy(await query(pool, { statementTimeout: 5_000 }), method);
    }

    await Promise.all([pool.end(), replicaPool.end()]);
  });

  test("rejects an invalid statementTimeout", async (t) => {
    const pool = await createTestPool(t);

    for (const statementTimeout of [
      0,
      -1,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      2_147_483_648,
      "5s",
      null,
    ]) {
      await t.throwsAsync(
        pool.query(sql.unsafe`SELECT 1`, {
          statementTimeout: statementTimeout as number,
        }),
        {
          instanceOf: InvalidInputError,
          message:
            'statementTimeout must be "DISABLE_TIMEOUT" or a number between 1 and 2147483647.',
        },
      );
    }

    await pool.end();
  });

  test("detects a lost connection before it runs a query without a timeout", async (t) => {
    const { pool, proxy } = await createProxiedTestPool(t, {
      socketTimeout: 200,
    });

    await pool.query(sql.unsafe`SELECT 1`);
    await waitForConnectionRelease(pool);

    proxy.silence();

    await t.throwsAsync(pool.query(sql.unsafe`SELECT 1`, { statementTimeout: "DISABLE_TIMEOUT" }), {
      instanceOf: SocketTimeoutError,
    });

    proxy.resume();

    await pool.end();
  });

  test("closes a connection that is lost while a query that has its own timeout is in progress", async (t) => {
    const { pool, proxy } = await createProxiedTestPool(t, {
      socketTimeout: 100,
    });

    setTimeout(proxy.silence, 200);

    await t.throwsAsync(pool.query(sql.unsafe`SELECT pg_sleep(0.4)`, { statementTimeout: 500 }), {
      instanceOf: SocketTimeoutError,
      message:
        "The server did not send any data within statementTimeout + socketTimeout (600 ms) while a query was in progress.",
    });

    proxy.resume();

    await pool.end();
  });

  test("does not connect to the database if the signal is already aborted", async (t) => {
    const pool = await createTestPool(t);

    const reason = new Error("The client disconnected.");

    const error = await t.throwsAsync(
      pool.query(sql.unsafe`SELECT 1`, { signal: AbortSignal.abort(reason) }),
      { instanceOf: StatementCancelledError },
    );

    t.is(error?.cause, reason);
    t.is(error?.code, "57014");
    t.is(error?.sql, "SELECT 1");
    t.is(pool.state().idleConnections + pool.state().acquiredConnections, 0);
    t.is(pool.state().pendingConnections, 0);

    await pool.end();
  });

  for (const [scope, run] of Object.entries(scopes)) {
    test(`cancels the query that is in progress when the signal is aborted (${scope})`, async (t) => {
      const pool = await createTestPool(t, { maxPoolSize: 2 });

      const controller = new AbortController();

      const isQueryRunning = async () => {
        return await pool.exists(sql.unsafe`
          SELECT 1
          FROM pg_stat_activity
          WHERE
            datname = current_database() AND
            pid != pg_backend_pid() AND
            query = 'SELECT pg_sleep(9)' AND
            state = 'active'
        `);
      };

      const result = run(pool, async (connection) => {
        await connection.query(sql.unsafe`SELECT pg_sleep(9)`, { signal: controller.signal });
      });

      while (!(await isQueryRunning())) {
        await delay(10);
      }

      controller.abort();

      const error = await t.throwsAsync(result, { instanceOf: StatementCancelledError });

      t.is(error?.cause?.message, "canceling statement due to user request");
      t.is(error?.code, "57014");
      t.is(error?.sql, "SELECT pg_sleep(9)");
      t.false(await isQueryRunning());

      await pool.end();
    });
  }

  test("re-uses the connection of a query that was cancelled", async (t) => {
    const pool = await createTestPool(t);

    const pid = await getBackendPid(pool);

    await t.throwsAsync(pool.query(sql.unsafe`SELECT pg_sleep(5)`, { signal: abortAfter(100) }), {
      instanceOf: StatementCancelledError,
    });

    t.is(await getBackendPid(pool), pid);

    await pool.connect(async (connection) => {
      await t.throwsAsync(
        connection.query(sql.unsafe`SELECT pg_sleep(5)`, { signal: abortAfter(100) }),
        { instanceOf: StatementCancelledError },
      );

      t.is(await getBackendPid(connection), pid);
    });

    await pool.end();
  });

  test("repeats the request to cancel a query until the query ends", async (t) => {
    const pool = await createTestPool(t);

    const pid = await getBackendPid(pool);

    const error = await t.throwsAsync(
      pool.query(
        // The first request only cancels the first statement of the block.
        sql.unsafe`
          DO $$
          BEGIN
            BEGIN
              PERFORM pg_sleep(5);
            EXCEPTION WHEN query_canceled THEN
            END;

            PERFORM pg_sleep(5);
          END
          $$
        `,
        { signal: abortAfter(100) },
      ),
      { instanceOf: StatementCancelledError },
    );

    t.is(error?.cause?.message, "canceling statement due to user request");
    t.is(await getBackendPid(pool), pid);

    await pool.end();
  });

  test("a transaction can recover from a query that was cancelled in a nested transaction", async (t) => {
    const pool = await createTestPool(t);

    await pool.transaction(async (transaction) => {
      await transaction.query(sql.unsafe`INSERT INTO person (name) VALUES ('foo')`);

      await t.throwsAsync(
        transaction.transaction(async (nestedTransaction) => {
          await nestedTransaction.query(sql.unsafe`SELECT pg_sleep(5)`, {
            signal: abortAfter(100),
          });
        }),
        { instanceOf: StatementCancelledError },
      );
    });

    t.true(await pool.exists(sql.unsafe`SELECT 1 FROM person`));

    await pool.end();
  });

  test("a cancelled query does not affect the query that follows", async (t) => {
    const pool = await createTestPool(t);

    await pool.connect(async (connection) => {
      const outcomes = new Set<string>();

      for (let index = 0; index < 100; index++) {
        const controller = new AbortController();

        const result = connection
          .query(sql.unsafe`SELECT pg_sleep(0.003)`, { signal: controller.signal })
          .then(
            () => "completed",
            (error) => error.name,
          );

        // Aborts the signal at different stages of the query, including when it is about to complete.
        await delay(index % 6);

        controller.abort();

        outcomes.add(await result);

        await connection.query(sql.unsafe`SELECT pg_sleep(0.001)`);
      }

      outcomes.delete("completed");

      t.deepEqual([...outcomes], ["StatementCancelledError"]);
    });

    await pool.end();
  });

  test("aborting the signal has no effect once the query has completed", async (t) => {
    const pool = await createTestPool(t);

    const controller = new AbortController();

    await pool.connect(async (connection) => {
      await connection.query(sql.unsafe`SELECT 1`, { signal: controller.signal });

      const nextQuery = connection.query(sql.unsafe`SELECT pg_sleep(0.2)`);

      controller.abort();

      await t.notThrowsAsync(nextQuery);
    });

    await pool.end();
  });

  test("stops waiting for a connection when the signal is aborted", async (t) => {
    const pool = await createTestPool(t);

    const { promise: isReleased, resolve: release } = Promise.withResolvers<void>();

    const connection = pool.connect(async () => {
      await isReleased;
    });

    const error = await t.throwsAsync(
      pool.query(sql.unsafe`SELECT 1`, { signal: abortAfter(50) }),
      { instanceOf: StatementCancelledError },
    );

    t.is(error?.cause?.message, "The client disconnected.");
    t.is(pool.state().waitingClients, 0);

    const nextQuery = pool.query(sql.unsafe`SELECT 1`);

    release();

    await connection;
    await t.notThrowsAsync(nextQuery);

    await pool.end();
  });

  test("stops waiting for a connection that is being established when the signal is aborted", async (t) => {
    const { password } = parseDsn(t.context.dsn);

    let isAuthenticationAllowed = Promise.resolve();

    const pool = await createTestPool(t, {
      password: async () => {
        await isAuthenticationAllowed;

        return password ?? "";
      },
    });

    const { promise, resolve: allowAuthentication } = Promise.withResolvers<void>();

    isAuthenticationAllowed = promise;

    await t.throwsAsync(pool.query(sql.unsafe`SELECT 1`, { signal: abortAfter(50) }), {
      instanceOf: StatementCancelledError,
    });

    t.is(pool.state().pendingConnections, 1);

    const nextQuery = pool.query(sql.unsafe`SELECT 1`);

    allowAuthentication();

    // The connection goes to the next client.
    await t.notThrowsAsync(nextQuery);
    await waitForConnectionRelease(pool);

    t.is(pool.state().idleConnections, 1);

    await pool.end();
  });

  test("stops waiting for the previous query of the connection when the signal is aborted", async (t) => {
    const pool = await createTestPool(t);

    await pool.connect(async (connection) => {
      const events: string[] = [];

      const previousQuery = connection.query(sql.unsafe`SELECT pg_sleep(0.3)`).then(() => {
        events.push("previous query");
      });

      await t.throwsAsync(connection.query(sql.unsafe`SELECT 1`, { signal: abortAfter(50) }), {
        instanceOf: StatementCancelledError,
      });

      events.push("cancelled query");

      await connection.query(sql.unsafe`SELECT 1`);

      events.push("next query");

      await previousQuery;

      t.deepEqual(events, ["cancelled query", "previous query", "next query"]);
    });

    await pool.end();
  });

  test("closes the connection if the server does not end the query after the signal is aborted", async (t) => {
    const { pool, proxy } = await createProxiedTestPool(t, {
      gracefulTerminationTimeout: 200,
    });

    for (const options of [{}, { statementTimeout: "DISABLE_TIMEOUT" as const }]) {
      await pool.query(sql.unsafe`SELECT 1`);
      await waitForConnectionRelease(pool);

      proxy.silence();

      await t.throwsAsync(
        pool.query(sql.unsafe`SELECT 1`, { ...options, signal: abortAfter(50) }),
        {
          instanceOf: StatementCancelledError,
          message:
            "Statement has been cancelled. The connection was closed, because the server did not end the statement within gracefulTerminationTimeout (200 ms).",
        },
      );

      proxy.resume();
    }

    await t.notThrowsAsync(pool.query(sql.unsafe`SELECT 1`));

    await pool.end();
  });

  test("cancels a stream when the signal is aborted while the server produces rows", async (t) => {
    const pool = await createTestPool(t);

    const pid = await getBackendPid(pool);

    await t.throwsAsync(
      pool.stream(
        // Fetching a batch of 100 rows takes 5 seconds.
        sql.unsafe`SELECT pg_sleep(0.05) FROM generate_series(1, 1000)`,
        (stream) => {
          stream.on("data", () => {});
        },
        { signal: abortAfter(200) },
      ),
      { instanceOf: StatementCancelledError },
    );

    const startTime = Date.now();

    t.is(await getBackendPid(pool), pid);
    t.true(Date.now() - startTime < 2_000);

    await pool.end();
  });

  test("ignores the rows that a stream receives after it is cancelled", async (t) => {
    const pool = await createTestPool(t, {
      typeParsers: [
        {
          name: "numeric",
          parse: () => {
            throw new Error("Cannot parse the value.");
          },
        },
      ],
    });

    const pid = await getBackendPid(pool);

    await t.throwsAsync(
      pool.stream(
        // The server returns the first row once it stops waiting for the second one.
        sql.unsafe`
          SELECT id::numeric, CASE WHEN id = 2 THEN pg_sleep(5) END
          FROM generate_series(1, 2) AS id
        `,
        (stream) => {
          stream.on("data", () => {});
        },
        { signal: abortAfter(200) },
      ),
      { instanceOf: StatementCancelledError },
    );

    t.is(await getBackendPid(pool), pid);

    await pool.end();
  });

  for (const [description, rowCount] of Object.entries({
    "all rows are received": 5,
    "more rows are available": 10_000,
  })) {
    test(`cancels a stream when the signal is aborted while the rows are processed (${description})`, async (t) => {
      const pool = await createTestPool(t);

      const controller = new AbortController();

      let processedRowCount = 0;

      await pool.transaction(async (transaction) => {
        const error = await t.throwsAsync(
          transaction.stream(
            sql.unsafe`SELECT generate_series(1, ${rowCount}::int4)`,
            async (stream) => {
              for await (const row of stream) {
                processedRowCount += row ? 1 : 0;

                // Lets the server return the rows that it has been asked for.
                await delay(100);

                controller.abort(new Error("The client disconnected."));
              }
            },
            { signal: controller.signal },
          ),
          { instanceOf: StatementCancelledError },
        );

        t.is(error?.cause?.message, "The client disconnected.");

        // The server was not running the query, i.e. the transaction did not fail.
        await t.notThrowsAsync(transaction.query(sql.unsafe`SELECT 1`));
      });

      t.is(processedRowCount, 1);

      await pool.end();
    });
  }

  test("does not call the stream handler if the signal is already aborted", async (t) => {
    const pool = await createTestPool(t);

    await pool.connect(async (connection) => {
      await t.throwsAsync(
        connection.stream(
          sql.unsafe`SELECT 1`,
          () => {
            t.fail();
          },
          { signal: AbortSignal.abort() },
        ),
        { instanceOf: StatementCancelledError },
      );
    });

    await pool.end();
  });

  test("does not leave listeners on the signal", async (t) => {
    const pool = await createTestPool(t);

    const { signal } = new AbortController();

    // One of the queries waits for a connection.
    await Promise.all([
      pool.query(sql.unsafe`SELECT 1`, { signal }),
      pool.query(sql.unsafe`SELECT 1`, { signal }),
    ]);

    await t.throwsAsync(pool.query(sql.unsafe`SELECT 1 / 0`, { signal }));

    await pool.stream(
      sql.unsafe`SELECT 1`,
      (stream) => {
        stream.on("data", () => {});
      },
      { signal },
    );

    await waitForConnectionRelease(pool);

    t.is(getEventListeners(signal, "abort").length, 0);

    await pool.end();
  });
};
