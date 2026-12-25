import type { PrimitiveValueExpression, Query, QueryResultRow } from "@slonik/types";
import type { StandardSchemaV1 } from "@standard-schema/spec";

type IntegrityConstraintViolationErrorCause = Error & {
  column?: string;
  constraint?: string;
  detail?: string;
  table?: string;
};

type DatabaseErrorCause = Error & {
  detail?: string;
  hint?: string;
};

/**
 * The base class of the errors that Slonik throws.
 * @see https://github.com/gajus/slonik#error-handling
 */
export class SlonikError extends Error {
  /**
   * The original error, e.g. the error of the `pg` driver.
   */
  public override readonly cause?: Error;

  /**
   * The code of the error that caused this error: the PostgreSQL error code (e.g. "42703"), or the code of the
   * system error (e.g. "ECONNREFUSED") if the connection failed.
   * @see https://www.postgresql.org/docs/current/errcodes-appendix.html
   */
  declare public readonly code?: string;

  public readonly message: string;

  // Named explicitly, because the name of the class changes when the code is minified.
  public override name = "SlonikError";

  /**
   * The SQL of the query that failed. It does not include the values that are bound to the query.
   */
  declare public sql?: string;

  public constructor(message: string, options?: { cause?: Error }) {
    super(message);

    this.message = message || this.constructor.name;
    this.cause = options?.cause;

    const code = (this.cause as undefined | { code?: unknown })?.code;

    if (typeof code === "string") {
      this.code = code;
    }
  }
}

/**
 * The connection was closed on purpose, e.g. because the database is shutting down, or because of
 * `pg_terminate_backend`.
 */
export class BackendTerminatedError extends SlonikError {
  public override name = "BackendTerminatedError";

  public constructor(error: Error) {
    super("Backend has been terminated.", { cause: error });
  }
}

/**
 * The connection was lost while it was used, e.g. because of a network failure, or because the database crashed.
 */
export class BackendTerminatedUnexpectedlyError extends SlonikError {
  public override name = "BackendTerminatedUnexpectedlyError";

  public constructor(error: Error) {
    super("Backend has been terminated unexpectedly.", { cause: error });
  }
}

