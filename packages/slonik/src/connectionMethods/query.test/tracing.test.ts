import { createPool } from "../../factories/createPool.js";
import { createTestRunner } from "../../helpers.test/createTestRunner.js";
import { sql } from "../../index.js";
import { SpanKind, trace } from "@opentelemetry/api";
import type { Attributes, SpanOptions, TracerProvider } from "@opentelemetry/api";
import { createPgDriverFactory } from "@slonik/pg-driver";
import { parseDsn } from "@slonik/utilities";

type RecordedSpan = {
  attributes: Attributes;
  kind?: SpanKind;
  name: string;
};

const recordedSpans: RecordedSpan[] = [];

const startActiveSpan = (name: string, ...parameters: unknown[]) => {
  const routine = parameters.pop() as (span: unknown) => unknown;
  const { attributes, kind } = (parameters[0] ?? {}) as SpanOptions;

  const recordedSpan = {
    attributes: { ...attributes },
    kind,
    name,
  };

  recordedSpans.push(recordedSpan);

  return routine({
    end: () => {},
    recordException: () => {},
    setAttribute: (key: string, value: string) => {
      recordedSpan.attributes[key] = value;
    },
    setAttributes: (additionalAttributes: Attributes) => {
      Object.assign(recordedSpan.attributes, additionalAttributes);
    },
    setStatus: () => {},
  });
};

trace.setGlobalTracerProvider({
  getTracer: () => {
    return { startActiveSpan };
  },
} as unknown as TracerProvider);

const driverFactory = createPgDriverFactory();

const { test } = createTestRunner(driverFactory, "tracing");

const getQuerySpan = () => {
  return recordedSpans.findLast(({ name }) => name === "slonik.executeQuery");
};

const getExpectedDatabaseAttributes = (dsn: string) => {
  const { databaseName, host, port } = parseDsn(dsn);

  return {
    "db.namespace": databaseName,
    "db.system.name": "postgresql",
    "server.address": host,
    ...(port && port !== 5_432 ? { "server.port": port } : {}),
  };
};

test.serial("describes a query using the standard attributes", async (t) => {
  const pool = await createPool(t.context.dsn, {
    driverFactory,
    tracing: true,
  });

  await pool.query(sql.unsafe`SELECT ${"foo"}`);

  t.deepEqual(getQuerySpan(), {
    attributes: {
      ...getExpectedDatabaseAttributes(t.context.dsn),
      "db.query.text": "SELECT $1",
      sql: "SELECT $slonik_1",
    },
    kind: SpanKind.CLIENT,
    name: "slonik.executeQuery",
  });

  await pool.end();
});

test.serial("describes the query that is sent to the database", async (t) => {
  const pool = await createPool(t.context.dsn, {
    driverFactory,
    interceptors: [
      {
        name: "foo",
        transformQuery: (queryContext, query) => {
          return {
            ...query,
            sql: `/* foo */ ${query.sql}`,
          };
        },
      },
    ],
    tracing: true,
  });

  await pool.query(sql.unsafe`SELECT ${"foo"}`);

  t.is(getQuerySpan()?.attributes["db.query.text"], "/* foo */ SELECT $1");

  await pool.end();
});

test.serial("describes why a query failed", async (t) => {
  const pool = await createPool(t.context.dsn, {
    driverFactory,
    tracing: true,
  });

  pool.on("error", () => {});

  await t.throwsAsync(pool.query(sql.unsafe`SELECT foo`));

  t.is(getQuerySpan()?.attributes["db.response.status_code"], "42703");
  t.is(getQuerySpan()?.attributes["error.type"], "42703");

  await t.throwsAsync(pool.one(sql.unsafe`SELECT 1 WHERE false`));

  t.is(getQuerySpan()?.attributes["db.response.status_code"], undefined);
  t.is(getQuerySpan()?.attributes["error.type"], "NotFoundError");

  await pool.end();
});
