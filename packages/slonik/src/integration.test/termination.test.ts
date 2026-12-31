/* eslint-disable no-console */

import { startTestContainer } from "../helpers.test/startTestContainer.js";
import { BackendTerminatedUnexpectedlyError, createPool, sql } from "../index.js";
import test from "ava";
import { execSync } from "node:child_process";
import { setTimeout } from "node:timers/promises";

/**
 * @see https://github.com/brianc/node-postgres/issues/3083
 */
test("handles unexpected backend termination", async (t) => {
  try {
    const output = execSync("docker --version", { encoding: "utf8" });

    console.log("Docker CLI is available:", output.trim());
  } catch {
    console.log("Skipper the test. Docker CLI is not available.");

    return;
  }

  const { dsn, terminate } = await startTestContainer("postgres:14");

  const pool = await createPool(dsn);

  // eslint-disable-next-line promise/prefer-await-to-then
  setTimeout(1_000).then(terminate);

  const error = await t.throwsAsync(pool.query(sql.unsafe`SELECT pg_sleep(2)`));

  t.true(error instanceof BackendTerminatedUnexpectedlyError);
});
