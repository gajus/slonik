import { createClientConfiguration } from "../helpers.test/createClientConfiguration.js";
import { getDatabaseAttributes } from "./getDatabaseAttributes.js";
import test from "ava";

const testAttributes = test.macro((t, attributes: Record<string, unknown>) => {
  t.deepEqual(
    getDatabaseAttributes({
      ...createClientConfiguration(),
      connectionUri: t.title,
    }),
    {
      "db.system.name": "postgresql",
      ...attributes,
    },
  );
});

test("postgres://", testAttributes, {});

test("postgres://foo:bar@db.example.com/baz", testAttributes, {
  "db.namespace": "baz",
  "server.address": "db.example.com",
});

test("postgres://db.example.com:5432/baz", testAttributes, {
  "db.namespace": "baz",
  "server.address": "db.example.com",
});

test("postgres://db.example.com:6432/baz", testAttributes, {
  "db.namespace": "baz",
  "server.address": "db.example.com",
  "server.port": 6_432,
});

test("postgres:///baz?host=/var/run/postgresql", testAttributes, {
  "db.namespace": "baz",
  "server.address": "/var/run/postgresql",
});

test("a URI that Slonik does not understand", testAttributes, {});
