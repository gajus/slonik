/* eslint-disable id-length */

import { createPool, NotFoundError, sql, UnexpectedStateError } from "../index.js";
import type {
  ClientConfigurationInput,
  CommonQueryMethods,
  DatabasePool,
  DatabasePoolConnection,
  DatabaseTransactionConnection,
  Interceptor,
} from "../index.js";
import { createErrorWithCode } from "./createErrorWithCode.js";
import type { TestContextType } from "./createTestRunner.js";
import type { DriverFactory } from "@slonik/driver";
import type { ExecutionContext, TestFn } from "ava";
import { PassThrough } from "node:stream";
import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";

const transactionEndedError = {
  instanceOf: UnexpectedStateError,
  message: "Cannot run a query, because its transaction has ended.",
};

const transactionAbortedError = {
  instanceOf: UnexpectedStateError,
  message: /^Cannot commit the transaction, because one of its queries failed\./u,
};

const noRows = sql.unsafe`SELECT 1 WHERE false`;

const divisionByZero = sql.unsafe`SELECT 1 / 0`;

const serializationFailure = sql.unsafe`
  DO $$ BEGIN RAISE EXCEPTION USING ERRCODE = 'serialization_failure'; END $$
`;

/**
 * Records the statements that are sent using a connection that has not finished the previous statement.
 */
const detectOverlappingQueries = (
  driverFactory: DriverFactory,
  overlappingQueries: string[],
): DriverFactory => {
  return async (setup) => {
    const driver = await driverFactory(setup);

    return {
      ...driver,
      createClient: async () => {
        const client = await driver.createClient();

        let runningQuery: null | string = null;

        return {
          ...client,
          query: async (query, values, queryOptions) => {
            if (runningQuery) {
              overlappingQueries.push(`${runningQuery} / ${query}`);
            }

            runningQuery = query;

            try {
              return await client.query(query, values, queryOptions);
            } finally {
              // eslint-disable-next-line require-atomic-updates
              runningQuery = null;
            }
          },
        };
      },
    };
  };
};

