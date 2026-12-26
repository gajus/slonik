import { parseDsn } from "./parseDsn.js";
import { stringifyDsn } from "./stringifyDsn.js";
import test from "ava";

const dsns = [
  "postgresql://",
  "postgresql://localhost",
  "postgresql://localhost:5432",
  "postgresql://localhost/foo",
  "postgresql://foo@localhost",
  "postgresql://foo:bar@localhost",
  "postgresql://foo@localhost/bar",
  "postgresql://foo@localhost/bar?application_name=foo",
  "postgresql://foo@localhost/bar?options=-c%20search_path%3Dfoo",
  "postgresql://foo@localhost/bar?sslmode=no-verify",
  "postgresql://foo@localhost/bar?sslmode=verify-full",
  "postgresql://fo%2Fo:b%2Far@localhost/ba%2Fz",
  "postgresql://user:pass@[::1]:5432/db",
];

for (const dsn of dsns) {
  test("creates DSN " + dsn, (t) => {
    t.is(stringifyDsn(parseDsn(dsn)), dsn);
  });
}

test("brackets an IPv6 host", (t) => {
  t.is(stringifyDsn({ host: "::1" }), "postgresql://[::1]");
});

test("does not add brackets to a host that already has them", (t) => {
  t.is(stringifyDsn({ host: "[::1]" }), "postgresql://[::1]");
});
