import { FragmentToken } from "../../tokens.js";
import { createSqlTag } from "../createSqlTag.js";
import test from "ava";

const sql = createSqlTag();

test("creates a list of values", (t) => {
  const query = sql.fragment`SELECT (${sql.join([1, 2, 3], sql.fragment`, `)})`;

  t.deepEqual(query, {
    sql: "SELECT ($slonik_1, $slonik_2, $slonik_3)",
    type: FragmentToken,
    values: [1, 2, 3],
  });
});

test("creates a list of values using glue", (t) => {
  const query = sql.fragment`SELECT ${sql.join(
    [sql.fragment`TRUE`, sql.fragment`TRUE`],
    sql.fragment` AND `,
  )}`;

  t.deepEqual(query, {
    sql: "SELECT TRUE AND TRUE",
    type: FragmentToken,
    values: [],
  });
});

test("interpolates bound values in glue", (t) => {
  const query = sql.fragment`SELECT ${sql.join([1, 2, 3], sql.fragment` || ${"-"} || `)}`;

  t.deepEqual(query, {
    sql: "SELECT $slonik_1 || $slonik_2 || $slonik_3 || $slonik_4 || $slonik_5",
    type: FragmentToken,
    values: [1, "-", 2, "-", 3],
  });
});

test("interpolates bound values in glue between fragments without values", (t) => {
  const query = sql.fragment`SELECT ${sql.join(
    [sql.fragment`a`, sql.fragment`b`],
    sql.fragment` || ${"-"} || `,
  )}`;

  t.deepEqual(query, {
    sql: "SELECT a || $slonik_1 || b",
    type: FragmentToken,
    values: ["-"],
  });
});

test("offsets bound values in glue alongside surrounding parameters", (t) => {
  const query = sql.fragment`SELECT ${"prefix"}, ${sql.join(
    [sql.fragment`a(${1})`, sql.fragment`b(${2})`],
    sql.fragment` || ${"-"} || ${"+"} || `,
  )}, ${"suffix"}`;

  t.deepEqual(query, {
    sql: "SELECT $slonik_1, a($slonik_2) || $slonik_3 || $slonik_4 || b($slonik_5), $slonik_6",
    type: FragmentToken,
    values: ["prefix", 1, "-", "+", 2, "suffix"],
  });
});

test("does not bind glue values for a single member", (t) => {
  const query = sql.fragment`SELECT ${sql.join([1], sql.fragment` || ${"-"} || `)}`;

  t.deepEqual(query, {
    sql: "SELECT $slonik_1",
    type: FragmentToken,
    values: [1],
  });
});

test("nests expressions with bound values in glue", (t) => {
  const query = sql.fragment`SELECT ${sql.join(
    [
      sql.fragment`(${sql.join([1, 2], sql.fragment` || ${"-"} || `)})`,
      sql.fragment`(${sql.join([3, 4], sql.fragment` || ${"+"} || `)})`,
    ],
    sql.fragment` || ${","} || `,
  )}`;

  t.deepEqual(query, {
    sql: "SELECT ($slonik_1 || $slonik_2 || $slonik_3) || $slonik_4 || ($slonik_5 || $slonik_6 || $slonik_7)",
    type: FragmentToken,
    values: [1, "-", 2, ",", 3, "+", 4],
  });
});

test("interpolates SQL tokens", (t) => {
  const query = sql.fragment`SELECT (${sql.join([1, sql.fragment`foo`, 3], sql.fragment`, `)})`;

  t.deepEqual(query, {
    sql: "SELECT ($slonik_1, foo, $slonik_2)",
    type: FragmentToken,
    values: [1, 3],
  });
});

test("interpolates SQL tokens with bound values", (t) => {
  const query = sql.fragment`SELECT ${sql.join(
    [1, sql.fragment`to_timestamp(${2}), ${3}`, 4],
    sql.fragment`, `,
  )}`;

  t.deepEqual(query, {
    sql: "SELECT $slonik_1, to_timestamp($slonik_2), $slonik_3, $slonik_4",
    type: FragmentToken,
    values: [1, 2, 3, 4],
  });
});

test("offsets positional parameter indexes", (t) => {
  const query = sql.fragment`SELECT ${1}, ${sql.join(
    [1, sql.fragment`to_timestamp(${2}), ${3}`, 4],
    sql.fragment`, `,
  )}, ${3}`;

  t.deepEqual(query, {
    sql: "SELECT $slonik_1, $slonik_2, to_timestamp($slonik_3), $slonik_4, $slonik_5, $slonik_6",
    type: FragmentToken,
    values: [1, 1, 2, 3, 4, 3],
  });
});

test("supports bigint", (t) => {
  const query = sql.fragment`SELECT ${1n}, ${sql.join(
    [sql.fragment`to_timestamp(${2n})`, 3n],
    sql.fragment`, `,
  )}, ${4n}`;

  t.deepEqual(query, {
    sql: "SELECT $slonik_1, to_timestamp($slonik_2), $slonik_3, $slonik_4",
    type: FragmentToken,
    values: [1n, 2n, 3n, 4n],
  });
});

test("nests expressions", (t) => {
  const query = sql.fragment`SELECT ${sql.join(
    [
      sql.fragment`(${sql.join([1, 2], sql.fragment`, `)})`,
      sql.fragment`(${sql.join([3, 4], sql.fragment`, `)})`,
    ],
    sql.fragment`, `,
  )}`;

  t.deepEqual(query, {
    sql: "SELECT ($slonik_1, $slonik_2), ($slonik_3, $slonik_4)",
    type: FragmentToken,
    values: [1, 2, 3, 4],
  });
});

test("binary join expressions", (t) => {
  const data = Buffer.from("1f", "hex");
  const query = sql.fragment`SELECT (${sql.join(["a", sql.binary(data)], sql.fragment`, `)})`;

  t.deepEqual(query, {
    sql: "SELECT ($slonik_1, $slonik_2)",
    type: FragmentToken,
    values: ["a", data],
  });
});

test("throws is member is not a SQL token or a primitive value expression", (t) => {
  const error = t.throws(() => {
    sql.fragment`${sql.join(
      [
        // @ts-expect-error - intentional
        () => {},
      ],
      sql.fragment`, `,
    )}`;
  });

  t.is(
    error?.message,
    "Invalid list member type. Must be a SQL token or a primitive value expression.",
  );
});

test("throws if a member is an array", (t) => {
  const error = t.throws(() => {
    sql.fragment`${sql.join(
      [
        // @ts-expect-error - intentional: arrays are rejected at compile time and at runtime (use sql.array)
        [1, 2, 3],
      ],
      sql.fragment`, `,
    )}`;
  });

  t.is(
    error?.message,
    "Invalid list member type. Must be a SQL token or a primitive value expression.",
  );
});
