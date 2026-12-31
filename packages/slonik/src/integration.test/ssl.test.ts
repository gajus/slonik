import { startTestContainer } from "../helpers.test/startTestContainer.js";
import { createPool, sql } from "../index.js";
import test from "ava";
import { fileURLToPath } from "node:url";

test("makes a connection using SSL", async (t) => {
  // see packages/test-ssls/README.md
  const { dsn, terminate } = await startTestContainer("slonik-ssl-test");

  try {
    const searchParameters = new URLSearchParams();

    // TODO figure out how to test sslmode=require
    // We are now getting an error: SELF_SIGNED_CERT_IN_CHAIN
    searchParameters.set("sslmode", "no-verify");

    searchParameters.set(
      "sslrootcert",
      fileURLToPath(import.meta.resolve("@slonik/test-ssls/root.crt")),
    );
    searchParameters.set(
      "sslcert",
      fileURLToPath(import.meta.resolve("@slonik/test-ssls/slonik.crt")),
    );
    searchParameters.set(
      "sslkey",
      fileURLToPath(import.meta.resolve("@slonik/test-ssls/slonik.key")),
    );

    const pool = await createPool(`${dsn}?${searchParameters}`);

    const result = await pool.one(sql.unsafe`
      SELECT ssl
      FROM pg_stat_ssl
      JOIN pg_stat_activity
        ON pg_stat_ssl.pid = pg_stat_activity.pid;
    `);

    t.deepEqual(result, {
      ssl: true,
    });

    await pool.end();
  } finally {
    terminate();
  }
});
