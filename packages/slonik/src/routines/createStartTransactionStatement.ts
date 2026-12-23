import type { TransactionOptions } from "../types.js";
import { InvalidInputError } from "@slonik/errors";

const ISOLATION_LEVELS: ReadonlyArray<TransactionOptions["isolationLevel"]> = [
  "READ COMMITTED",
  "READ UNCOMMITTED",
  "REPEATABLE READ",
  "SERIALIZABLE",
];

/**
 * Creates the statement that starts a transaction from the second argument of `transaction()`, which is either options
 * or (deprecated) the retry limit.
 */
export const createStartTransactionStatement = (options?: number | TransactionOptions): string => {
  const { isolationLevel, readOnly }: TransactionOptions =
    typeof options === "number" ? {} : (options ?? {});

  const modes: string[] = [];

  if (isolationLevel !== undefined) {
    // The isolation level becomes a part of the statement, i.e. it must not be an arbitrary string.
    if (!ISOLATION_LEVELS.includes(isolationLevel)) {
      throw new InvalidInputError(
        'isolationLevel must be "READ COMMITTED", "READ UNCOMMITTED", "REPEATABLE READ" or "SERIALIZABLE".',
      );
    }

    modes.push(`ISOLATION LEVEL ${isolationLevel}`);
  }

  if (readOnly !== undefined) {
    if (typeof readOnly !== "boolean") {
      throw new InvalidInputError("readOnly must be a boolean.");
    }

    modes.push(readOnly ? "READ ONLY" : "READ WRITE");
  }

  return `START TRANSACTION ${modes.join(", ")}`.trimEnd();
};
