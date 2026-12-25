import type { Attributes } from "@opentelemetry/api";
import { SlonikError } from "@slonik/errors";

/**
 * @see https://www.postgresql.org/docs/current/errcodes-appendix.html
 */
const POSTGRES_ERROR_CODE_PATTERN = /^[\dA-Z]{5}$/u;

const getPostgresErrorCode = (error: unknown) => {
  if (!(error instanceof SlonikError)) {
    return undefined;
  }

  // The code of a system error can look like the code of a PostgreSQL error, e.g. "EPIPE".
  // The cause is not necessarily an error, e.g. it is the reason of the signal that cancelled the query.
  const isSystemError = (error.cause as undefined | { errno?: unknown })?.errno !== undefined;

  return !isSystemError && POSTGRES_ERROR_CODE_PATTERN.test(error.code ?? "")
    ? error.code
    : undefined;
};

/**
 * Returns the attributes that describe why a query failed.
 * @see https://opentelemetry.io/docs/specs/semconv/db/postgresql/
 */
export const getErrorAttributes = (error: unknown): Attributes => {
  const postgresErrorCode = getPostgresErrorCode(error);

  if (postgresErrorCode) {
    return {
      "db.response.status_code": postgresErrorCode,
      "error.type": postgresErrorCode,
    };
  }

  return {
    "error.type": error instanceof Error ? error.name : "_OTHER",
  };
};
