import { createClientConfiguration } from "../helpers.test/createClientConfiguration.js";
import { createErrorWithCode } from "../helpers.test/createErrorWithCode.js";
import type { QuerySqlToken } from "../index.js";
import { poolClientStateMap } from "../state.js";
import { executeQuery } from "./executeQuery.js";
import { InvalidInputError } from "@slonik/errors";
import { createSqlTag } from "@slonik/sql-tag";
import anyTest from "ava";
import type { TestFn } from "ava";
import { Roarr } from "roarr";
import * as sinon from "sinon";

const test = anyTest as TestFn<any>;
const { beforeEach } = test;

const createConnectionStub = () => {
  return {
    connection: {
      slonik: {
        terminated: null,
      },
    },
    off() {},
    on() {},
  } as any;
};

beforeEach((t) => {
  t.context.logger = Roarr;
  t.context.connection = createConnectionStub();
  t.context.executionRoutine = () => {};

  poolClientStateMap.set(t.context.connection, {
    activeStreamCount: 0,
    connectionId: "1",
    pendingQueries: new Set(),
    poolId: "1",
    terminated: null,
    transactionDepth: null,
    transactionId: null,
  });
});

test("throws a descriptive error if query is empty", async (t) => {
  const error = await t.throwsAsync(async () => {
    return await executeQuery(
      t.context.logger,
      t.context.connection,
      createClientConfiguration(),
      {
        sql: "",
        values: [],
      } as unknown as QuerySqlToken,
      "foo",
      t.context.executionRoutine,
      false,
    );
  });

  t.true(error instanceof InvalidInputError);
  t.is(error?.message, "Unexpected SQL input. Query cannot be empty.");
});

test("throws a descriptive error if the entire query is a value binding", async (t) => {
  const error = await t.throwsAsync(async () => {
    return await executeQuery(
      t.context.logger,
      t.context.connection,
      createClientConfiguration(),
      {
        sql: "$1",
        values: [],
      } as unknown as QuerySqlToken,
      "foo",
      t.context.executionRoutine,
      false,
    );
  });

  t.true(error instanceof InvalidInputError);
  t.is(error?.message, "Unexpected SQL input. Query cannot be empty. Found only value binding.");
});

test("throws a descriptive error if the entire query is a value binding (constructed via tag)", async (t) => {
  // Regression test: a real tagged query emits Slonik's internal `$slonik_1`
  // placeholder, which must still be recognized as a value-only query. Unlike the
  // test above, this exercises the actual tag output rather than a hand-built `$1`.
  const sql = createSqlTag();

  const error = await t.throwsAsync(async () => {
    return await executeQuery(
      t.context.logger,
      t.context.connection,
      createClientConfiguration(),
      sql.unsafe`${"something"}`,
      "foo",
      t.context.executionRoutine,
      false,
    );
  });

  t.true(error instanceof InvalidInputError);
  t.is(error?.message, "Unexpected SQL input. Query cannot be empty. Found only value binding.");
});

test("retries an implicit query that failed due to a transaction error", async (t) => {
  const executionRoutineStub = sinon.stub();

  executionRoutineStub
    .onFirstCall()
    .rejects(createErrorWithCode("40P01"))
    .onSecondCall()
    .resolves({
      command: "SELECT",
      fields: [],
      notices: [],
      rowCount: 1,
      rows: [
        {
          foo: 1,
        },
      ],
    });

  const result = await executeQuery(
    t.context.logger,
    t.context.connection,
    createClientConfiguration(),
    {
      sql: "SELECT 1 AS foo",
      values: [],
    } as unknown as QuerySqlToken,
    "foo",
    executionRoutineStub,
    false,
  );

  t.is(executionRoutineStub.callCount, 2);
  t.deepEqual(result, {
    command: "SELECT",
    fields: [],
    notices: [],
    rowCount: 1,
    rows: [
      {
        foo: 1,
      },
    ],
  });
});

