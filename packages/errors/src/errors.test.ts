import {
  ConnectionError,
  DatabaseError,
  ForeignKeyIntegrityConstraintViolationError,
  NotNullIntegrityConstraintViolationError,
  QueueTimeoutError,
  SlonikError,
  StatementCancelledError,
  StatementTimeoutError,
  UniqueIntegrityConstraintViolationError,
} from "./errors.js";
import * as errors from "./index.js";
import test from "ava";

test("should be able to create an error", (t) => {
  const error = new SlonikError("foo");

  t.true(error instanceof Error);
});

for (const [name, ErrorClass] of Object.entries(errors)) {
  test(`${name} is named after its class`, (t) => {
    // The constructors expect different arguments, all of which are errors, queries and lists.
    const error = new (ErrorClass as any)(new Error("foo"), { sql: "", values: [] }, []);

    t.true(error instanceof SlonikError);
    t.is(error.name, name);
    t.true(error.stack.startsWith(`${name}: `));
  });
}

test("has the code of the error that caused it", (t) => {
  const cause = Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:5432"), {
    code: "ECONNREFUSED",
  });

  t.is(new ConnectionError("foo", { cause }).code, "ECONNREFUSED");
  t.is(
    new ConnectionError("foo", { cause: new ConnectionError("bar", { cause }) }).code,
    "ECONNREFUSED",
  );
});

test("does not have properties that do not apply", (t) => {
  const error = new SlonikError("foo", { cause: new Error("bar") });

  t.false("code" in error);
  t.false("sql" in error);
});

test("DatabaseError describes the error that the database reported", (t) => {
  const cause = Object.assign(new Error("Insufficient funds"), {
    code: "P0001",
    detail: "The balance is 10.",
    hint: "Top up the account.",
  });

  const error = new DatabaseError(cause);

  t.is(error.message, "Insufficient funds");
  t.is(error.code, "P0001");
  t.is(error.detail, "The balance is 10.");
  t.is(error.hint, "Top up the account.");
  t.is(error.cause, cause);
});

test("detail and hint of DatabaseError are null when they are not reported", (t) => {
  const error = new DatabaseError(new Error("foo"));

  t.is(error.detail, null);
  t.is(error.hint, null);
});

test("QueueTimeoutError is a ConnectionError", (t) => {
  const error = new QueueTimeoutError("foo");

  t.true(error instanceof ConnectionError);
  t.true(error instanceof SlonikError);
});

test("StatementCancelledError has the code of a cancelled query even if its cause does not", (t) => {
  t.is(new StatementCancelledError(new Error("The client disconnected.")).code, "57014");
});

test("StatementTimeoutError is a StatementCancelledError", (t) => {
  const cause = new Error("canceling statement due to statement timeout");
  const error = new StatementTimeoutError(cause);

  t.true(error instanceof StatementCancelledError);
  t.is(error.message, "Statement has been cancelled due to a statement_timeout.");
  t.is(error.cause, cause);
});

test("extracts a single column from a unique violation detail", (t) => {
  const error = new UniqueIntegrityConstraintViolationError(
    Object.assign(new Error("duplicate key value violates unique constraint"), {
      constraint: "person_email_idx",
      detail: "Key (email)=(foo@bar.com) already exists.",
      table: "person",
    }),
  );

  t.deepEqual(error.columns, ["email"]);
  t.is(error.constraint, "person_email_idx");
  t.is(error.detail, "Key (email)=(foo@bar.com) already exists.");
  t.is(error.table, "person");
});

test("extracts composite columns from a unique violation detail", (t) => {
  const error = new UniqueIntegrityConstraintViolationError(
    Object.assign(new Error("duplicate key value violates unique constraint"), {
      detail: "Key (owner_id, name)=(1, example) already exists.",
    }),
  );

  t.deepEqual(error.columns, ["owner_id", "name"]);
});

test("extracts columns from a foreign key violation detail", (t) => {
  const error = new ForeignKeyIntegrityConstraintViolationError(
    Object.assign(new Error("insert or update on table violates foreign key constraint"), {
      detail: 'Key (parent_id)=(1) is not present in table "parent".',
    }),
  );

  t.deepEqual(error.columns, ["parent_id"]);
});

test("extracts the referenced column from a still-referenced foreign key violation detail", (t) => {
  const error = new ForeignKeyIntegrityConstraintViolationError(
    Object.assign(new Error("update or delete on table violates foreign key constraint"), {
      detail: 'Key (id)=(1) is still referenced from table "child".',
    }),
  );

  t.deepEqual(error.columns, ["id"]);
});

test("derives columns from the column field for a not-NULL violation", (t) => {
  const error = new NotNullIntegrityConstraintViolationError(
    Object.assign(new Error("null value in column violates not-null constraint"), {
      column: "name",
      table: "person",
    }),
  );

  t.deepEqual(error.columns, ["name"]);
  t.is(error.column, "name");
});

test("columns is empty when no detail or column is available", (t) => {
  const error = new UniqueIntegrityConstraintViolationError(
    new Error("duplicate key value violates unique constraint"),
  );

  t.deepEqual(error.columns, []);
  t.is(error.detail, null);
});

test("does not extract columns from an expression index detail", (t) => {
  const error = new UniqueIntegrityConstraintViolationError(
    Object.assign(new Error("duplicate key value violates unique constraint"), {
      detail: "Key (lower(email))=(foo@bar.com) already exists.",
    }),
  );

  t.deepEqual(error.columns, []);
});
