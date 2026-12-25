import { getErrorAttributes } from "./getErrorAttributes.js";
import {
  BackendTerminatedUnexpectedlyError,
  DatabaseError,
  NotFoundError,
  StatementCancelledError,
} from "@slonik/errors";
import test from "ava";

test("describes an error that PostgreSQL reported", (t) => {
  const error = new DatabaseError(Object.assign(new Error("foo"), { code: "42703" }));

  t.deepEqual(getErrorAttributes(error), {
    "db.response.status_code": "42703",
    "error.type": "42703",
  });
});

test("describes an error that PostgreSQL did not report", (t) => {
  const error = new NotFoundError("Query returned no rows.", { sql: "SELECT 1", values: [] });

  t.deepEqual(getErrorAttributes(error), {
    "error.type": "NotFoundError",
  });
});

test("does not mistake the code of a system error for the code of a PostgreSQL error", (t) => {
  const error = new BackendTerminatedUnexpectedlyError(
    Object.assign(new Error("write EPIPE"), { code: "EPIPE", errno: -32 }),
  );

  t.deepEqual(getErrorAttributes(error), {
    "error.type": "BackendTerminatedUnexpectedlyError",
  });
});

test("describes a query that was cancelled using a reason that is not an error", (t) => {
  t.deepEqual(getErrorAttributes(new StatementCancelledError("foo" as unknown as Error)), {
    "db.response.status_code": "57014",
    "error.type": "57014",
  });
});

test("describes an error that was not thrown by Slonik", (t) => {
  t.deepEqual(getErrorAttributes(Object.assign(new TypeError("foo"), { code: "42703" })), {
    "error.type": "TypeError",
  });

  t.deepEqual(getErrorAttributes("foo"), {
    "error.type": "_OTHER",
  });
});