test("retries an implicit query with its type parsers", async (t) => {
  const executionRoutineStub = sinon.stub();

  executionRoutineStub
    .onFirstCall()
    .rejects(createErrorWithCode("40P01"))
    .onSecondCall()
    .resolves({
      command: "SELECT",
      fields: [],
      notices: [],
      rowCount: 1,
      rows: [
        {
          foo: "1",
        },
      ],
    });

  const typeParsers = [
    {
      name: "numeric",
      parse: (value: string) => {
        return value;
      },
    },
  ];

  await executeQuery(
    t.context.logger,
    t.context.connection,
    createClientConfiguration(),
    {
      sql: "SELECT 1::numeric AS foo",
      typeParsers,
      values: [],
    } as unknown as QuerySqlToken,
    "foo",
    executionRoutineStub,
    false,
  );

  t.is(executionRoutineStub.callCount, 2);
  t.is(executionRoutineStub.firstCall.args[4].typeParsers, typeParsers);
  t.is(executionRoutineStub.secondCall.args[4].typeParsers, typeParsers);
});

test("retries an implicit query with its options", async (t) => {
  const executionRoutineStub = sinon.stub();

  executionRoutineStub.onFirstCall().rejects(createErrorWithCode("40P01")).onSecondCall().resolves({
    command: "SELECT",
    fields: [],
    notices: [],
    rowCount: 0,
    rows: [],
  });

  const queryOptions = {
    signal: new AbortController().signal,
    statementTimeout: 5_000,
  };

  await executeQuery(
    t.context.logger,
    t.context.connection,
    createClientConfiguration(),
    {
      sql: "SELECT 1 AS foo",
      values: [],
    } as unknown as QuerySqlToken,
    "foo",
    executionRoutineStub,
    false,
    undefined,
    queryOptions,
  );

  t.is(executionRoutineStub.callCount, 2);
  t.is(executionRoutineStub.firstCall.args[5], queryOptions);
  t.is(executionRoutineStub.secondCall.args[5], queryOptions);
});

test("returns the thrown transaction error if the retry limit is reached", async (t) => {
  const executionRoutineStub = sinon.stub();

  executionRoutineStub
    .onFirstCall()
    .rejects(createErrorWithCode("40P01"))
    .onSecondCall()
    .rejects(createErrorWithCode("40P01"));

  const clientConfiguration = createClientConfiguration();

  const error: any = await t.throwsAsync(
    executeQuery(
      t.context.logger,
      t.context.connection,
      {
        ...clientConfiguration,
        queryRetryLimit: 1,
      },
      {
        sql: "SELECT 1 AS foo",
        values: [],
      } as unknown as QuerySqlToken,
      "foo",
      executionRoutineStub,
      false,
    ),
  );

  t.is(executionRoutineStub.callCount, 2);
  t.true(error instanceof Error);
  t.is(error.code, "40P01");
});

test("transaction errors are not handled if the function was called by a transaction", async (t) => {
  const connection = createConnectionStub();

  poolClientStateMap.set(connection, {
    activeStreamCount: 0,
    connectionId: "1",
    pendingQueries: new Set(),
    poolId: "1",
    terminated: null,
    transactionDepth: null,
    transactionId: "1",
  });

  const executionRoutineStub = sinon.stub();

  executionRoutineStub.onFirstCall().rejects(createErrorWithCode("40P01"));

  const clientConfiguration = createClientConfiguration();

  const error: any = await t.throwsAsync(
    executeQuery(
      t.context.logger,
      connection,
      {
        ...clientConfiguration,
        queryRetryLimit: 1,
      },
      {
        sql: "SELECT 1 AS foo",
        values: [],
      } as unknown as QuerySqlToken,
      "foo",
      executionRoutineStub,
      false,
    ),
  );

  t.is(executionRoutineStub.callCount, 1);
  t.true(error instanceof Error);
  t.is(error.code, "40P01");
});
