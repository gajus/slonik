import type { TransactionOptions } from "../types.js";
import { createStartTransactionStatement } from "./createStartTransactionStatement.js";
import { InvalidInputError } from "@slonik/errors";
import test from "ava";

test("uses the default modes of the database unless they are specified", (t) => {
  t.is(createStartTransactionStatement(), "START TRANSACTION");
  t.is(createStartTransactionStatement({}), "START TRANSACTION");
  t.is(createStartTransactionStatement({ retryLimit: 3 }), "START TRANSACTION");
  t.is(createStartTransactionStatement(3), "START TRANSACTION");
});

test("specifies the modes of the transaction", (t) => {
  t.is(
    createStartTransactionStatement({ isolationLevel: "SERIALIZABLE" }),
    "START TRANSACTION ISOLATION LEVEL SERIALIZABLE",
  );
  t.is(createStartTransactionStatement({ readOnly: true }), "START TRANSACTION READ ONLY");
  t.is(createStartTransactionStatement({ readOnly: false }), "START TRANSACTION READ WRITE");
  t.is(
    createStartTransactionStatement({ isolationLevel: "REPEATABLE READ", readOnly: true }),
    "START TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY",
  );
});

test("rejects modes that do not exist", (t) => {
  for (const isolationLevel of ["serializable", "SERIALIZABLE; DROP TABLE person", "", null]) {
    t.throws(() => createStartTransactionStatement({ isolationLevel } as TransactionOptions), {
      instanceOf: InvalidInputError,
      message:
        'isolationLevel must be "READ COMMITTED", "READ UNCOMMITTED", "REPEATABLE READ" or "SERIALIZABLE".',
    });
  }

  for (const readOnly of ["false", 1, null]) {
    t.throws(() => createStartTransactionStatement({ readOnly } as unknown as TransactionOptions), {
      instanceOf: InvalidInputError,
      message: "readOnly must be a boolean.",
    });
  }
});
