import { StatementCancelledError } from "@slonik/errors";

export const throwIfCancelled = (signal?: AbortSignal) => {
  if (signal?.aborted) {
    throw new StatementCancelledError(signal.reason);
  }
};
