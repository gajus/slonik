/* eslint-disable id-length */
/* cspell:ignore tstzrange */

import {
  BackendTerminatedError,
  CheckExclusionConstraintViolationError,
  CheckIntegrityConstraintViolationError,
  createNumericTypeParser,
  createPool,
  createSqlTag,
  DatabaseError,
  ForeignKeyIntegrityConstraintViolationError,
  IdleTransactionTimeoutError,
  InputSyntaxError,
  InvalidInputError,
  NotFoundError,
  NotNullIntegrityConstraintViolationError,
  runOutsideTransaction,
  SchemaValidationError,
  sql,
  StatementCancelledError,
  StatementTimeoutError,
  TupleMovedToAnotherPartitionError,
  UnexpectedForeignConnectionError,
  UnexpectedStateError,
  UniqueIntegrityConstraintViolationError,
} from "../index.js";
import type {
  CommonQueryMethods,
  DatabasePool,
  DriverTypeParser,
  Interceptor,
  Query,
  QueryContext,
  QueryResultRow,
  TransactionOptions,
} from "../index.js";
import { createErrorWithCode } from "./createErrorWithCode.js";
import type { TestContextType } from "./createTestRunner.js";
import { waitForConnectionRelease } from "./waitForConnectionRelease.js";
import type { DriverFactory } from "@slonik/driver";
import type { TestFn } from "ava";
import { setTimeout as delay } from "node:timers/promises";
import * as sinon from "sinon";
import { z } from "zod";

const createTextTypeParser = (name: string): DriverTypeParser => {
  return {
    name,
    parse: (value) => {
      return value;
    },
  };
};

