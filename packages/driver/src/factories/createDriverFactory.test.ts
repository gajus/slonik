import { createDriverFactory } from "./createDriverFactory.js";
import type { DriverQueryResult } from "./createDriverFactory.js";
import test from "ava";

test("destroys client when resetConnection fails during release", async (t) => {
  let resetCallCount = 0;

  const driverFactory = createDriverFactory(async () => {
    return {
      createPoolClient: async () => {
        return {
          connect: async () => {},
          end: async () => {},
          query: async () => {
            return {
              command: "SELECT" as const,
              fields: [],
              rowCount: 0,
              rows: [],
            };
          },
          stream: () => {
            throw new Error("stream is not implemented in this test driver");
          },
        };
      },
    };
  });

  const driver = await driverFactory({
    driverConfiguration: {
      connectionTimeout: 1_000,
      connectionUri: "postgresql://",
      gracefulTerminationTimeout: 100,
      idleInTransactionSessionTimeout: "DISABLE_TIMEOUT",
      idleTimeout: "DISABLE_TIMEOUT",
      maximumConnectionAge: "DISABLE_TIMEOUT",
      maximumPoolSize: 1,
      minimumPoolSize: 0,
      resetConnection: async () => {
        resetCallCount++;

        if (resetCallCount === 1) {
          throw new Error("reset failed");
        }
      },
      statementTimeout: "DISABLE_TIMEOUT",
      typeParsers: [],
    },
  });

  const client = await driver.createClient();

  client.acquire();

  const error = await t.throwsAsync(client.release());

  t.is(error?.message, "reset failed");
  t.is(client.state(), "PENDING_DESTROY");
});

test("a client is active until the last of its overlapping queries ends", async (t) => {
  const queries: Array<PromiseWithResolvers<DriverQueryResult>> = [];

  const driverFactory = createDriverFactory(async () => {
    return {
      createPoolClient: async () => {
        return {
          connect: async () => {},
          end: async () => {},
          query: async () => {
            const query = Promise.withResolvers<DriverQueryResult>();

            queries.push(query);

            return await query.promise;
          },
          stream: () => {
            throw new Error("stream is not implemented in this test driver");
          },
        };
      },
    };
  });

  const driver = await driverFactory({
    driverConfiguration: {
      connectionTimeout: 1_000,
      connectionUri: "postgresql://",
      gracefulTerminationTimeout: 100,
      idleInTransactionSessionTimeout: "DISABLE_TIMEOUT",
      idleTimeout: "DISABLE_TIMEOUT",
      maximumConnectionAge: "DISABLE_TIMEOUT",
      maximumPoolSize: 1,
      minimumPoolSize: 0,
      resetConnection: async () => {},
      statementTimeout: "DISABLE_TIMEOUT",
      typeParsers: [],
    },
  });

  const client = await driver.createClient();

  client.acquire();

  const firstQuery = client.query("SELECT 1");
  const secondQuery = client.query("SELECT 2");

  const result: DriverQueryResult = {
    command: "SELECT",
    fields: [],
    rowCount: 0,
    rows: [],
  };

  queries[0].resolve(result);

  t.is(await firstQuery, result);

  await t.throwsAsync(client.release(), { message: "Client has an active query." });

  queries[1].resolve(result);

  t.is(await secondQuery, result);
});
