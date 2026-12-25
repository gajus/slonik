import { createPoolWithMockedQuery } from "../../../helpers.test/createPoolWithMockedQuery.js";
import { createTestRunner } from "../../../helpers.test/createTestRunner.js";
import { createPgDriverFactory } from "@slonik/pg-driver";
import { createSqlTag } from "@slonik/sql-tag";
import { setTimeout as delay } from "node:timers/promises";

const driverFactory = createPgDriverFactory();

const { test } = createTestRunner(driverFactory, "pg");

const sql = createSqlTag();

test("overrides result row (sync)", async (t) => {
  const { pool, query } = await createPoolWithMockedQuery(t.context.dsn, {
    driverFactory,
    interceptors: [
      {
        name: "foo",
        transformRow: () => {
          return {
            foo: 2,
          };
        },
      },
    ],
  });

  query.returns({
    command: "SELECT",
    fields: [],
    rowCount: 1,
    rows: [
      {
        foo: 1,
      },
    ],
    type: "QueryResult",
  });

  const result = await pool.query(sql.unsafe`SELECT 1`);

  t.deepEqual(result, {
    command: "SELECT",
    fields: [],
    notices: [],
    rowCount: 1,
    rows: [
      {
        foo: 2,
      },
    ],
    type: "QueryResult",
  });
});

test("overrides result row (async)", async (t) => {
  const { pool, query } = await createPoolWithMockedQuery(t.context.dsn, {
    driverFactory,
    interceptors: [
      {
        name: "foo",
        transformRowAsync: async () => {
          return {
            foo: 2,
          };
        },
      },
    ],
  });

  query.returns({
    command: "SELECT",
    fields: [],
    rowCount: 1,
    rows: [
      {
        foo: 1,
      },
    ],
    type: "QueryResult",
  });

  const result = await pool.query(sql.unsafe`SELECT 1`);

  t.deepEqual(result, {
    command: "SELECT",
    fields: [],
    notices: [],
    rowCount: 1,
    rows: [
      {
        foo: 2,
      },
    ],
    type: "QueryResult",
  });
});

test("transforms at most 10 rows at a time and keeps their order (async)", async (t) => {
  let activeCount = 0;
  let maximumActiveCount = 0;

  const { pool, query } = await createPoolWithMockedQuery(t.context.dsn, {
    driverFactory,
    interceptors: [
      {
        name: "foo",
        transformRowAsync: async (queryContext, actualQuery, row) => {
          maximumActiveCount = Math.max(maximumActiveCount, ++activeCount);

          // Later rows finish first.
          await delay(10 - (Number(row.foo) % 10));

          activeCount--;

          return { foo: Number(row.foo) * 2 };
        },
      },
    ],
  });

  const rows = Array.from({ length: 25 }, (_, index) => ({ foo: index }));

  query.returns({
    command: "SELECT",
    fields: [],
    rowCount: rows.length,
    rows,
    type: "QueryResult",
  });

  t.deepEqual(
    await pool.any(sql.unsafe`SELECT 1`),
    rows.map(({ foo }) => ({ foo: foo * 2 })),
  );
  t.is(maximumActiveCount, 10);
});

test("waits for the rows in progress and skips the remaining rows when a row fails (async)", async (t) => {
  const startedRows: unknown[] = [];

  let activeCount = 0;

  const { pool, query } = await createPoolWithMockedQuery(t.context.dsn, {
    driverFactory,
    interceptors: [
      {
        name: "foo",
        transformRowAsync: async (queryContext, actualQuery, row) => {
          startedRows.push(row.foo);
          activeCount++;

          try {
            if (row.foo === 3) {
              throw new Error("Invalid row.");
            }

            await delay(10);

            return row;
          } finally {
            activeCount--;
          }
        },
      },
    ],
  });

  const rows = Array.from({ length: 50 }, (_, index) => ({ foo: index }));

  query.returns({
    command: "SELECT",
    fields: [],
    rowCount: rows.length,
    rows,
    type: "QueryResult",
  });

  await t.throwsAsync(pool.any(sql.unsafe`SELECT 1`), { message: "Invalid row." });
  t.is(activeCount, 0);
  t.deepEqual(startedRows, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test("rejects when a row transformation rejects without a reason", async (t) => {
  const { pool, query } = await createPoolWithMockedQuery(t.context.dsn, {
    driverFactory,
    interceptors: [
      {
        name: "foo",
        // oxlint-disable-next-line prefer-promise-reject-errors
        transformRowAsync: () => Promise.reject(),
      },
    ],
  });

  query.returns({
    command: "SELECT",
    fields: [],
    rowCount: 1,
    rows: [{ foo: 1 }],
    type: "QueryResult",
  });

  await t.throwsAsync(pool.any(sql.unsafe`SELECT 1`), { any: true, is: undefined });
});

test("skips a row that yielded to the event loop if another row failed", async (t) => {
  const startedRows: unknown[] = [];

  const { pool, query } = await createPoolWithMockedQuery(t.context.dsn, {
    driverFactory,
    interceptors: [
      {
        name: "foo",
        transformRowAsync: async (queryContext, actualQuery, row) => {
          startedRows.push(row.foo);

          // The worker that claimed row 100 is waiting for setImmediate.
          if (row.foo === 101) {
            throw new Error("Invalid row.");
          }

          return row;
        },
      },
    ],
  });

  const rows = Array.from({ length: 102 }, (_, index) => ({ foo: index }));

  query.returns({
    command: "SELECT",
    fields: [],
    rowCount: rows.length,
    rows,
    type: "QueryResult",
  });

  await t.throwsAsync(pool.any(sql.unsafe`SELECT 1`), { message: "Invalid row." });
  t.is(startedRows.at(-1), 101);
});