export const createIntegrationTests = (
  test: TestFn<TestContextType>,
  driverFactory: DriverFactory,
) => {
  test("does not allow to reference a non-transaction connection inside of a transaction", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const error = await t.throwsAsync(
      pool.transaction(async () => {
        await pool.query(sql.unsafe`SELECT 1`);
      }),
    );

    t.true(error instanceof UnexpectedForeignConnectionError);
  });

  test("allows to reference a non-transaction connection inside of a transaction (foreignConnections: allow)", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
      foreignConnections: "allow",
    });

    await t.notThrowsAsync(
      pool.transaction(async () => {
        await pool.query(sql.unsafe`SELECT 1`);
      }),
    );
  });

  test("does not allow to reference a non-transaction connection inside of a retried transaction", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    let attempt = 0;

    const error = await t.throwsAsync(
      pool.transaction(async () => {
        attempt++;

        if (attempt === 1) {
          // Transaction Rollback class errors cause the transaction to be retried.
          throw createErrorWithCode("40P01");
        }

        await pool.query(sql.unsafe`SELECT 1`);
      }),
    );

    t.is(attempt, 2);
    t.true(error instanceof UnexpectedForeignConnectionError);
  });

  test("allows to reference a non-transaction connection from async work that outlives the transaction", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    let lateQuery: Promise<unknown> = Promise.resolve("not started");

    await pool.transaction(async (transactionConnection) => {
      await transactionConnection.query(sql.unsafe`SELECT 1`);

      // Started inside of the transaction (so it inherits the transaction's async context),
      // but runs after the transaction has been committed.
      lateQuery = delay(50)
        .then(async () => {
          return await pool.query(sql.unsafe`SELECT 1`);
        })
        .then(
          () => "ok",
          (error: unknown) => error,
        );
    });

    t.is(await lateQuery, "ok");
  });

  test("allows to reference a non-transaction connection from a commit event listener", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    let listenerQuery: Promise<unknown> = Promise.resolve("not started");

    await pool.transaction(async (transactionConnection) => {
      transactionConnection.on("commit", () => {
        listenerQuery = pool.query(sql.unsafe`SELECT 1`).then(
          () => "ok",
          (error: unknown) => error,
        );
      });

      await transactionConnection.query(sql.unsafe`SELECT 1`);
    });

    t.is(await listenerQuery, "ok");
  });

  test("allows to reference a non-transaction connection from a rollback event listener", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    let listenerQuery: Promise<unknown> = Promise.resolve("not started");

    await t.throwsAsync(
      pool.transaction(async (transactionConnection) => {
        transactionConnection.on("rollback", () => {
          listenerQuery = pool.query(sql.unsafe`SELECT 1`).then(
            () => "ok",
            (error: unknown) => error,
          );
        });

        throw new Error("foo");
      }),
      {
        message: "foo",
      },
    );

    t.is(await listenerQuery, "ok");
  });

  test("allows to reference a non-transaction connection inside of a transaction using runOutsideTransaction", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await t.throwsAsync(
      pool.transaction(async () => {
        await runOutsideTransaction(async () => {
          await pool.query(sql.unsafe`INSERT INTO person (name) VALUES ('foo')`);
        });

        throw new Error("foo");
      }),
      {
        message: "foo",
      },
    );

    // The insert did not use the transaction's connection, so the rollback did not undo it.
    t.is(await pool.oneFirst(sql.unsafe`SELECT count(*)::int4 FROM person`), 1);
  });

  // Fails to process the row with `id` 2, like a result parser interceptor does for an invalid row.
  const createFailRowInterceptor = (
    interceptorMethod: "transformRow" | "transformRowAsync",
  ): Interceptor => {
    const failRow = (query: Query, row: QueryResultRow) => {
      if (row.id === 2) {
        throw new SchemaValidationError(query, row, []);
      }

      return row;
    };

    return interceptorMethod === "transformRow"
      ? {
          name: "fail-row",
          transformRow: (queryContext, query, row) => {
            return failRow(query, row);
          },
        }
      : {
          name: "fail-row",
          transformRowAsync: async (queryContext, query, row) => {
            return failRow(query, row);
          },
        };
  };

  const failingStreamQuery = sql.unsafe`SELECT generate_series(1, 10000) AS id`;

  for (const [interceptorMethod, consumer] of [
    ["transformRow", "data event listener"],
    ["transformRowAsync", "data event listener"],
    ["transformRow", "async iterator"],
  ] as const) {
    test(`stream rejects with the error of a ${interceptorMethod} interceptor (${consumer})`, async (t) => {
      const pool = await createPool(t.context.dsn, {
        driverFactory,
        interceptors: [createFailRowInterceptor(interceptorMethod)],
        maxPoolSize: 1,
      });

      const firstConnectionPid = await pool.oneFirst(sql.unsafe`SELECT pg_backend_pid()`);

      await t.throwsAsync(
        consumer === "data event listener"
          ? pool.stream(failingStreamQuery, (stream) => {
              stream.on("data", () => {});
            })
          : pool.stream(failingStreamQuery, async (stream) => {
              for await (const row of stream) {
                t.truthy(row);
              }
            }),
        {
          instanceOf: SchemaValidationError,
        },
      );

      // The connection is returned to the pool (the stream is closed) and can be used again.
      t.is(await pool.oneFirst(sql.unsafe`SELECT pg_backend_pid()`), firstConnectionPid);

      t.deepEqual(await pool.anyFirst(sql.unsafe`SELECT generate_series(1, 3)`), [1, 2, 3]);

      await pool.end();
    });
  }

  test("does not retry a stream after a serialization failure", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    // The sequence advances even when the query fails, so a retry would succeed.
    await pool.query(sql.unsafe`CREATE SEQUENCE rows_read`);
    await pool.query(sql.unsafe`
      CREATE FUNCTION fail_once(id INTEGER) RETURNS INTEGER
      LANGUAGE plpgsql
      AS
      $$
      BEGIN
        IF nextval('rows_read') = 250 THEN
          RAISE EXCEPTION USING ERRCODE = 'serialization_failure';
        END IF;

        RETURN id;
      END;
      $$;
    `);

    let handlerCalls = 0;
    const ids: number[] = [];

    await t.throwsAsync(
      pool.stream(
        sql.type(z.object({ id: z.number() }))`
          SELECT fail_once(id) AS id FROM generate_series(1, 300) AS id
        `,
        async (stream) => {
          handlerCalls++;

          for await (const row of stream) {
            ids.push(row.data.id);
          }
        },
      ),
      { code: "40001" },
    );

    t.is(handlerCalls, 1);
    t.true(ids.length > 0);
    t.is(new Set(ids).size, ids.length);

    await pool.end();
  });

  test("rolls back a transaction in which a stream failed to process a row", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
      interceptors: [createFailRowInterceptor("transformRow")],
      maxPoolSize: 1,
    });

    await t.throwsAsync(
      pool.transaction(async (transaction) => {
        await transaction.query(sql.unsafe`INSERT INTO person (name) VALUES ('foo')`);

        await transaction.stream(failingStreamQuery, (stream) => {
          stream.on("data", () => {});
        });
      }),
      {
        instanceOf: SchemaValidationError,
      },
    );

    t.is(await pool.oneFirst(sql.unsafe`SELECT count(*)::int4 FROM person`), 0);

    await pool.end();
  });

  test("runs queries using a connection after a stream failed to process a row", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
      interceptors: [createFailRowInterceptor("transformRow")],
      maxPoolSize: 1,
    });

    await pool.connect(async (connection) => {
      await t.throwsAsync(
        connection.stream(failingStreamQuery, (stream) => {
          stream.on("data", () => {});
        }),
        {
          instanceOf: SchemaValidationError,
        },
      );

      t.is(await connection.oneFirst(sql.unsafe`SELECT 1`), 1);
    });

    await pool.end();
  });

  test("runs queries using a connection after a stream handler throws", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const result = await pool.connect(async (connection) => {
      await t.throwsAsync(
        connection.stream(sql.unsafe`SELECT generate_series(1, 300)`, () => {
          throw new Error("Cannot process the stream.");
        }),
        {
          message: "Cannot process the stream.",
        },
      );

      return await connection.oneFirst(sql.unsafe`SELECT 1`, { statementTimeout: 1_000 });
    });

    t.is(result, 1);

    await pool.end();
  });

  test("streams data", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
      maximumPoolSize: 1,
    });

    const onData = sinon.spy();

    await Promise.all([
      pool.stream(sql.unsafe`SELECT * FROM (VALUES (1), (2)) as t(id)`, (stream) => {
        stream.on("data", onData);
      }),
    ]);

    t.true(onData.calledTwice);

    t.deepEqual(onData.firstCall.args, [
      {
        data: {
          id: 1,
        },
        fields: [
          {
            dataTypeId: 23,
            name: "id",
          },
        ],
      },
    ]);
  });

  test("inserts and retrieves bigint", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const result = await pool.oneFirst(sql.unsafe`
      SELECT ${9_007_199_254_740_999n}::bigint
    `);

    t.is(result, 9_007_199_254_740_999n);

    await pool.end();
  });

  test("produces error if multiple statements are passed as the query input (without parameters)", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const error = await t.throwsAsync(
      pool.query(sql.unsafe`
        SELECT 1; SELECT 2;
      `),
    );

    t.true(error instanceof InvalidInputError);
  });

  // The difference between this test and the previous one is that this one is expected to fail before the query is executed.
  // In case of pg driver, that is because of the { queryMode: 'extended' } setting.
  test("produces error if multiple statements are passed as the query input (with parameters)", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const error = await t.throwsAsync(
      pool.query(sql.unsafe`
        SELECT ${1}; SELECT ${2};
      `),
    );

    // The actual error is going to be driver specific, e.g.: 'cannot insert multiple commands into a prepared statement'.
    // However, Slonik will require compatible drivers to throw InputSyntaxError.
    t.true(error instanceof InputSyntaxError);
  });

  test("NotNullIntegrityConstraintViolationError identifies the table and column", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const error: Error | undefined = await t.throwsAsync(
      pool.any(sql.unsafe`
        INSERT INTO person (name) VALUES (null)
      `),
    );

    t.true(error instanceof NotNullIntegrityConstraintViolationError);

    const notNullIntegrityConstraintViolationError =
      error as NotNullIntegrityConstraintViolationError;

    t.is(notNullIntegrityConstraintViolationError?.table, "person");
    t.is(notNullIntegrityConstraintViolationError?.column, "name");
    t.deepEqual(notNullIntegrityConstraintViolationError?.columns, ["name"]);
  });

  test("properly handles terminated connections", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await Promise.all([
      pool.connect(() => Promise.resolve()),
      pool.connect(() => Promise.resolve()),
    ]);

    await t.notThrowsAsync(
      pool.query(sql.unsafe`
        SELECT pg_terminate_backend(pid)
        FROM pg_stat_activity
        WHERE pid != pg_backend_pid()
      `),
    );
  });

  test("produces syntax error with the original SQL", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const error: Error | undefined = await t.throwsAsync(pool.any(sql.unsafe`SELECT WHERE`));

    t.true(error instanceof InputSyntaxError);

    const inputSyntaxError = error as InputSyntaxError;

    t.is(inputSyntaxError?.sql, "SELECT WHERE");

    await pool.end();
  });

  test("emits thrown errors", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const onError = sinon.spy();

    pool.on("error", onError);

    await t.throwsAsync(pool.any(sql.unsafe`SELECT WHERE`));

    t.is(onError.callCount, 1);
    t.true(onError.firstCall.args[0] instanceof InputSyntaxError);
  });

  const missingColumnQuery = sql.unsafe`SELECT missing_column FROM person WHERE id = ${1}`;

  const missingColumnRoutines: Record<string, (pool: DatabasePool) => Promise<unknown>> = {
    connection: async (pool) => {
      return await pool.connect(async (connection) => {
        return await connection.one(missingColumnQuery);
      });
    },
    "nested transaction": async (pool) => {
      return await pool.transaction(async (transaction) => {
        return await transaction.transaction(async (nestedTransaction) => {
          return await nestedTransaction.one(missingColumnQuery);
        });
      });
    },
    pool: async (pool) => {
      return await pool.one(missingColumnQuery);
    },
    stream: async (pool) => {
      return await pool.stream(missingColumnQuery, (stream) => {
        stream.resume();
      });
    },
    transaction: async (pool) => {
      return await pool.transaction(async (transaction) => {
        return await transaction.one(missingColumnQuery);
      });
    },
  };

  for (const [description, routine] of Object.entries(missingColumnRoutines)) {
    for (const tracing of [false, true]) {
      test(`errors identify the query and the code that ran it (${description}, tracing: ${tracing})`, async (t) => {
        const pool = await createPool(t.context.dsn, {
          driverFactory,
          tracing,
        });

        const findPerson = async () => {
          return await routine(pool);
        };

        const error = await t.throwsAsync<DatabaseError>(findPerson(), {
          code: "42703",
          instanceOf: DatabaseError,
          message: 'column "missing_column" does not exist',
          name: "DatabaseError",
        });

        t.is(error?.sql, "SELECT missing_column FROM person WHERE id = $1");
        t.regex(error?.stack ?? "", /^DatabaseError: column "missing_column" does not exist\n/u);
        t.regex(error?.stack ?? "", /at async findPerson /u);

        await pool.end();
      });
    }
  }

  test("errors that describe the result of a query identify the code that ran it", async (t) => {
    const interceptor: Interceptor = {
      name: "test",
      transformRowAsync: async (queryContext, query, row) => {
        // The rows are transformed by a queue, i.e. not by the code that ran the query.
        await delay(1);

        throw new SchemaValidationError(query, row, []);
      },
    };

    const pool = await createPool(t.context.dsn, {
      driverFactory,
      interceptors: [interceptor],
      tracing: true,
    });

    const findPerson = async (personId: number) => {
      return await pool.one(sql.unsafe`SELECT 1 AS id WHERE 1 = ${personId}`);
    };

    const notFoundError = await t.throwsAsync(findPerson(2), { instanceOf: NotFoundError });

    t.regex(notFoundError?.stack ?? "", /^NotFoundError: Query returned no rows\.\n/u);
    t.regex(notFoundError?.stack ?? "", /at async findPerson /u);

    const validationError = await t.throwsAsync(findPerson(1), {
      instanceOf: SchemaValidationError,
    });

    // The code that created the error remains in the stack trace.
    t.regex(validationError?.stack ?? "", /at transformRowAsync .*at async findPerson /su);

    await pool.end();
  });

  test("the error of a failed commit identifies the statement and the code that ran the transaction", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await pool.query(sql.unsafe`
      CREATE TABLE pet (
        owner_id integer REFERENCES person (id) DEFERRABLE INITIALLY DEFERRED
      )
    `);

    const adoptPet = async () => {
      await pool.transaction(async (transaction) => {
        await transaction.query(sql.unsafe`INSERT INTO pet (owner_id) VALUES (1)`);
      });
    };

    const error = await t.throwsAsync<ForeignKeyIntegrityConstraintViolationError>(adoptPet(), {
      code: "23503",
      instanceOf: ForeignKeyIntegrityConstraintViolationError,
    });

    t.is(error?.sql, "COMMIT");
    t.regex(error?.stack ?? "", /at async adoptPet /u);

    await pool.end();
  });

  test("the error of a query that is not allowed to run identifies the query and the code that ran it", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const findPerson = async () => {
      return await pool.one(sql.unsafe`SELECT ${1}::int4 AS id`);
    };

    const error = await t.throwsAsync(pool.transaction(findPerson), {
      instanceOf: UnexpectedForeignConnectionError,
    });

    t.is(error?.sql, "SELECT $1::int4 AS id");
    t.regex(error?.stack ?? "", /at async findPerson /u);

    await pool.end();
  });

  test("the error of a terminated connection identifies the query that was in progress", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const terminatePersonQuery = async () => {
      return await pool.transaction(async (transaction) => {
        return await transaction.query(
          sql.unsafe`SELECT pg_terminate_backend(pg_backend_pid()), ${1}::int4`,
        );
      });
    };

    const error = await t.throwsAsync(terminatePersonQuery(), {
      instanceOf: BackendTerminatedError,
    });

    t.is(error?.sql, "SELECT pg_terminate_backend(pg_backend_pid()), $1::int4");
    t.regex(error?.stack ?? "", /at async terminatePersonQuery /u);

    await pool.end();
  });

  test("interceptors and event listeners receive errors that identify the query", async (t) => {
    const queryExecutionError = sinon.stub().returns(null);

    const pool = await createPool(t.context.dsn, {
      driverFactory,
      interceptors: [
        {
          name: "test",
          queryExecutionError,
          transformQuery: (queryContext: QueryContext, query: Query): Query => {
            return {
              ...query,
              sql: `${query.sql} /* transformed */`,
            };
          },
        },
      ],
    });

    const onError = sinon.spy();

    pool.on("error", onError);

    const findPerson = async () => {
      return await pool.one(missingColumnQuery);
    };

    const error = await t.throwsAsync(findPerson(), { instanceOf: DatabaseError });

    // This is the query that the database received.
    t.is(error?.sql, "SELECT missing_column FROM person WHERE id = $1 /* transformed */");

    t.is(queryExecutionError.firstCall.args[2], error);
    t.true(onError.calledOnceWithExactly(error));

    await pool.end();
  });

  test("does not modify errors that are not thrown by Slonik", async (t) => {
    const parserError = new TypeError("Unexpected value.");
    const handlerError = new TypeError("Unexpected row.");

    const parserErrorStack = parserError.stack;
    const handlerErrorStack = handlerError.stack;

    const pool = await createPool(t.context.dsn, {
      driverFactory,
      typeParsers: [
        {
          name: "int4",
          parse: () => {
            throw parserError;
          },
        },
      ],
    });

    t.is(await t.throwsAsync(pool.any(sql.unsafe`SELECT 1::int4`)), parserError);
    t.false("sql" in parserError);

    t.is(
      await t.throwsAsync(
        pool.stream(sql.unsafe`SELECT 'foo'`, async () => {
          throw handlerError;
        }),
      ),
      handlerError,
    );
    t.false("sql" in handlerError);
    t.is(handlerError.stack, handlerErrorStack);

    // `pg` replaces the stack trace of the errors that it rejects a query with.
    t.not(parserErrorStack, undefined);

    await pool.end();
  });

  test("captureStackTrace includes the code that ran the query", async (t) => {
    const stackTraces: Array<QueryContext["stackTrace"]> = [];

    const pool = await createPool(t.context.dsn, {
      captureStackTrace: true,
      driverFactory,
      interceptors: [
        {
          beforeQueryExecution: (queryContext) => {
            stackTraces.push(queryContext.stackTrace);

            return null;
          },
          name: "test",
        },
      ],
    });

    const findPerson = async () => {
      return await pool.maybeOne(sql.unsafe`SELECT id FROM person`);
    };

    await findPerson();

    t.is(stackTraces.length, 1);
    t.true(stackTraces[0]?.some(({ functionName }) => functionName === "findPerson"));

    await pool.end();
  });

  test("retrieves correct infinity values (with timezone)", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await pool.any(sql.unsafe`
      INSERT INTO person (name, updated_at) VALUES ('foo', 'infinity'), ('bar', '-infinity');
    `);

    const result = await pool.any(sql.unsafe`
      SELECT name, updated_at
      FROM person
      ORDER BY name ASC;
    `);

    t.deepEqual(result, [
      {
        name: "bar",
        updated_at: Number.NEGATIVE_INFINITY,
      },
      {
        name: "foo",
        updated_at: Number.POSITIVE_INFINITY,
      },
    ]);

    await pool.end();
  });

  test("retrieves correct infinity values (without timezone)", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await pool.any(sql.unsafe`
      INSERT INTO person (name, updated_no_tz_at) VALUES ('foo', 'infinity'), ('bar', '-infinity');
    `);

    const result = await pool.any(sql.unsafe`
      SELECT name, updated_no_tz_at
      FROM person
      ORDER BY name ASC;
    `);

    t.deepEqual(result, [
      {
        name: "bar",
        updated_no_tz_at: Number.NEGATIVE_INFINITY,
      },
      {
        name: "foo",
        updated_no_tz_at: Number.POSITIVE_INFINITY,
      },
    ]);

    await pool.end();
  });

  test("inserting records using jsonb_to_recordset", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const persons = await pool.any(sql.unsafe`
      INSERT INTO person
      (
        name,
        tags
      )
      SELECT *
      FROM jsonb_to_recordset(${sql.jsonb([
        {
          name: "foo",
          tags: ["a", "b", "c"],
        },
      ])}) AS t(name text, tags text[])
      RETURNING
        name,
        tags
    `);

    t.deepEqual(persons, [
      {
        name: "foo",
        tags: ["a", "b", "c"],
      },
    ]);

    await pool.end();
  });

  test("re-routes query to a different pool", async (t) => {
    const readOnlyBeforeTransformQuery = sinon.stub().resolves(null);
    const beforeTransformQuery = sinon.stub().throws();

    const readOnlyPool = await createPool(t.context.dsn, {
      driverFactory,
      interceptors: [
        {
          beforeTransformQuery: readOnlyBeforeTransformQuery,
          name: "foo",
        },
      ],
    });

    const pool = await createPool(t.context.dsn, {
      driverFactory,
      interceptors: [
        {
          beforePoolConnection: () => {
            return readOnlyPool;
          },
          beforeTransformQuery,
          name: "foo",
        },
      ],
    });

    await pool.query(sql.unsafe`
      SELECT 1
    `);

    t.true(readOnlyBeforeTransformQuery.calledOnce);
    t.true(beforeTransformQuery.notCalled);

    await pool.end();
  });

  test("validates results using zod (passes)", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const result = await pool.one(sql.type(
      z.object({
        foo: z.string(),
      }),
    )`
      SELECT 'bar' foo
    `);

    t.like(result, {
      foo: "bar",
    });

    await pool.end();
  });

  // We have to test serialization due to the use of different drivers (pg and postgres).
  test("serializes json", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const result = await pool.oneFirst(sql.unsafe`
      SELECT ${sql.json({
        bar: "baz",
      })} foo
    `);

    t.like(result, {
      bar: "baz",
    });

    await pool.end();
  });

  // The current logic is that whatever is passed to typeParsers
  // is appended to the default type parser. The default parser
  // returns numerics as a number. Therefore, this test is failing.
  // We should consider removing any default type parsers,
  // and require that user explicitly provide them.
  test.skip("returns numerics as strings by default", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
      typeParsers: [],
    });

    const result = await pool.oneFirst(sql.unsafe`
      SELECT 1::numeric foo
    `);

    t.is(result, "1");

    await pool.end();
  });

  test("parses numerics as floats", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
      typeParsers: [createNumericTypeParser()],
    });

    const result = await pool.oneFirst(sql.unsafe`
      SELECT 1::numeric foo
    `);

    t.is(result, 1);

    await pool.end();
  });

  test("overrides type parsers using a sql tag", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const textSql = createSqlTag({
      typeParsers: [createTextTypeParser("numeric"), createTextTypeParser("timestamp")],
    });

    const selection = sql.fragment`
      SELECT
        12345678901234567890.123456789::numeric "total",
        '2026-01-02 03:04:05.123456'::timestamp "issuedAt",
        1::int8 "count"
    `;

    t.deepEqual(await pool.one(textSql.unsafe`${selection}`), {
      count: 1n,
      issuedAt: "2026-01-02 03:04:05.123456",
      total: "12345678901234567890.123456789",
    });

    // Queries created with other tags continue to use the pool's type parsers.
    t.deepEqual(await pool.one(sql.unsafe`${selection}`), {
      count: 1n,
      issuedAt: Date.parse("2026-01-02 03:04:05.123456 UTC"),
      total: Number.parseFloat("12345678901234567890.123456789"),
    });

    await pool.end();
  });

  test("overrides type parsers using a sql tag (connection and transaction)", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const textSql = createSqlTag({
      typeParsers: [createTextTypeParser("numeric")],
    });

    await pool.connect(async (connection) => {
      t.is(await connection.oneFirst(textSql.unsafe`SELECT 1.5::numeric`), "1.5");
      t.is(await connection.oneFirst(sql.unsafe`SELECT 1.5::numeric`), 1.5);
    });

    await pool.transaction(async (transaction) => {
      t.is(await transaction.oneFirst(textSql.unsafe`SELECT 1.5::numeric`), "1.5");
      t.is(await transaction.oneFirst(sql.unsafe`SELECT 1.5::numeric`), 1.5);
    });

    await pool.end();
  });

  test("applies sql tag type parsers to arrays of the type", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const textSql = createSqlTag({
      typeParsers: [createTextTypeParser("numeric")],
    });

    const result = await pool.oneFirst(textSql.unsafe`SELECT ARRAY[1.5, 2.5]::numeric[]`);

    t.deepEqual(result, ["1.5", "2.5"]);

    await pool.end();
  });

  test("returns NULL elements of arrays as null", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const result = await pool.one(sql.unsafe`
      SELECT
        ARRAY[1, NULL]::int8[] "counts",
        ARRAY[1.5, NULL]::numeric[] "totals"
    `);

    t.deepEqual(result, {
      counts: [1n, null],
      totals: [1.5, null],
    });

    await pool.end();
  });

  test("parses the elements of multidimensional arrays", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const result = await pool.oneFirst(sql.unsafe`SELECT ARRAY[[1.5, 2], [3, 4]]::numeric[]`);

    t.deepEqual(result, [
      [1.5, 2],
      [3, 4],
    ]);

    await pool.end();
  });

  test("looks up types named only by sql tag type parsers", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    // The type is created after the pool, so it cannot have been looked up when the pool was created.
    await pool.query(sql.unsafe`CREATE TYPE mood AS ENUM ('happy', 'sad')`);

    const moodSql = createSqlTag({
      typeParsers: [
        {
          name: "mood",
          parse: (value) => {
            return value.toUpperCase();
          },
        },
      ],
    });

    const result = await pool.one(
      moodSql.unsafe`SELECT 'happy'::mood "mood", ARRAY['happy', 'sad']::mood[] "moods"`,
    );

    t.deepEqual(result, {
      mood: "HAPPY",
      moods: ["HAPPY", "SAD"],
    });

    await pool.end();
  });

  test("throws if a sql tag type parser names a type that does not exist", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const unknownTypeSql = createSqlTag({
      typeParsers: [createTextTypeParser("does_not_exist")],
    });

    const error = await t.throwsAsync(pool.query(unknownTypeSql.unsafe`SELECT 1`));

    t.is(error?.message, 'Database type "does_not_exist" not found.');

    await pool.end();
  });

  test("streams rows using sql tag type parsers", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const textSql = createSqlTag({
      // The pool's type parsers name "numeric", but not "bool", which has to be looked up.
      typeParsers: [createTextTypeParser("numeric"), createTextTypeParser("bool")],
    });

    const onData = sinon.spy();

    await pool.stream(textSql.unsafe`SELECT 1.5::numeric "value", true "flag"`, (stream) => {
      stream.on("data", onData);
    });

    t.true(onData.calledOnce);

    t.deepEqual(onData.firstCall.args, [
      {
        data: {
          flag: "t",
          value: "1.5",
        },
        fields: [
          {
            dataTypeId: 1_700,
            name: "value",
          },
          {
            dataTypeId: 16,
            name: "flag",
          },
        ],
      },
    ]);

    await pool.end();
  });

  test("stream throws if a sql tag type parser names a type that does not exist", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const unknownTypeSql = createSqlTag({
      typeParsers: [createTextTypeParser("does_not_exist")],
    });

    const error = await t.throwsAsync(pool.stream(unknownTypeSql.unsafe`SELECT 1`, () => {}));

    t.is(error?.message, 'Database type "does_not_exist" not found.');

    await pool.end();
  });

  for (const [description, thrownValue, expectedError] of [
    ["an error", new TypeError("Cannot parse the value."), { message: "Cannot parse the value." }],
    ["a string", "Cannot parse the value.", { message: "Type parser failed." }],
    ["undefined", undefined, { message: "Type parser failed." }],
  ] as const) {
    test(`a stream fails if a type parser throws (${description})`, async (t) => {
      const pool = await createPool(t.context.dsn, {
        driverFactory,
        typeParsers: [
          {
            name: "int4",
            parse: (value) => {
              if (value === "150") {
                throw thrownValue;
              }

              return Number(value);
            },
          },
        ],
      });

      await pool.transaction(async (transaction) => {
        let rowCount = 0;

        const error = await t.throwsAsync(
          transaction.stream(sql.unsafe`SELECT generate_series(1, 300)`, async (stream) => {
            for await (const row of stream) {
              rowCount += row ? 1 : 0;
            }
          }),
          expectedError,
        );

        t.is(error instanceof TypeError ? error : error?.cause, thrownValue);

        // The stream fetches 100 rows at a time.
        t.is(rowCount, 100);

        // The stream is closed, and the transaction did not fail.
        t.is(await transaction.oneFirst(sql.unsafe`SELECT 1`), 1);
      });

      await pool.end();
    });
  }

  test("combines sql tag type parsers with named prepared statements", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const textSql = createSqlTag({
      typeParsers: [createTextTypeParser("numeric")],
    });

    const ResultSchema = z.object({
      value: z.string(),
    });

    const query = textSql.prepared(
      "get_numeric_as_text",
      ResultSchema,
    )`SELECT 1.5::numeric "value"`;

    await pool.connect(async (connection) => {
      t.deepEqual(await connection.one(query), { value: "1.5" });
      t.deepEqual(await connection.one(query), { value: "1.5" });
    });

    await pool.end();
  });

  test("returns expected query result object (array bytea)", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const result = await pool.query(sql.unsafe`
      SELECT ${sql.array([Buffer.from("foo")], "bytea")} "names"
    `);

    t.deepEqual(result, {
      command: "SELECT",
      fields: [
        {
          dataTypeId: 1_001,
          name: "names",
        },
      ],
      notices: [],
      rowCount: 1,
      rows: [
        {
          names: [Buffer.from("foo")],
        },
      ],
      type: "QueryResult",
    });

    await pool.end();
  });

  test("returns expected query result object (INSERT)", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const result = await pool.query(sql.unsafe`
      INSERT INTO person
      (
        name
      )
      VALUES
      (
        'foo'
      )
      RETURNING
        name
    `);

    t.deepEqual(result, {
      command: "INSERT",
      fields: [
        {
          dataTypeId: 25,
          name: "name",
        },
      ],
      notices: [],
      rowCount: 1,
      rows: [
        {
          name: "foo",
        },
      ],
      type: "QueryResult",
    });

    await pool.end();
  });

  test("returns expected query result object (UPDATE)", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await pool.query(sql.unsafe`
      INSERT INTO person
      (
        name
      )
      VALUES
      (
        'foo'
      )
      RETURNING
        name
    `);

    const result = await pool.query(sql.unsafe`
      UPDATE person
      SET
        name = 'bar'
      WHERE name = 'foo'
      RETURNING
        name
    `);

    t.deepEqual(result, {
      command: "UPDATE",
      fields: [
        {
          dataTypeId: 25,
          name: "name",
        },
      ],
      notices: [],
      rowCount: 1,
      rows: [
        {
          name: "bar",
        },
      ],
      type: "QueryResult",
    });

    await pool.end();
  });

  test("returns expected query result object (DELETE)", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await pool.query(sql.unsafe`
      INSERT INTO person
      (
        name
      )
      VALUES
      (
        'foo'
      )
      RETURNING
        name
    `);

    const result = await pool.query(sql.unsafe`
      DELETE FROM person
      WHERE name = 'foo'
      RETURNING
        name
    `);

    t.deepEqual(result, {
      command: "DELETE",
      fields: [
        {
          dataTypeId: 25,
          name: "name",
        },
      ],
      notices: [],
      rowCount: 1,
      rows: [
        {
          name: "foo",
        },
      ],
      type: "QueryResult",
    });

    await pool.end();
  });

  test("returns the command of a MERGE statement", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const result = await pool.query(sql.unsafe`
      MERGE INTO person
      USING (VALUES ('foo')) AS source (name)
      ON person.name = source.name
      WHEN NOT MATCHED THEN
        INSERT (name) VALUES (source.name)
    `);

    t.is(result.command, "MERGE");
    t.is(result.rowCount, 1);

    await pool.end();
  });

  test("returns the command of a utility statement", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const result = await pool.query(sql.unsafe`
      SET application_name = 'slonik'
    `);

    t.is(result.command, "SET");

    await pool.end();
  });

  test("returns null command if the query has no statement", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const result = await pool.query(sql.unsafe`
      -- A comment is not a statement.
    `);

    t.is(result.command, null);

    await pool.end();
  });

  test("uses the number of returned rows as the row count of statements that do not report one", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const showResult = await pool.query(sql.unsafe`
      SHOW application_name
    `);

    t.is(showResult.rowCount, 1);

    const explainResult = await pool.query(sql.unsafe`
      EXPLAIN (COSTS OFF) SELECT 1
    `);

    t.is(explainResult.rowCount, 1);

    const setResult = await pool.query(sql.unsafe`
      SET application_name = 'slonik'
    `);

    t.is(setResult.rowCount, 0);

    await pool.end();
  });

  test("terminated backend produces BackendTerminatedError error", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const error = await t.throwsAsync(
      pool.connect(async (connection) => {
        const connectionPid = await connection.oneFirst(sql.type(
          z.object({ pg_backend_pid: z.number() }),
        )`
        SELECT pg_backend_pid()
      `);

        setTimeout(() => {
          void pool.query(sql.unsafe`SELECT pg_terminate_backend(${connectionPid})`);
        }, 100);

        await connection.query(sql.unsafe`SELECT pg_sleep(2)`);
      }),
    );

    t.true(error instanceof BackendTerminatedError);

    await pool.end();
  });

  test("cancelled statement produces StatementCancelledError error", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const error = await t.throwsAsync(
      pool.connect(async (connection) => {
        const connectionPid = await connection.oneFirst(sql.type(
          z.object({ pg_backend_pid: z.number() }),
        )`
          SELECT pg_backend_pid()
        `);

        setTimeout(() => {
          void pool.query(sql.unsafe`SELECT pg_cancel_backend(${connectionPid})`);
        }, 100);

        await connection.query(sql.unsafe`SELECT pg_sleep(2)`);
      }),
    );

    t.true(error instanceof StatementCancelledError);

    await pool.end();
  });

  test("statement cancelled because of statement_timeout produces StatementTimeoutError error", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const error = await t.throwsAsync(
      pool.connect(async (connection) => {
        await connection.query(sql.unsafe`
        SET statement_timeout=100
      `);

        await connection.query(sql.unsafe`SELECT pg_sleep(1)`);
      }),
    );

    t.true(error instanceof StatementTimeoutError);

    await pool.end();
  });

  test("throws an error if an attempt is made to make multiple transactions at once using the same connection", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const error = await t.throwsAsync(
      pool.connect(async (connection) => {
        await Promise.all([
          connection.transaction(async () => {
            await delay(1_000);
          }),
          connection.transaction(async () => {
            await delay(1_000);
          }),
          connection.transaction(async () => {
            await delay(1_000);
          }),
        ]);
      }),
    );

    t.true(error instanceof UnexpectedStateError);
    t.is(
      error?.message,
      "Cannot use the same connection to start a new transaction before completing the last transaction.",
    );

    await pool.end();
  });

  test("writes and reads buffers", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    // cspell:disable-next-line
    const payload = "foobarbazqux";

    await pool.query(sql.unsafe`
      INSERT INTO person
      (
        name,
        payload
      )
      VALUES
      (
        'foo',
        ${sql.binary(Buffer.from(payload))}
      )
    `);

    const result = await pool.oneFirst(sql.type(z.object({ payload: z.instanceof(Buffer) }))`
      SELECT payload
      FROM person
    `);

    t.is(result.toString(), payload);

    await pool.end();
  });

  test("explicit connection configuration is persisted", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
      maximumPoolSize: 1,
    });

    await pool.connect(async (connection) => {
      const originalStatementTimeout = await connection.oneFirst(
        sql.unsafe`SHOW statement_timeout`,
      );

      t.not(originalStatementTimeout, "50ms");

      await connection.query(sql.unsafe`SET statement_timeout=50`);

      const statementTimeout = await connection.oneFirst(sql.unsafe`SHOW statement_timeout`);

      t.is(statementTimeout, "50ms");
    });

    await pool.end();
  });

  test("statements are cancelled after `statementTimeout`", async (t) => {
    t.timeout(5_000);

    const pool = await createPool(t.context.dsn, {
      driverFactory,
      maximumPoolSize: 5,
      statementTimeout: 1_000,
    });

    const error = await t.throwsAsync(pool.query(sql.unsafe`SELECT pg_sleep(2000)`));

    t.true(error instanceof StatementTimeoutError);

    await pool.end();
  });

  test("terminates past `gracefulTerminationTimeout`", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
      gracefulTerminationTimeout: 100,
    });

    // Intentionally not awaiting the promise.
    const promise = pool.query(
      sql.unsafe`
        SELECT pg_sleep(100)
      `,
    );

    await pool.end();

    const error = await t.throwsAsync(promise);

    t.true(error instanceof BackendTerminatedError);
  });

  test.serial("retries failing transactions (deadlock)", async (t) => {
    t.timeout(2_000);

    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const firstPersonId = await pool.oneFirst(sql.type(z.object({ id: z.number() }))`
      INSERT INTO person (name)
      VALUES ('foo')
      RETURNING id
    `);

    const secondPersonId = await pool.oneFirst(sql.type(z.object({ id: z.number() }))`
      INSERT INTO person (name)
      VALUES ('bar')
      RETURNING id
    `);

    let transactionCount = 0;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let resolveDeadlock: any;

    const deadlock = new Promise((resolve) => {
      resolveDeadlock = resolve;
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updatePerson: (...args: any) => any = async (
      firstUpdateId,
      firstUpdateName,
      secondUpdateId,
      secondUpdateName,
      delayDeadlock,
    ) => {
      await pool.transaction(async (transaction) => {
        await transaction.query(sql.unsafe`
          SET deadlock_timeout='1s'
        `);

        await transaction.query(sql.unsafe`
          UPDATE person
          SET name = ${firstUpdateName}
          WHERE id = ${firstUpdateId}
        `);

        ++transactionCount;

        if (transactionCount === 2) {
          resolveDeadlock();
        }

        await delay(delayDeadlock);

        await deadlock;

        await transaction.query(sql.unsafe`
          UPDATE person
          SET name = ${secondUpdateName}
          WHERE id = ${secondUpdateId}
        `);
      });
    };

    await t.notThrowsAsync(
      Promise.all([
        updatePerson(firstPersonId, "foo 0", secondPersonId, "foo 1", 50),
        updatePerson(secondPersonId, "bar 0", firstPersonId, "bar 1", 0),
      ]),
    );

    t.is(
      await pool.oneFirst(sql.type(z.object({ name: z.string() }))`
        SELECT name
        FROM person
        WHERE id = ${firstPersonId}
      `),
      "bar 1",
    );

    t.is(
      await pool.oneFirst(sql.type(z.object({ name: z.string() }))`
        SELECT name
        FROM person
        WHERE id = ${secondPersonId}
      `),
      "bar 0",
    );

    await pool.end();
  });

  test("does not throw an error if running a query with array_agg on dates", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await pool.query(sql.unsafe`
      INSERT INTO person
      (
        name,
        birth_date
      )
      VALUES
        ('foo', '2020-01-01'),
        ('foo', '2020-01-02'),
        ('bar', '2020-01-03')
    `);

    const result = await pool.query(sql.unsafe`
      SELECT
        p1.name,
        array_agg(p1.birth_date) birth_dates
      FROM person p1
      GROUP BY p1.name
    `);

    t.deepEqual(result, {
      command: "SELECT",
      fields: [
        {
          dataTypeId: 25,
          name: "name",
        },
        {
          dataTypeId: 1_182,
          name: "birth_dates",
        },
      ],
      notices: [],
      rowCount: 2,
      rows: [
        {
          birth_dates: ["2020-01-03"],
          name: "bar",
        },
        {
          birth_dates: ["2020-01-01", "2020-01-02"],
          name: "foo",
        },
      ],
      type: "QueryResult",
    });

    await pool.end();
  });

  test("returns true if returns rows", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    t.true(
      await pool.exists(sql.unsafe`
        SELECT LIMIT 1
      `),
    );

    await pool.end();
  });

  test("returns false if returns rows", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    t.false(
      await pool.exists(sql.unsafe`
        SELECT LIMIT 0
      `),
    );

    await pool.end();
  });

  test("returns expected query result object (SELECT)", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const result = await pool.query(sql.unsafe`
      SELECT 1 "name"
    `);

    t.deepEqual(result, {
      command: "SELECT",
      fields: [
        {
          dataTypeId: 23,
          name: "name",
        },
      ],
      notices: [],
      rowCount: 1,
      rows: [
        {
          name: 1,
        },
      ],
      type: "QueryResult",
    });

    await pool.end();
  });

  test("throw error with notices", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await pool.query(sql.unsafe`
      CREATE OR REPLACE FUNCTION error_notice
        (
          v_test INTEGER
        ) RETURNS BOOLEAN
        LANGUAGE plpgsql
      AS
      $$
      BEGIN

        RAISE NOTICE '1. TEST NOTICE [%]',v_test;
        RAISE NOTICE '2. TEST NOTICE [%]',v_test;
        RAISE NOTICE '3. TEST NOTICE [%]',v_test;
        RAISE WARNING '4. TEST LOG [%]',v_test;
        RAISE NOTICE '5. TEST NOTICE [%]',v_test;
        RAISE EXCEPTION 'THIS IS AN ERROR';
      END;
      $$;
    `);

    const error = await t.throwsAsync(pool.query(sql.unsafe`SELECT * FROM error_notice(${10});`));

    t.true(error instanceof DatabaseError);
    // @ts-expect-error - the type of the error does not include notices
    t.is(error.notices.length, 5);

    await pool.end();
  });

  test("tuple moved to another partition due to concurrent update error handled", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
      queryRetryLimit: 0,
    });

    await pool.connect(async (connection) => {
      await connection.query(sql.unsafe`CREATE TABLE foo (a int, b text) PARTITION BY LIST(a)`);
      await connection.query(sql.unsafe`CREATE TABLE foo1 PARTITION OF foo FOR VALUES IN (1)`);
      await connection.query(sql.unsafe`CREATE TABLE foo2 PARTITION OF foo FOR VALUES IN (2)`);
      await connection.query(sql.unsafe`INSERT INTO foo VALUES (1, 'ABC')`);
    });
    await pool.connect(async (connection1) => {
      await pool.connect(async (connection2) => {
        await connection1.query(sql.unsafe`BEGIN`);
        await connection2.query(sql.unsafe`BEGIN`);
        await connection1.query(sql.unsafe`UPDATE foo SET a = 2 WHERE a = 1`);
        connection2.query(sql.unsafe`UPDATE foo SET b = 'XYZ'`).catch((error) => {
          t.true(error instanceof TupleMovedToAnotherPartitionError);
          t.is(error.message, "Tuple moved to another partition due to concurrent update.");
        });

        // Ensures that query is processed before concurrent commit is called.
        await delay(1_000);
        await connection1.query(sql.unsafe`COMMIT`);
        await connection2.query(sql.unsafe`COMMIT`);
      });
    });

    await pool.end();
  });

  test("retries a transaction that affected a tuple that was moved to another partition", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await pool.query(sql.unsafe`CREATE TABLE foo (a int, b text) PARTITION BY LIST (a)`);
    await pool.query(sql.unsafe`CREATE TABLE foo1 PARTITION OF foo FOR VALUES IN (1)`);
    await pool.query(sql.unsafe`CREATE TABLE foo2 PARTITION OF foo FOR VALUES IN (2)`);
    await pool.query(sql.unsafe`INSERT INTO foo VALUES (1, 'ABC')`);

    const rowMoved = Promise.withResolvers<void>();

    const movingTransaction = pool.transaction(async (transaction) => {
      await transaction.query(sql.unsafe`UPDATE foo SET a = 2 WHERE a = 1`);

      rowMoved.resolve();

      // Leaves the other transaction the time to wait for the row.
      await delay(500);
    });

    await rowMoved.promise;

    const rollbackErrors: Error[] = [];

    await pool.transaction(async (transaction) => {
      transaction.once("rollback", ({ error }) => {
        rollbackErrors.push(error);
      });

      await transaction.query(sql.unsafe`UPDATE foo SET b = 'XYZ'`);
    });

    await movingTransaction;

    t.is(rollbackErrors.length, 1);
    t.true(rollbackErrors[0] instanceof TupleMovedToAnotherPartitionError);
    t.is((rollbackErrors[0] as TupleMovedToAnotherPartitionError).code, "40001");
    t.deepEqual(await pool.one(sql.unsafe`SELECT a, b FROM foo`), { a: 2, b: "XYZ" });

    await pool.end();
  });

  test("throws InvalidInputError in case of invalid bound value", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await pool.query(sql.unsafe`
      CREATE TABLE invalid_input_error_test (
        id uuid NOT NULL PRIMARY KEY DEFAULT '00000000-0000-0000-0000-000000000000'
      );
    `);

    const error = await t.throwsAsync(
      pool.query(sql.unsafe`SELECT * FROM invalid_input_error_test where id = '1';`),
    );

    t.true(error instanceof InvalidInputError);
    t.is((error?.cause as undefined | { code?: string })?.code, "22P02");
  });

  test("terminates transaction if any of the queries fails", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await pool.any(sql.unsafe`
      INSERT INTO person (name) VALUES ('foo');
    `);

    await t.throwsAsync(
      pool.transaction(async (transaction) => {
        // We want to ensure that data is not committed if any of the queries fails.
        await transaction.any(sql.unsafe`
          INSERT INTO person (name) VALUES ('bar');
        `);

        try {
          await transaction.any(sql.unsafe`
            INSERT INTO person (name) VALUES (null);
          `);
        } catch {
          // ...
        }

        // We want to ensure that the transaction connection cannot be used after the transaction has been terminated.
        await transaction.any(sql.unsafe`
          INSERT INTO person (name) VALUES ('baz');
        `);
      }),
    );

    t.deepEqual(
      await pool.manyFirst(sql.unsafe`
        SELECT name FROM person
      `),
      ["foo"],
    );
  });

  test("command line options are passed to the underlying connection", async (t) => {
    const options = encodeURIComponent("-c search_path=test_schema");

    const pool = await createPool(t.context.dsn + "?options=" + options, {
      driverFactory,
    });

    await pool.query(sql.unsafe`
      CREATE SCHEMA test_schema;
    `);

    // The table should be created within test_schema due to the search_path option.
    await pool.query(sql.unsafe`
      CREATE TABLE test_table (id SERIAL PRIMARY KEY);
    `);

    // The table we created will be the only one in the test_schema.
    const tableName = await pool.oneFirst(sql.unsafe`
      SELECT table_name FROM information_schema.tables WHERE table_schema = 'test_schema'
    `);

    t.is(tableName, "test_table");

    await pool.end();
  });

  test("throws CheckIntegrityConstraintViolationError if check constraint is violated", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await pool.query(sql.unsafe`
      CREATE TABLE check_constraint_test (
        id SERIAL PRIMARY KEY,
        name TEXT CHECK (name = 'foo')
      );
    `);

    const error = await t.throwsAsync(
      pool.query(sql.unsafe`
        INSERT INTO check_constraint_test (name) VALUES ('bar');
      `),
    );

    t.true(error instanceof CheckIntegrityConstraintViolationError);
  });

  test("throws UniqueIntegrityConstraintViolationError if unique constraint is violated", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await pool.query(sql.unsafe`
      CREATE TABLE unique_constraint_test (
        id SERIAL PRIMARY KEY,
        name TEXT UNIQUE
      );
    `);

    await pool.query(sql.unsafe`
      INSERT INTO unique_constraint_test (name) VALUES ('foo');
    `);

    const error = await t.throwsAsync(
      pool.query(sql.unsafe`
        INSERT INTO unique_constraint_test (name) VALUES ('foo');
      `),
    );

    t.true(error instanceof UniqueIntegrityConstraintViolationError);

    t.deepEqual((error as UniqueIntegrityConstraintViolationError).columns, ["name"]);
  });

  test("throws CheckExclusionConstraintViolationError if exclusion constraint is violated", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    // Set up the test table with an exclusion constraint on overlapping ranges
    await pool.query(sql.unsafe`
      CREATE TABLE exclusion_constraint_test (
        id SERIAL PRIMARY KEY,
        range tstzrange,
        EXCLUDE USING gist (range WITH &&)
      );
    `);

    // Insert a range that should be allowed
    await pool.query(sql.unsafe`
      INSERT INTO exclusion_constraint_test (range) 
      VALUES (tstzrange('2024-01-01 00:00:00+00', '2024-01-31 23:59:59+00'));
    `);

    // Attempt to insert an overlapping range, expecting a CheckExclusionConstraintViolationError
    const error = await t.throwsAsync(
      pool.query(sql.unsafe`
        INSERT INTO exclusion_constraint_test (range) 
        VALUES (tstzrange('2024-01-15 00:00:00+00', '2024-02-15 23:59:59+00'));
      `),
    );

    t.true(error instanceof CheckExclusionConstraintViolationError);

    await pool.end();
  });

  test("throws ForeignKeyIntegrityConstraintViolationError if foreign key constraint is violated", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await pool.query(sql.unsafe`
      CREATE TABLE foreign_key_constraint_test_parent (
        id SERIAL PRIMARY KEY
      );
    `);

    await pool.query(sql.unsafe`
      CREATE TABLE foreign_key_constraint_test_child (
        id SERIAL PRIMARY KEY,
        parent_id INTEGER REFERENCES foreign_key_constraint_test_parent (id)
      );
    `);

    const error = await t.throwsAsync(
      pool.query(sql.unsafe`
        INSERT INTO foreign_key_constraint_test_child (parent_id) VALUES (1);
      `),
    );

    t.true(error instanceof ForeignKeyIntegrityConstraintViolationError);

    t.deepEqual((error as ForeignKeyIntegrityConstraintViolationError).columns, ["parent_id"]);
  });

  test("throws NotNullIntegrityConstraintViolationError if not null constraint is violated", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await pool.query(sql.unsafe`
      CREATE TABLE not_null_constraint_test (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL
      );
    `);

    const error = await t.throwsAsync(
      pool.query(sql.unsafe`
        INSERT INTO not_null_constraint_test DEFAULT VALUES;
      `),
    );

    t.true(error instanceof NotNullIntegrityConstraintViolationError);
  });

  test("throws StatementTimeoutError if statement timeout is exceeded", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const error = await t.throwsAsync(
      pool.connect(async (connection) => {
        await connection.query(sql.unsafe`
          SET statement_timeout = 1;
        `);

        await connection.query(sql.unsafe`
          SELECT pg_sleep(2);
        `);
      }),
    );

    t.true(error instanceof StatementTimeoutError);
  });

  test("throws StatementCancelledError if statement is cancelled", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const error = await t.throwsAsync(
      pool.connect(async (connection) => {
        // connection pid
        const connectionPid = await connection.oneFirst(sql.type(
          z.object({ pg_backend_pid: z.number() }),
        )`
          SELECT pg_backend_pid();
        `);

        setTimeout(() => {
          void pool.query(sql.unsafe`SELECT pg_cancel_backend(${connectionPid})`);
        }, 100);

        await connection.query(sql.unsafe`
          SELECT pg_sleep(2);
        `);
      }),
    );

    t.true(error instanceof StatementCancelledError);
  });

  test("throws BackendTerminatedError if backend is terminated", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const error = await t.throwsAsync(
      pool.connect(async (connection) => {
        // connection pid
        const connectionPid = await connection.oneFirst(sql.type(
          z.object({ pg_backend_pid: z.number() }),
        )`
          SELECT pg_backend_pid();
        `);

        setTimeout(() => {
          void pool.query(sql.unsafe`SELECT pg_terminate_backend(${connectionPid})`);
        }, 100);

        await connection.query(sql.unsafe`
          SELECT pg_sleep(2);
        `);
      }),
    );

    t.true(error instanceof BackendTerminatedError);
  });

  test("throws InvalidInputError if invalid value is bound", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await pool.query(sql.unsafe`
      CREATE TABLE invalid_input_error_test (
        id uuid NOT NULL PRIMARY KEY DEFAULT '00000000-0000-0000-0000-000000000000'
      );
    `);

    const error = await t.throwsAsync(
      pool.query(sql.unsafe`SELECT * FROM invalid_input_error_test where id = '1';`),
    );

    t.true(error instanceof InvalidInputError);
  });

  test("terminates transactions that are idle beyond idleInTransactionSessionTimeout", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
      idleInTransactionSessionTimeout: 100,
      maximumPoolSize: 1,
    });

    const error = await t.throwsAsync(
      pool.transaction(async () => {
        await delay(200);
      }),
    );

    t.true(error instanceof IdleTransactionTimeoutError);

    // Ensure that the pool is still operational.

    t.is(
      await pool.oneFirst(sql.unsafe`
        SELECT 1;
      `),
      1,
    );
  });

  const getTransactionModes = async (connection: CommonQueryMethods) => {
    return await connection.one(sql.unsafe`
      SELECT
        current_setting('transaction_isolation') AS isolation_level,
        current_setting('transaction_read_only') AS read_only
    `);
  };

  const defaultTransactionModes = { isolation_level: "read committed", read_only: "off" };

  for (const [description, runTransaction] of Object.entries({
    connection: async (pool: DatabasePool, options?: TransactionOptions) => {
      return await pool.connect(async (connection) => {
        return await connection.transaction(getTransactionModes, options);
      });
    },
    pool: async (pool: DatabasePool, options?: TransactionOptions) => {
      return await pool.transaction(getTransactionModes, options);
    },
  })) {
    test(`isolationLevel and readOnly apply to a single transaction (${description})`, async (t) => {
      const pool = await createPool(t.context.dsn, {
        driverFactory,
        maxPoolSize: 1,
      });

      t.deepEqual(await runTransaction(pool), defaultTransactionModes);
      t.deepEqual(await runTransaction(pool, { isolationLevel: "SERIALIZABLE", readOnly: true }), {
        isolation_level: "serializable",
        read_only: "on",
      });
      t.deepEqual(await runTransaction(pool, { isolationLevel: "REPEATABLE READ" }), {
        isolation_level: "repeatable read",
        read_only: "off",
      });
      t.deepEqual(await runTransaction(pool, { retryLimit: 1 }), defaultTransactionModes);

      await pool.end();
    });

    test(`rejects a transaction with invalid modes (${description})`, async (t) => {
      const pool = await createPool(t.context.dsn, {
        driverFactory,
      });

      await t.throwsAsync(
        runTransaction(pool, {
          isolationLevel: "SERIALIZABLE; DROP TABLE person" as "SERIALIZABLE",
        }),
        { instanceOf: InvalidInputError },
      );

      t.true(await pool.oneFirst(sql.unsafe`SELECT to_regclass('person') IS NOT NULL`));

      await pool.end();
    });
  }

  test("a read-only transaction rejects queries that write", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const error = await t.throwsAsync(
      pool.transaction(
        async (transaction) => {
          await transaction.query(sql.unsafe`INSERT INTO person (name) VALUES ('foo')`);
        },
        { readOnly: true },
      ),
      { instanceOf: DatabaseError },
    );

    // read_only_sql_transaction
    t.is(error?.code, "25006");

    await pool.end();
  });

  test("readOnly can allow a transaction to write if transactions are read-only by default", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await pool.connect(async (connection) => {
      await connection.query(sql.unsafe`SET default_transaction_read_only = on`);

      const insertPerson = async (transaction: CommonQueryMethods) => {
        await transaction.query(sql.unsafe`INSERT INTO person (name) VALUES ('foo')`);
      };

      await t.throwsAsync(connection.transaction(insertPerson), { instanceOf: DatabaseError });
      await t.notThrowsAsync(connection.transaction(insertPerson, { readOnly: false }));
    });

    await pool.end();
  });

  test("retries a transaction with the same modes", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const attempts: unknown[] = [];

    await pool.transaction(
      async (transaction) => {
        attempts.push(await getTransactionModes(transaction));

        if (attempts.length < 3) {
          await transaction.query(sql.unsafe`
            DO $$ BEGIN RAISE EXCEPTION USING ERRCODE = 'serialization_failure'; END $$
          `);
        }
      },
      { isolationLevel: "SERIALIZABLE", readOnly: true },
    );

    t.deepEqual(
      attempts,
      Array.from({ length: 3 }, () => ({ isolation_level: "serializable", read_only: "on" })),
    );

    await pool.end();
  });

  test("a nested transaction uses the modes of its parent transaction", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await pool.transaction(
      async (transaction) => {
        t.deepEqual(await transaction.transaction(getTransactionModes, { retryLimit: 1 }), {
          isolation_level: "repeatable read",
          read_only: "on",
        });

        for (const options of [{ isolationLevel: "SERIALIZABLE" }, { readOnly: false }] as const) {
          await t.throwsAsync(
            // @ts-expect-error - A nested transaction does not have modes of its own.
            transaction.transaction(getTransactionModes, options),
            {
              instanceOf: InvalidInputError,
              message:
                "isolationLevel and readOnly are not supported by nested transactions. A nested transaction uses the modes of its parent transaction.",
            },
          );
        }
      },
      { isolationLevel: "REPEATABLE READ", readOnly: true },
    );

    await pool.end();
  });

  const testConcurrentTransactions = ({
    expectedResult1,
    expectedResult2,
    isolationLevel,
  }: {
    expectedResult1: number;
    expectedResult2: number;
    isolationLevel: NonNullable<TransactionOptions["isolationLevel"]>;
  }) => {
    test("handles concurrent transactions correctly (" + isolationLevel + ")", async (t) => {
      const pool = await createPool(t.context.dsn, {
        driverFactory,
        maximumPoolSize: 2,
      });

      await pool.query(sql.unsafe`
          CREATE TABLE IF NOT EXISTS counter(value INT DEFAULT 0);
        `);

      await pool.query(sql.unsafe`
          INSERT INTO counter(value) VALUES (0);
        `);

      await waitForConnectionRelease(pool);

      // idleConnections is not asserted because connection reset is deferred —
      // the second query may arrive while the first connection is still resetting,
      // causing the pool to create a second connection (1 or 2 idle depending on timing).
      t.like(
        pool.state(),
        {
          acquiredConnections: 0,
          pendingConnections: 0,
          pendingDestroyConnections: 0,
          pendingReleaseConnections: 0,
          state: "ACTIVE",
          waitingClients: 0,
        },
        "initial state",
      );

      // Transaction 1 has a shorter pre-UPDATE delay to ensure it acquires the
      // row lock first. Without this, lock ordering is non-deterministic when
      // the pool has multiple idle connections.
      const transaction1 = pool.transaction(
        async (transaction) => {
          await delay(25);

          await transaction.query(sql.unsafe`UPDATE counter SET value = value + 1;`);

          await delay(100);

          return await transaction.oneFirst(sql.unsafe`SELECT value FROM counter;`);
        },
        { isolationLevel },
      );

      const transaction2 = pool.transaction(
        async (transaction) => {
          await delay(75);

          await transaction.query(sql.unsafe`UPDATE counter SET value = value + 10;`);

          await delay(50);

          return await transaction.oneFirst(sql.unsafe`SELECT value FROM counter;`);
        },
        { isolationLevel },
      );

      await delay(50);

      t.deepEqual(pool.state(), {
        acquiredConnections: 2,
        idleConnections: 0,
        pendingConnections: 0,
        pendingDestroyConnections: 0,
        pendingReleaseConnections: 0,
        state: "ACTIVE",
        waitingClients: 0,
      });

      const [result1, result2] = await Promise.all([transaction1, transaction2]);

      const finalCounterValue = await pool.oneFirst(sql.unsafe`SELECT value FROM counter;`);

      t.is(result1, expectedResult1, "transaction 1 completed with an isolated increment");
      t.is(result2, expectedResult2, "transaction 2 completed with an isolated increment");
      t.is(finalCounterValue, 11, "final counter value reflects both transactions");
    });
  };

  testConcurrentTransactions({
    expectedResult1: 1,
    expectedResult2: 11,
    isolationLevel: "READ UNCOMMITTED",
  });

  testConcurrentTransactions({
    expectedResult1: 1,
    expectedResult2: 11,
    isolationLevel: "READ COMMITTED",
  });

  testConcurrentTransactions({
    expectedResult1: 1,
    expectedResult2: 11,
    isolationLevel: "REPEATABLE READ",
  });

  testConcurrentTransactions({
    expectedResult1: 1,
    expectedResult2: 11,
    isolationLevel: "SERIALIZABLE",
  });

  test("executes named prepared statement within a connection", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const PersonSchema = z.object({
      id: z.number(),
    });

    // Named prepared statements work best within a single connection session
    // because DISCARD ALL (the default resetConnection) deallocates prepared statements
    await pool.connect(async (connection) => {
      // Execute the same prepared statement multiple times
      const result1 = await connection.one(sql.prepared("get_value", PersonSchema)`SELECT 1 AS id`);
      const result2 = await connection.one(sql.prepared("get_value", PersonSchema)`SELECT 1 AS id`);

      t.deepEqual(result1, { id: 1 });
      t.deepEqual(result2, { id: 1 });
    });

    await pool.end();
  });

  test("executes named prepared statement with parameters within a connection", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    const PersonSchema = z.object({
      name: z.string(),
    });

    await pool.query(sql.unsafe`
      INSERT INTO person (name) VALUES ('Alice'), ('Bob')
    `);

    // Named prepared statements work best within a single connection session
    await pool.connect(async (connection) => {
      const result1 = await connection.one(
        sql.prepared(
          "get_person_by_name",
          PersonSchema,
        )`SELECT name FROM person WHERE name = ${"Alice"}`,
      );
      const result2 = await connection.one(
        sql.prepared(
          "get_person_by_name",
          PersonSchema,
        )`SELECT name FROM person WHERE name = ${"Bob"}`,
      );

      t.deepEqual(result1, { name: "Alice" });
      t.deepEqual(result2, { name: "Bob" });
    });

    await pool.end();
  });

  const createPreparedQuery = (value: number) => {
    return sql.prepared(
      "get_value",
      z.object({ pid: z.number(), value: z.number() }),
    )`SELECT pg_backend_pid() AS pid, ${value}::int4 AS value`;
  };

  test("executes named prepared statement after the connection is reset", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
      maxPoolSize: 1,
    });

    // The connection is reset whenever it is released. DISCARD ALL (the default resetConnection)
    // deallocates prepared statements, so the statement has to be prepared again.
    const results = [
      await pool.one(createPreparedQuery(1)),
      await pool.one(createPreparedQuery(2)),
      await pool.connect((connection) => connection.one(createPreparedQuery(3))),
      await pool.connect((connection) => connection.one(createPreparedQuery(4))),
    ];

    // Every query used the same connection.
    const { pid } = results[0];

    t.deepEqual(results, [
      { pid, value: 1 },
      { pid, value: 2 },
      { pid, value: 3 },
      { pid, value: 4 },
    ]);

    await pool.end();
  });

  test("executes named prepared statement after DEALLOCATE ALL", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
    });

    await pool.connect(async (connection) => {
      t.like(await connection.one(createPreparedQuery(1)), { value: 1 });

      await connection.query(sql.unsafe`DEALLOCATE ALL`);

      t.like(await connection.one(createPreparedQuery(2)), { value: 2 });
    });

    await pool.end();
  });

  test("reuses the name of a prepared statement after the connection is reset", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
      maxPoolSize: 1,
    });

    const ValueSchema = z.object({
      value: z.number(),
    });

    t.is(await pool.oneFirst(sql.prepared("get_value", ValueSchema)`SELECT 1 AS value`), 1);
    t.is(await pool.oneFirst(sql.prepared("get_value", ValueSchema)`SELECT 2 AS value`), 2);

    await pool.end();
  });

  test("keeps named prepared statement if resetConnection does not deallocate it", async (t) => {
    const pool = await createPool(t.context.dsn, {
      driverFactory,
      maxPoolSize: 1,
      resetConnection: async ({ query }) => {
        await query("DISCARD TEMP");
      },
    });

    t.like(await pool.one(createPreparedQuery(1)), { value: 1 });

    // Preparing the statement again would fail, because a statement with the same name exists.
    t.like(await pool.one(createPreparedQuery(2)), { value: 2 });

    await pool.end();
  });
};
