import { interpolateNamedParameterReferences } from "./interpolateNamedParameterReferences.js";
import test from "ava";
import { sql } from "slonik";

test("does not error when placeholders are absent", (t) => {
  const sqlFragment = interpolateNamedParameterReferences("SELECT 1", {});

  t.is(sqlFragment.sql, "SELECT 1");

  t.deepEqual(sqlFragment.values, []);
});

test("interpolates a named parameter reference", (t) => {
  const sqlFragment = interpolateNamedParameterReferences("SELECT :foo", {
    foo: "FOO",
  });

  t.is(sqlFragment.sql, "SELECT $slonik_1");

  t.deepEqual(sqlFragment.values, ["FOO"]);
});

test("interpolates multiple named parameter references", (t) => {
  const sqlFragment = interpolateNamedParameterReferences("SELECT :foo, :bar", {
    bar: "BAR",
    foo: "FOO",
  });

  t.is(sqlFragment.sql, "SELECT $slonik_1, $slonik_2");

  t.deepEqual(sqlFragment.values, ["FOO", "BAR"]);
});

test("interpolates a named parameter reference at the start of the query", (t) => {
  const sqlFragment = interpolateNamedParameterReferences(":foo, :bar", {
    bar: "BAR",
    foo: "FOO",
  });

  t.is(sqlFragment.sql, "$slonik_1, $slonik_2");

  t.deepEqual(sqlFragment.values, ["FOO", "BAR"]);
});

test("interpolates multiple named parameter references (same name)", (t) => {
  const sqlFragment = interpolateNamedParameterReferences("SELECT :foo, :foo", {
    foo: "FOO",
  });

  t.is(sqlFragment.sql, "SELECT $slonik_1, $slonik_2");

  t.deepEqual(sqlFragment.values, ["FOO", "FOO"]);
});

test("interpolates named parameter references that contain upper-case letters and digits", (t) => {
  const sqlFragment = interpolateNamedParameterReferences("SELECT :userId::int4, :address_1", {
    address_1: "FOO",
    userId: 1,
  });

  t.is(sqlFragment.sql, "SELECT $slonik_1::int4, $slonik_2");

  t.deepEqual(sqlFragment.values, [1, "FOO"]);
});

test("distinguishes between named parameters that start with the same characters", (t) => {
  const sqlFragment = interpolateNamedParameterReferences("SELECT :user, :userId, :user1", {
    user: "FOO",
    user1: "BAR",
    userId: "BAZ",
  });

  t.is(sqlFragment.sql, "SELECT $slonik_1, $slonik_2, $slonik_3");

  t.deepEqual(sqlFragment.values, ["FOO", "BAZ", "BAR"]);
});

test("throws if only a part of the name of a named parameter reference has a matching value", (t) => {
  t.throws(
    () => {
      interpolateNamedParameterReferences("SELECT :userId", {
        user: "FOO",
      });
    },
    {
      message: "Named parameter reference does not have a matching value.",
    },
  );
});

test("does not interpret text that is not a named parameter reference", (t) => {
  const query = "SELECT '12 :30', to_char(now(), 'HH24 :MI'), foo(bar :=1), baz ::text, qux[1 :2]";

  const sqlFragment = interpolateNamedParameterReferences(query);

  t.is(sqlFragment.sql, query);

  t.deepEqual(sqlFragment.values, []);
});

test("interpolates SQL token", (t) => {
  const sqlFragment = interpolateNamedParameterReferences("SELECT :foo", {
    foo: sql.fragment`${"foo"}`,
  });

  t.is(sqlFragment.sql, "SELECT $slonik_1");

  t.deepEqual(sqlFragment.values, ["foo"]);
});

test("throws if named parameter references does not have a matching value", (t) => {
  t.throws(
    () => {
      interpolateNamedParameterReferences("SELECT :foo, :bar", {
        foo: "FOO",
      });
    },
    {
      message: "Named parameter reference does not have a matching value.",
    },
  );
});

test("throws if values object contains property names not present as named parameter references in the query", (t) => {
  t.throws(
    (): void => {
      interpolateNamedParameterReferences("SELECT :foo", {
        bar: "BAR",
        foo: "FOO",
      });
    },
    {
      message:
        "Values object contains value(s) not present as named parameter references in the query.",
    },
  );
});
