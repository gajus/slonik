import { StatementCancelledError } from "@slonik/errors";

/**
 * Waits for a promise, unless the signal is aborted first.
 */
export const waitUnlessCancelled = async <T>(
  promise: Promise<T>,
  signal: AbortSignal,
): Promise<T> => {
  if (signal.aborted) {
    throw new StatementCancelledError(signal.reason);
  }

  const cancellation = Promise.withResolvers<never>();

  const onAbort = () => {
    cancellation.reject(new StatementCancelledError(signal.reason));
  };

  signal.addEventListener("abort", onAbort);

  try {
    return await Promise.race([promise, cancellation.promise]);
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
};
