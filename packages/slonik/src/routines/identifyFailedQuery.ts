import { extendStackTraceLimit } from "./extendStackTraceLimit.js";
import { SlonikError } from "@slonik/errors";

const identifiedErrors = new WeakSet<SlonikError>();

/**
 * Returns the frames of the caller that are missing from the stack trace of the error, i.e. those that follow the frames
 * that both have in common. The two do not overlap if the error was created by code that was not awaited, e.g. a stream.
 */
const getMissingFrames = (stackTrace: readonly string[], callerFrames: readonly string[]) => {
  for (let start = 0; start < stackTrace.length; start++) {
    const lastFrames = stackTrace.slice(start);

    const overlapStart = callerFrames.findIndex((_, offset) => {
      return lastFrames.every((frame, index) => frame === callerFrames[offset + index]);
    });

    if (overlapStart !== -1) {
      return callerFrames.slice(overlapStart + lastFrames.length);
    }
  }

  return callerFrames;
};

/**
 * Makes an error identify the query that failed (`sql`) and the code that ran the query (`stack`).
 *
 * The stack trace of an error starts where the error was created, i.e. usually in the driver, and it is too short to
 * include the code that ran the query. That code is found by capturing a longer stack trace as the error passes through
 * Slonik, i.e. successful queries do not pay for it.
 *
 * Errors that are not thrown by Slonik (e.g. by a type parser, an interceptor or a stream handler) are not modified.
 */
export const identifyFailedQuery = (error: unknown, sql?: string) => {
  // An error is identified by the innermost function that knows about the query.
  if (!(error instanceof SlonikError) || identifiedErrors.has(error)) {
    return;
  }

  identifiedErrors.add(error);

  if (sql !== undefined) {
    // See the comment in `formatSlonikPlaceholder` for why the internal prefix exists.
    error.sql ??= sql.replaceAll("$slonik_", "$");
  }

  const caller: { stack?: string } = {};

  extendStackTraceLimit(() => {
    Error.captureStackTrace(caller, identifyFailedQuery);
  });

  // `Error.prepareStackTrace` can return anything.
  if (typeof error.stack !== "string" || typeof caller.stack !== "string") {
    return;
  }

  const stackTrace = error.stack.split("\n");
  const [, ...callerFrames] = caller.stack.split("\n");

  error.stack = [...stackTrace, ...getMissingFrames(stackTrace, callerFrames)].join("\n");
};