export const createTransactionScopeTests = (
  test: TestFn<TestContextType>,
  driverFactory: DriverFactory,
) => {
  const setup = async (
    t: ExecutionContext<TestContextType>,
    configuration: ClientConfigurationInput = {},
  ) => {
    const overlappingQueries: string[] = [];

    const pool = await createPool(t.context.dsn, {
      driverFactory: detectOverlappingQueries(driverFactory, overlappingQueries),
      gracefulTerminationTimeout: 100,
      maxPoolSize: 1,
      ...configuration,
    });

    // Does not depend on the state of the connection that runs the transaction.
    const observer = await createPool(t.context.dsn, {
      driverFactory,
      maxPoolSize: 1,
    });

    t.teardown(async () => {
      await pool.end();
      await observer.end();
    });

    await observer.query(sql.unsafe`
      CREATE TABLE entry (
        name text NOT NULL,
        transaction_id text NOT NULL DEFAULT txid_current()::text
      )
    `);

    const queries: Array<Promise<unknown>> = [];

    return {
      /**
       * Waits for the queries that have been issued, and asserts which of the entries have been saved.
       */
      assertEntries: async (names: readonly string[], transactionCount?: number) => {
        await Promise.allSettled(queries);

        const entries = await observer.any(
          sql.type(
            z.object({ name: z.string(), transaction_id: z.string() }),
          )`SELECT name, transaction_id FROM entry ORDER BY name`,
        );

        t.deepEqual(
          entries.map((entry) => entry.name),
          names,
        );

        if (transactionCount !== undefined) {
          t.is(new Set(entries.map((entry) => entry.transaction_id)).size, transactionCount);
        }

        t.deepEqual(overlappingQueries, []);
      },
      insert: async (connection: CommonQueryMethods, name: string) => {
        const query = connection.query(sql.unsafe`INSERT INTO entry (name) VALUES (${name})`);

        queries.push(query);

        await query;
      },
      insertUsingStream: async (connection: CommonQueryMethods, name: string) => {
        const query = connection.stream(
          sql.unsafe`INSERT INTO entry (name) VALUES (${name}) RETURNING name`,
          (stream) => {
            stream.resume();
          },
        );

        queries.push(query);

        await query;
      },
      pool,
    };
  };

  /**
   * Starts work that the transaction does not wait for.
   */
  const start = <T>(work: Promise<T>): Promise<T> => {
    work.catch(() => {});

    return work;
  };

  for (const [failure, query, expectation] of [
    ["returns no rows", noRows, { instanceOf: NotFoundError }],
    ["fails", divisionByZero, { message: "division by zero" }],
  ] as const) {
    test(`does not save the queries that wait for a query that ${failure}`, async (t) => {
      const { assertEntries, insert, insertUsingStream, pool } = await setup(t);

      let lastQuery: Promise<void> | undefined;

      await t.throwsAsync(
        pool.transaction(async (transaction) => {
          const failingQuery = transaction.one(query);

          const queries = [
            insert(transaction, "a"),
            insert(transaction, "b"),
            insertUsingStream(transaction, "c"),
          ];

          lastQuery = insert(transaction, "d");

          await Promise.all([failingQuery, ...queries, lastQuery]);
        }),
        expectation,
      );

      await t.throwsAsync(async () => await lastQuery, transactionEndedError);

      await assertEntries([]);
    });

    test(`does not save the queries of a nested transaction that wait for a query that ${failure}`, async (t) => {
      const { assertEntries, insert, pool } = await setup(t);

      await pool.transaction(async (transaction) => {
        await t.throwsAsync(
          transaction.transaction(async (nestedTransaction) => {
            await Promise.all([
              nestedTransaction.one(query),
              insert(nestedTransaction, "a"),
              insert(nestedTransaction, "b"),
              insert(nestedTransaction, "c"),
            ]);
          }),
          expectation,
        );

        await insert(transaction, "parent");
      });

      await assertEntries(["parent"]);
    });
  }

  test("does not save the queries that wait for a stream", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    await t.throwsAsync(
      pool.transaction(async (transaction) => {
        await Promise.all([
          transaction.stream(sql.unsafe`SELECT generate_series(1, 300)`, async (stream) => {
            for await (const row of stream) {
              t.truthy(row);
            }
          }),
          insert(transaction, "a"),
          transaction.one(noRows),
          insert(transaction, "b"),
          insert(transaction, "c"),
        ]);
      }),
      { instanceOf: NotFoundError },
    );

    await assertEntries([]);
  });

  test("does not save the queries that are issued while the transaction is rolled back", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    const started = Promise.withResolvers<void>();

    let work: Promise<void> | undefined;

    await t.throwsAsync(
      pool.transaction(async (transaction) => {
        work = start(
          (async () => {
            for (;;) {
              await insert(transaction, "a");

              started.resolve();
            }
          })(),
        );

        await started.promise;

        throw new Error("The handler failed.");
      }),
      { message: "The handler failed." },
    );

    await t.throwsAsync(async () => await work, transactionEndedError);

    await assertEntries([]);
  });

  test("does not save the queries of a failed attempt when the transaction is retried", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    const attempts: DatabaseTransactionConnection[] = [];

    await pool.transaction(async (transaction) => {
      attempts.push(transaction);

      if (attempts.length === 1) {
        await transaction.query(serializationFailure);
      }

      await t.throwsAsync(insert(attempts[0], "a"), transactionEndedError);
      await t.throwsAsync(
        attempts[0].stream(noRows, () => {}),
        transactionEndedError,
      );
      await insert(transaction, "b");
    });

    t.is(attempts.length, 2);

    await assertEntries(["b"]);
  });

  test("does not save the queries of a failed attempt when the nested transaction is retried", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    const attempts: DatabaseTransactionConnection[] = [];

    await pool.transaction(async (transaction) => {
      await transaction.transaction(async (nestedTransaction) => {
        attempts.push(nestedTransaction);

        if (attempts.length === 1) {
          await nestedTransaction.query(serializationFailure);
        }

        await t.throwsAsync(insert(attempts[0], "a"), transactionEndedError);
        await insert(nestedTransaction, "b");
      });
    });

    t.is(attempts.length, 2);

    await assertEntries(["b"]);
  });

  test("retries a transaction while a nested transaction of the failed attempt is in progress", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    const retried = Promise.withResolvers<void>();

    const depths: number[] = [];

    let nestedTransaction: Promise<void> | undefined;

    const run = async (transaction: DatabaseTransactionConnection) => {
      depths.push(transaction.transactionDepth);

      if (depths.length % 2 === 1) {
        const started = Promise.withResolvers<void>();

        nestedTransaction = start(
          transaction.transaction(async (connection) => {
            await insert(connection, "a");

            started.resolve();

            await retried.promise;
            await insert(connection, "b");
          }),
        );

        await started.promise;

        throw createErrorWithCode("40001");
      }

      await insert(transaction, "c");

      retried.resolve();

      await t.throwsAsync(async () => await nestedTransaction, transactionEndedError);

      await insert(transaction, "d");
    };

    await pool.transaction(run);
    await pool.transaction(async (transaction) => {
      await transaction.transaction(run);
    });

    t.deepEqual(depths, [0, 0, 1, 1]);

    await assertEntries(["c", "c", "d", "d"], 2);
  });

  test("does not save the queries of a failed transaction as a part of the next transaction", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    await pool.connect(async (connection) => {
      await t.throwsAsync(
        connection.transaction(async (transaction) => {
          await Promise.all([
            transaction.one(noRows),
            insert(transaction, "a"),
            insert(transaction, "b"),
            insert(transaction, "c"),
          ]);
        }),
        { instanceOf: NotFoundError },
      );

      await connection.transaction(async (transaction) => {
        await insert(transaction, "d");
      });
    });

    await assertEntries(["d"]);
  });

  test("does not run queries that use the connection of a transaction that has ended", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    const getConnection = async (transaction: DatabaseTransactionConnection) => {
      return transaction;
    };

    await pool.connect(async (connection) => {
      const endedTransaction = await connection.transaction(getConnection);

      await connection.transaction(async (transaction) => {
        await t.throwsAsync(insert(endedTransaction, "a"), transactionEndedError);
        await t.throwsAsync(
          async () => await endedTransaction.transaction(getConnection),
          transactionEndedError,
        );
        await insert(transaction, "b");

        const endedNestedTransaction = await transaction.transaction(getConnection);

        await transaction.transaction(async (nestedTransaction) => {
          await t.throwsAsync(insert(endedNestedTransaction, "c"), transactionEndedError);
          await insert(nestedTransaction, "d");
        });
      });
    });

    await assertEntries(["b", "d"], 1);
  });

  test("does not save a nested transaction that starts while the parent transaction fails", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    let nestedTransaction: Promise<void> | undefined;

    await t.throwsAsync(
      pool.transaction(async (transaction) => {
        nestedTransaction = start(
          transaction.transaction(async (connection) => {
            await insert(connection, "a");
            await insert(connection, "b");
          }),
        );

        await insert(transaction, "c");
      }),
      { message: "Cannot run a query using parent transaction." },
    );

    await t.throwsAsync(async () => await nestedTransaction, transactionEndedError);

    await assertEntries([]);
  });

  test("a nested transaction that outlives its parent does not affect the next transaction", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    const nestedTransactionStarted = Promise.withResolvers<void>();
    const nextTransactionStarted = Promise.withResolvers<void>();

    let nestedTransaction: Promise<void> | undefined;

    await pool.connect(async (connection) => {
      await t.throwsAsync(
        connection.transaction(async (transaction) => {
          nestedTransaction = start(
            transaction.transaction(async (nestedConnection) => {
              await insert(nestedConnection, "a");

              nestedTransactionStarted.resolve();

              await nextTransactionStarted.promise;

              throw new Error("The nested transaction failed.");
            }),
          );

          await nestedTransactionStarted.promise;

          throw new Error("The parent transaction failed.");
        }),
        { message: "The parent transaction failed." },
      );

      await connection.transaction(async (transaction) => {
        await transaction.transaction(async (nestedConnection) => {
          await insert(nestedConnection, "b");

          nextTransactionStarted.resolve();

          await t.throwsAsync(async () => await nestedTransaction, {
            message: "The nested transaction failed.",
          });

          await insert(nestedConnection, "c");
        });
      });
    });

    await assertEntries(["b", "c"]);
  });

  test("a transaction that fails does not affect the preceding queries of the connection", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    await pool.connect(async (connection) => {
      // A stream that has ended does not matter.
      await connection.stream(noRows, (stream) => {
        stream.resume();
      });

      await Promise.all([
        insert(connection, "a"),
        insert(connection, "b"),
        t.throwsAsync(
          connection.transaction(async (transaction) => {
            await insert(transaction, "c");

            throw new Error("The transaction failed.");
          }),
          { message: "The transaction failed." },
        ),
        insert(connection, "d"),
      ]);
    });

    await assertEntries(["a", "b", "d"]);
  });

  test("a transaction that fails does not affect the queries that are issued at the same time", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    await pool.connect(async (connection) => {
      await Promise.all([
        t.throwsAsync(
          connection.transaction(async (transaction) => {
            await insert(transaction, "a");

            throw new Error("The transaction failed.");
          }),
          { message: "The transaction failed." },
        ),
        insert(connection, "b"),
      ]);
    });

    await assertEntries(["b"]);
  });

  for (const [description, run] of Object.entries({
    "a nested transaction": async (pool, routine) => {
      await pool.transaction(routine);
    },
    "a transaction": async (pool, routine) => {
      await pool.connect(routine);
    },
  } satisfies Record<
    string,
    (
      pool: DatabasePool,
      routine: (connection: CommonQueryMethods) => Promise<void>,
    ) => Promise<void>
  >)) {
    test(`${description} can consume a stream that is issued at the same time`, async (t) => {
      const { assertEntries, insert, pool } = await setup(t);

      await run(pool, async (connection) => {
        await insert(connection, "a");

        const output = new PassThrough({ highWaterMark: 1, objectMode: true });

        const stream = connection.stream(
          sql.unsafe`SELECT generate_series(1, 1000)`,
          (nextStream) => {
            nextStream.pipe(output);
          },
        );

        // Waits for the stream.
        const query = insert(connection, "b");

        await connection.transaction(async (transaction) => {
          t.is((await output.toArray()).length, 1_000);

          await insert(transaction, "c");
        });

        await Promise.all([stream, query]);
      });

      await assertEntries(["a", "b", "c"]);
    });
  }

  test("a nested transaction that fails does not affect the preceding queries of the parent transaction", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    await pool.transaction(async (transaction) => {
      // A stream that has ended does not matter.
      await transaction.stream(noRows, (stream) => {
        stream.resume();
      });

      await Promise.all([
        insert(transaction, "a"),
        insert(transaction, "b"),
        t.throwsAsync(
          transaction.transaction(async (nestedTransaction) => {
            await insert(nestedTransaction, "c");

            throw new Error("The nested transaction failed.");
          }),
          { message: "The nested transaction failed." },
        ),
      ]);
    });

    await assertEntries(["a", "b"], 1);
  });

  test("a nested transaction can wait for a query of the parent transaction", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    await pool.transaction(async (transaction) => {
      const query = insert(transaction, "a");

      await transaction.transaction(async (nestedTransaction) => {
        await query;
        await insert(nestedTransaction, "b");
      });
    });

    await assertEntries(["a", "b"], 1);
  });

  const slowInterceptor: Interceptor = {
    beforeQueryExecution: async () => {
      await delay(5);

      return null;
    },
    name: "slow-interceptor",
  };

  for (const [description, interceptors] of [
    ["", []],
    [" (async interceptors)", [slowInterceptor]],
  ] as const) {
    test(`waits for the queries that the handler does not wait for${description}`, async (t) => {
      const { assertEntries, insert, insertUsingStream, pool } = await setup(t, { interceptors });

      await pool.transaction(async (transaction) => {
        void insert(transaction, "a");
        void insert(transaction, "b");
        void insertUsingStream(transaction, "c");
      });

      await assertEntries(["a", "b", "c"], 1);
    });
  }

  test("waits for the queries that follow the queries that the handler does not wait for", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    await pool.transaction(async (transaction) => {
      void (async () => {
        await insert(transaction, "a");
        await insert(transaction, "b");
        await insert(transaction, "c");
      })();
    });

    await assertEntries(["a", "b", "c"], 1);
  });

  test("waits for a nested transaction that the handler does not wait for", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    const events: string[] = [];

    await pool.transaction(async (transaction) => {
      transaction.on("commit", () => {
        events.push("commit");
      });

      await insert(transaction, "a");

      void transaction.transaction(async (nestedTransaction) => {
        await insert(nestedTransaction, "b");
        await delay(20);
        await insert(nestedTransaction, "c");
      });
    });

    t.deepEqual(events, ["commit"]);

    await assertEntries(["a", "b", "c"], 1);
  });

  test("rolls back the transaction if a query that the handler does not wait for fails", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    await t.throwsAsync(
      pool.transaction(async (transaction) => {
        void start(insert(transaction, "a"));
        void start(transaction.query(divisionByZero));
        void start(insert(transaction, "b"));
      }),
      { message: "division by zero" },
    );

    await assertEntries([]);
  });

  for (const [description, fail] of [
    [
      "query",
      async (transaction) => {
        await transaction.query(divisionByZero);
      },
    ],
    [
      "stream",
      async (transaction) => {
        await transaction.stream(divisionByZero, (stream) => {
          stream.resume();
        });
      },
    ],
  ] as ReadonlyArray<[string, (transaction: DatabaseTransactionConnection) => Promise<void>]>) {
    test(`rejects the transaction if the handler catches the error of a ${description}`, async (t) => {
      const { assertEntries, insert, pool } = await setup(t);

      const events: string[] = [];

      let queryError: Error | undefined;

      const error = await t.throwsAsync(
        pool.transaction(async (transaction) => {
          transaction.on("commit", () => {
            events.push("commit");
          });

          transaction.on("rollback", () => {
            events.push("rollback");
          });

          await insert(transaction, "a");

          queryError = await t.throwsAsync(fail(transaction), { message: "division by zero" });

          // Fails, because the transaction is aborted.
          await t.throwsAsync(insert(transaction, "b"));
        }),
        transactionAbortedError,
      );

      t.is(error?.cause, queryError);
      t.deepEqual(events, ["rollback"]);

      await assertEntries([]);
    });
  }

  test("rejects the transaction if the handler of a nested transaction catches the error of a query", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    let queryError: Error | undefined;

    const error = await t.throwsAsync(
      pool.transaction(async (transaction) => {
        await insert(transaction, "a");

        await transaction.transaction(async (nestedTransaction) => {
          queryError = await t.throwsAsync(nestedTransaction.query(divisionByZero));
        });
      }),
      transactionAbortedError,
    );

    t.is(error?.cause, queryError);

    await assertEntries([]);
  });

  test("commits a transaction that recovers from the error of a query", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    await pool.transaction(async (transaction) => {
      await insert(transaction, "a");

      await t.throwsAsync(
        transaction.transaction(async (nestedTransaction) => {
          await nestedTransaction.query(divisionByZero);
        }),
      );

      await transaction.query(sql.unsafe`SAVEPOINT custom`);
      await t.throwsAsync(transaction.query(divisionByZero));
      await transaction.query(sql.unsafe`ROLLBACK TO SAVEPOINT custom`);
    });

    await assertEntries(["a"]);
  });

  test("identifies the query because of which the transaction cannot be committed", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    let queryError: Error | undefined;

    const error = await t.throwsAsync(
      pool.transaction(async (transaction) => {
        await insert(transaction, "a");

        // The transaction recovers from this error.
        await transaction.query(sql.unsafe`SAVEPOINT custom`);
        await t.throwsAsync(transaction.query(divisionByZero));
        await transaction.query(sql.unsafe`ROLLBACK TO SAVEPOINT custom`);

        queryError = await t.throwsAsync(transaction.query(sql.unsafe`SELECT 'a'::int4`));
      }),
      transactionAbortedError,
    );

    t.is(error?.cause, queryError);

    await assertEntries([]);
  });

  test("retries a transaction if the handler catches a serialization failure", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    let attempt = 0;

    await pool.transaction(async (transaction) => {
      attempt++;

      await insert(transaction, `attempt ${attempt}`);

      if (attempt === 1) {
        await t.throwsAsync(transaction.query(serializationFailure));
      }
    });

    await assertEntries(["attempt 2"]);
  });

  test("rolls back the nested transaction if a query that the handler does not wait for fails", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    await pool.transaction(async (transaction) => {
      await t.throwsAsync(
        transaction.transaction(async (nestedTransaction) => {
          void start(insert(nestedTransaction, "a"));
          void start(nestedTransaction.query(divisionByZero));
          void start(insert(nestedTransaction, "b"));
        }),
        { message: "division by zero" },
      );

      await insert(transaction, "c");
    });

    await assertEntries(["c"]);
  });

  test("rolls back the transaction if an interceptor rejects a query that the handler does not wait for", async (t) => {
    const { assertEntries, insert, pool } = await setup(t, {
      interceptors: [
        {
          beforeQueryExecution: async (context) => {
            await delay(5);

            if (context.originalQuery.sql === noRows.sql) {
              throw new Error("The interceptor failed.");
            }

            return null;
          },
          name: "interceptor",
        },
      ],
    });

    await t.throwsAsync(
      pool.transaction(async (transaction) => {
        await insert(transaction, "a");

        void start(transaction.query(noRows));
      }),
      { message: "The interceptor failed." },
    );

    await assertEntries([]);
  });

  test("commits a transaction if the result of a query that the handler does not wait for is rejected", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    let query: Promise<unknown> | undefined;

    await pool.transaction(async (transaction) => {
      await insert(transaction, "a");

      query = start(transaction.one(noRows));
    });

    await t.throwsAsync(async () => await query, { instanceOf: NotFoundError });

    await assertEntries(["a"]);
  });

  test("commits a transaction that uses a result that is produced by an interceptor", async (t) => {
    const { assertEntries, insert, pool } = await setup(t, {
      interceptors: [
        {
          beforeQueryExecution: async (context) => {
            return context.originalQuery.sql === noRows.sql
              ? {
                  command: "SELECT",
                  fields: [],
                  notices: [],
                  rowCount: 0,
                  rows: [],
                  type: "QueryResult",
                }
              : null;
          },
          name: "interceptor",
        },
      ],
    });

    await pool.transaction(async (transaction) => {
      await transaction.any(noRows);
      await insert(transaction, "a");

      await transaction.transaction(async (nestedTransaction) => {
        void nestedTransaction.any(noRows);

        await insert(nestedTransaction, "b");
      });
    });

    await assertEntries(["a", "b"], 1);
  });

  test("commits a transaction whose handler returns while a query is in progress", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    const result = await pool.transaction(async (transaction) => {
      await insert(transaction, "a");

      return await Promise.race([
        transaction.query(sql.unsafe`SELECT pg_sleep(0.1)`),
        delay(20, "timeout"),
      ]);
    });

    t.is(result, "timeout");

    await assertEntries(["a"]);
  });

  test("does not wait for the consumer of a stream", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    const query = sql.unsafe`SELECT generate_series(1, 20)`;
    const output = new PassThrough({ highWaterMark: 1, objectMode: true });

    await pool.transaction(async (transaction) => {
      await insert(transaction, "a");

      void transaction.stream(query, (stream) => {
        stream.pipe(output);
      });
    });

    t.is((await output.toArray()).length, 20);

    await t.throwsAsync(
      pool.transaction(async (transaction) => {
        await insert(transaction, "b");

        await Promise.all([
          transaction.stream(query, async () => {
            await new Promise(() => {});
          }),
          (async () => {
            await delay(20);

            throw new Error("The handler failed.");
          })(),
        ]);
      }),
      { message: "The handler failed." },
    );

    await assertEntries(["a"]);
  });

  test("queries that use the connection of a transaction inside of the transaction are a part of it", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    await pool.connect(async (connection) => {
      await t.throwsAsync(
        connection.transaction(async () => {
          await Promise.all([
            connection.one(noRows),
            insert(connection, "a"),
            insert(connection, "b"),
            insert(connection, "c"),
          ]);
        }),
        { instanceOf: NotFoundError },
      );

      const transactionEnded = Promise.withResolvers<void>();

      let work: Promise<void> | undefined;

      await connection.transaction(async (transaction) => {
        await insert(transaction, "d");

        await t.throwsAsync(
          transaction.transaction(async () => {
            await Promise.all([
              connection.one(noRows),
              insert(connection, "a"),
              insert(connection, "b"),
              insert(connection, "c"),
            ]);
          }),
          { instanceOf: NotFoundError },
        );

        void insert(connection, "e");

        work = (async () => {
          await transactionEnded.promise;
          await insert(connection, "f");
        })();
      });

      await assertEntries(["d", "e"], 1);

      transactionEnded.resolve();

      await work;
    });

    await assertEntries(["d", "e", "f"], 2);
  });

  test("queries that use the connection of a transaction outside of the transaction do not depend on it", async (t) => {
    const { assertEntries, insert } = await setup(t);

    // Does not use the pool of `setup`, because the transaction ends without waiting for these queries.
    const pool = await createPool(t.context.dsn, {
      driverFactory,
      maxPoolSize: 1,
    });

    await pool.connect(async (connection) => {
      const streamStarted = Promise.withResolvers<void>();
      const queryIssued = Promise.withResolvers<void>();

      const transaction = start(
        connection.transaction(async (transactionConnection) => {
          await insert(transactionConnection, "a");

          void start(
            transactionConnection.stream(
              sql.unsafe`SELECT generate_series(1, 300)`,
              async (stream) => {
                streamStarted.resolve();

                await queryIssued.promise;

                stream.resume();
              },
            ),
          );

          await queryIssued.promise;

          throw new Error("The transaction failed.");
        }),
      );

      await streamStarted.promise;

      // Waits for the stream, i.e. the transaction fails before this query starts.
      const query = insert(connection, "b");

      queryIssued.resolve();

      await t.throwsAsync(transaction, { message: "The transaction failed." });
      await query;
    });

    await pool.end();

    await assertEntries(["b"]);
  });

  test("asynchronous listeners of the commit event can use the connection that ran the transaction", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    await pool.connect(async (connection) => {
      const queries: Array<Promise<void>> = [];

      await connection.transaction(async (transaction) => {
        transaction.on("commit", () => {
          queries.push(
            (async () => {
              await null;
              await insert(connection, "listener");
            })(),
          );
        });

        await insert(transaction, "transaction");
      });

      await Promise.all(queries);
    });

    await assertEntries(["listener", "transaction"], 2);
  });

  test("listeners of the commit event can use the connection of the transaction", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    await pool.connect(async (connection) => {
      const queries: Array<Promise<void>> = [];

      let attempt = 0;

      await connection.transaction(async (transaction) => {
        const name = `attempt ${++attempt}`;

        // The listener of the first attempt is called too.
        transaction.on("commit", () => {
          queries.push(insert(transaction, name));
        });

        if (attempt === 1) {
          await transaction.query(serializationFailure);
        }

        await insert(transaction, "transaction");
      });

      await Promise.all(queries);
    });

    await assertEntries(["attempt 1", "attempt 2", "transaction"], 3);
  });

  test("listeners of the rollback event can use the connection of the transaction", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    await pool.connect(async (connection) => {
      const queries: Array<Promise<void>> = [];

      let attempt = 0;

      await connection.transaction(async (transaction) => {
        if (++attempt === 1) {
          transaction.on("rollback", () => {
            queries.push(insert(transaction, "listener"));
          });

          await transaction.query(serializationFailure);
        }

        await insert(transaction, "transaction");
      });

      await Promise.all(queries);
    });

    await assertEntries(["listener", "transaction"], 2);
  });

  test("listeners of the rollbackToSavepoint event can use the connection of the nested transaction", async (t) => {
    const { assertEntries, insert, pool } = await setup(t);

    await pool.transaction(async (transaction) => {
      await t.throwsAsync(
        transaction.transaction(async (nestedTransaction) => {
          nestedTransaction.on("rollbackToSavepoint", () => {
            void insert(nestedTransaction, "listener");
          });

          await insert(nestedTransaction, "nested transaction");

          throw new Error("The nested transaction failed.");
        }),
        { message: "The nested transaction failed." },
      );

      await insert(transaction, "transaction");
    });

    await assertEntries(["listener", "transaction"], 1);
  });

  test("interceptors can use a transaction to run queries before the query", async (t) => {
    const query = sql.unsafe`SELECT 1`;

    let connection: DatabasePoolConnection | undefined;

    const { assertEntries, insert, pool } = await setup(t, {
      interceptors: [
        {
          afterPoolConnection: async (context, nextConnection) => {
            connection = nextConnection;

            return null;
          },
          beforeQueryExecution: async (context) => {
            if (context.originalQuery.sql === query.sql) {
              await connection?.transaction(async (transaction) => {
                await insert(transaction, "a");
              });
            }

            return null;
          },
          name: "interceptor",
        },
      ],
    });

    await pool.query(query);

    await assertEntries(["a"]);
  });
};
