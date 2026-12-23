import { identifyFailedQuery } from "./identifyFailedQuery.js";
import { NotFoundError, SlonikError } from "@slonik/errors";
import test from "ava";
import { setImmediate } from "node:timers/promises";

const getFrames = (error?: Error) => {
  return (error?.stack ?? "").split("\n").filter((line) => {
    return line.startsWith("    at ");
  });
};

const countFrames = (error: Error | undefined, functionName: string) => {
  return getFrames(error).filter((frame) => {
    // e.g. "    at async foo (…)" or "    at Timeout.foo [as _onTimeout] (…)"
    return frame.split(/[ .]/u).includes(functionName);
  }).length;
};

/**
 * Calls the function from within as many functions as there are in a deeply nested query.
 */
const callFromNestedFunction = async (depth: number, routine: () => Promise<void>) => {
  await (depth === 0 ? routine() : callFromNestedFunction(depth - 1, routine));
};

const failQuery = async (error: () => Error) => {
  await setImmediate();

  throw error();
};

test("adds the SQL of the query", (t) => {
  const error = new SlonikError("foo");

  identifyFailedQuery(error, "SELECT $slonik_1, $slonik_2");

  t.is(error.sql, "SELECT $1, $2");
});

test("does not replace the SQL of the query", (t) => {
  const error = new NotFoundError("foo", { sql: "SELECT 1", values: [] });

  identifyFailedQuery(error, "SELECT 2");

  t.is(error.sql, "SELECT 1");
});

test("does not add the SQL if the query is not known", (t) => {
  const error = new SlonikError("foo");

  identifyFailedQuery(error);

  t.false("sql" in error);
});

test("adds the functions that do not fit into the stack trace of the error", async (t) => {
  const error = new SlonikError("foo");

  const runQuery = async () => {
    await callFromNestedFunction(14, async () => {
      try {
        await failQuery(() => new SlonikError("foo", { cause: error }));
      } catch (queryError) {
        t.is(countFrames(queryError, "runQuery"), 0);

        identifyFailedQuery(queryError);

        throw queryError;
      }
    });
  };

  const queryError = await t.throwsAsync(runQuery());

  t.is(countFrames(queryError, "failQuery"), 1);
  t.is(countFrames(queryError, "callFromNestedFunction"), 15);
  t.is(countFrames(queryError, "runQuery"), 1);
});

test("adds the calling functions to an error that was created by code that was not awaited", async (t) => {
  const { promise, reject } = Promise.withResolvers<void>();

  const createError = () => {
    reject(new SlonikError("foo\nbar"));
  };

  setTimeout(createError, 1);

  const runQuery = async () => {
    try {
      await promise;
    } catch (error) {
      identifyFailedQuery(error);

      throw error;
    }
  };

  const error = await t.throwsAsync(runQuery());

  t.true(error?.stack?.startsWith("SlonikError: foo\nbar\n    at "));
  t.is(countFrames(error, "createError"), 1);
  t.is(countFrames(error, "runQuery"), 1);
});

test("identifies an error once", (t) => {
  const error = new SlonikError("foo");

  const runQuery = (sql: string) => {
    identifyFailedQuery(error, sql);
  };

  runQuery("SELECT 1");

  const { stack } = error;

  runQuery("SELECT 2");

  t.is(error.sql, "SELECT 1");
  t.is(error.stack, stack);
});

test("does not modify errors that are not thrown by Slonik", (t) => {
  const error = new Error("foo");
  const { stack } = error;

  identifyFailedQuery(error, "SELECT 1");
  identifyFailedQuery(null, "SELECT 1");

  t.false("sql" in error);
  t.is(error.stack, stack);
});

test.serial("does not capture stack traces when they are disabled", (t) => {
  const { stackTraceLimit } = Error;

  const error = new SlonikError("foo");

  try {
    Error.stackTraceLimit = 0;

    const errorWithoutStackTrace = new SlonikError("foo");

    identifyFailedQuery(errorWithoutStackTrace, "SELECT 1");

    t.is(errorWithoutStackTrace.sql, "SELECT 1");
    t.is(errorWithoutStackTrace.stack, "SlonikError: foo");
    t.is(Error.stackTraceLimit, 0);
  } finally {
    Error.stackTraceLimit = stackTraceLimit;
  }

  identifyFailedQuery(error);

  t.is(Error.stackTraceLimit, stackTraceLimit);
});

test.serial("does not modify stack traces with a custom format", (t) => {
  const { prepareStackTrace } = Error;

  try {
    Error.prepareStackTrace = (_error, callSites) => callSites;

    const error = new SlonikError("foo");
    const { stack } = error;

    identifyFailedQuery(error, "SELECT 1");

    t.is(error.sql, "SELECT 1");
    t.is(error.stack, stack);
  } finally {
    Error.prepareStackTrace = prepareStackTrace;
  }
});