const INDEX_VALUE_DESCRIPTION_PATTERN = /\(([^)]+)\)=\(/u;

/**
 * Postgres only populates the wire-protocol `column` field for not-NULL
 * violations (23502). For unique (23505) and foreign key (23503) violations the
 * offending column(s) are described only inside the `detail` string, e.g.
 * `Key (email)=(foo@bar.com) already exists.`. We extract the column list from
 * the leading `(columns)=(values)` descriptor, which Postgres emits verbatim
 * regardless of `lc_messages` (only the surrounding prose is localized).
 * Expression and partial index columns are intentionally not extracted – the
 * array is left empty rather than reporting a partial or misleading name.
 */
const parseIntegrityConstraintViolationColumns = (
  error: IntegrityConstraintViolationErrorCause,
): readonly string[] => {
  if (error.column) {
    return [error.column];
  }

  const indexValueDescription = error.detail?.match(INDEX_VALUE_DESCRIPTION_PATTERN);

  if (!indexValueDescription) {
    return [];
  }

  return indexValueDescription[1].split(",").map((column) => column.trim());
};

/**
 * The base class of the errors about constraints, e.g. `UniqueIntegrityConstraintViolationError`.
 */
export class IntegrityConstraintViolationError extends SlonikError {
  /**
   * The name of the column, if the constraint is a not-NULL constraint. Otherwise, `null` (see `columns`).
   */
  public column: null | string;

  /**
   * The names of the columns that violate the constraint. Empty if the database does not report them, e.g. if the
   * constraint is a check constraint.
   */
  public columns: readonly string[];

  /**
   * The name of the constraint, if the database reports it.
   */
  public constraint: null | string;

  /**
   * The description of the values that violate the constraint, e.g. "Key (email)=(foo@example.com) already exists.".
   */
  public detail: null | string;

  public override name = "IntegrityConstraintViolationError";

  /**
   * The name of the table, if the database reports it.
   */
  public table: null | string;

  public constructor(message: string, error: IntegrityConstraintViolationErrorCause) {
    super(message, { cause: error });

    this.constraint = error.constraint ?? null;

    this.column = error.column ?? null;

    this.columns = parseIntegrityConstraintViolationColumns(error);

    this.detail = error.detail ?? null;

    this.table = error.table ?? null;
  }
}

/**
 * A row conflicts with another row according to an `EXCLUDE` constraint.
 */
export class CheckExclusionConstraintViolationError extends IntegrityConstraintViolationError {
  public override name = "CheckExclusionConstraintViolationError";

  public constructor(error: IntegrityConstraintViolationErrorCause) {
    super("Query violates a check exclusion constraint.", error);
  }
}

/**
 * A row violates a `CHECK` constraint.
 */
export class CheckIntegrityConstraintViolationError extends IntegrityConstraintViolationError {
  public override name = "CheckIntegrityConstraintViolationError";

  public constructor(error: IntegrityConstraintViolationErrorCause) {
    super("Query violates a check integrity constraint.", error);
  }
}

/**
 * A connection cannot be established. `cause` describes why the last attempt failed.
 */
export class ConnectionError extends SlonikError {
  public override name = "ConnectionError";
}

/**
 * An error reported by PostgreSQL that does not have a dedicated class, e.g. a reference to a column that does not
 * exist, or an exception raised by a PL/pgSQL function. Use `code` to tell these errors apart.
 */
export class DatabaseError extends SlonikError {
  /**
   * Additional information about the error, if the database reports it.
   */
  public detail: null | string;

  /**
   * A suggestion how to fix the error, if the database has one.
   */
  public hint: null | string;

  public override name = "DatabaseError";

  public constructor(error: DatabaseErrorCause) {
    super(error.message, { cause: error });

    this.detail = error.detail ?? null;

    this.hint = error.hint ?? null;
  }
}

/**
 * The query succeeded, but its result is not what the query method expects, e.g. `one` returned multiple rows. If the
 * query must return a row, but it returned none, then the error is `NotFoundError`.
 */
export class DataIntegrityError extends SlonikError {
  public override name = "DataIntegrityError";

  /**
   * The SQL of the query.
   */
  public sql: string;

  /**
   * The values that are bound to the query.
   */
  public values: readonly PrimitiveValueExpression[];

  public constructor(message: string, query: Query) {
    super(message);

    this.sql = query.sql;
    this.values = query.values;
  }
}

/**
 * A row refers to a row that does not exist, or a row that other rows refer to cannot be deleted.
 */
export class ForeignKeyIntegrityConstraintViolationError extends IntegrityConstraintViolationError {
  public override name = "ForeignKeyIntegrityConstraintViolationError";

  public constructor(error: IntegrityConstraintViolationErrorCause) {
    super("Query violates a foreign key integrity constraint.", error);
  }
}

/**
 * A transaction did not execute any queries for longer than `idleInTransactionSessionTimeout`.
 */
export class IdleTransactionTimeoutError extends SlonikError {
  public override name = "IdleTransactionTimeoutError";

  public constructor(error: Error) {
    super("Connection terminated due to idle-in-transaction timeout.", {
      cause: error,
    });
  }
}

/**
 * The SQL has a syntax error.
 */
export class InputSyntaxError extends SlonikError {
  public override name = "InputSyntaxError";

  /**
   * The SQL of the query.
   */
  public sql: string;

  public constructor(error: Error, query: Query) {
    super(error.message, {
      cause: error,
    });

    this.sql = query.sql;
  }
}

/**
 * The configuration that was passed to `createPool` is invalid.
 */
export class InvalidConfigurationError extends SlonikError {
  public override name = "InvalidConfigurationError";
}

/**
 * A query cannot be created or executed because of its input, e.g. an interpolated value is `undefined`, or the database
 * cannot convert a value to the type of a column.
 */
export class InvalidInputError extends SlonikError {
  public override name = "InvalidInputError";
}

/**
 * The query returned no rows, but the query method (e.g. `one`) expects at least one.
 */
export class NotFoundError extends DataIntegrityError {
  public override name = "NotFoundError";
}

/**
 * The value of a column that must not be `NULL` is `NULL`.
 */
export class NotNullIntegrityConstraintViolationError extends IntegrityConstraintViolationError {
  public override name = "NotNullIntegrityConstraintViolationError";

  public constructor(error: IntegrityConstraintViolationErrorCause) {
    super("Query violates a not NULL integrity constraint.", error);
  }
}

/**
 * The pool is full, and no connection became available within `queueTimeout`.
 */
export class QueueTimeoutError extends ConnectionError {
  public override name = "QueueTimeoutError";
}

/**
 * A row does not match the schema of the query. Slonik does not throw this error itself. It is thrown by a
 * [result parser interceptor](https://github.com/gajus/slonik#result-parser-interceptor).
 */
export class SchemaValidationError extends SlonikError {
  /**
   * How the row differs from the schema.
   */
  public issues: readonly StandardSchemaV1.Issue[];

  public override name = "SchemaValidationError";

  /**
   * The row that does not match the schema.
   */
  public row: QueryResultRow;

  /**
   * The SQL of the query.
   */
  public sql: string;

  /**
   * The values that are bound to the query.
   */
  public values: readonly PrimitiveValueExpression[];

  public constructor(query: Query, row: QueryResultRow, issues: readonly StandardSchemaV1.Issue[]) {
    super("Query returned rows that do not conform with the schema.");

    this.sql = query.sql;
    this.values = query.values;
    this.row = row;
    this.issues = issues;
  }
}

/**
 * The database did not send any data for `socketTimeout` while it was executing the query.
 */
export class SocketTimeoutError extends SlonikError {
  public override name = "SocketTimeoutError";
}

/**
 * The query was cancelled, e.g. using its `signal`, or because of `pg_cancel_backend`.
 */
export class StatementCancelledError extends SlonikError {
  // query_canceled. The cause does not have it if the statement was cancelled before it was sent to the database.
  public override readonly code: string = "57014";

  public override name = "StatementCancelledError";

  public constructor(error: Error, message = "Statement has been cancelled.") {
    super(message, { cause: error });
  }
}

// @todo When does restrict_violation and exclusion_violation happen?
// @see https://www.postgresql.org/docs/9.4/static/errcodes-appendix.html

/**
 * The query took longer than `statementTimeout`.
 */
export class StatementTimeoutError extends StatementCancelledError {
  public override name = "StatementTimeoutError";

  public constructor(error: Error) {
    super(error, "Statement has been cancelled due to a statement_timeout.");
  }
}

/**
 * The query cannot lock a row, because another transaction has moved the row to another partition.
 */
export class TupleMovedToAnotherPartitionError extends SlonikError {
  public override name = "TupleMovedToAnotherPartitionError";

  public constructor(error: Error) {
    super("Tuple moved to another partition due to concurrent update.", {
      cause: error,
    });
  }
}

/**
 * A query was executed inside of a transaction using another connection, e.g. using the pool. Use the connection that is
 * passed to the transaction handler, or `runOutsideTransaction` if the query must not be a part of the transaction.
 */
export class UnexpectedForeignConnectionError extends SlonikError {
  public override name = "UnexpectedForeignConnectionError";

  public constructor() {
    super("Cannot run a query inside a transaction using a foreign connection.");
  }
}

/**
 * An operation is not possible in the current state, e.g. a query was executed after the pool or the transaction has
 * ended.
 */
export class UnexpectedStateError extends SlonikError {
  public override name = "UnexpectedStateError";
}

/**
 * A row with the same values already exists, i.e. the query violates a `UNIQUE` or `PRIMARY KEY` constraint.
 */
export class UniqueIntegrityConstraintViolationError extends IntegrityConstraintViolationError {
  public override name = "UniqueIntegrityConstraintViolationError";

  public constructor(error: IntegrityConstraintViolationErrorCause) {
    super("Query violates a unique integrity constraint.", error);
  }
}
