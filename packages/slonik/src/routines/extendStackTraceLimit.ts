/**
 * Slonik accounts for up to about 20 of the functions between the code that runs a query and the code that fails.
 */
const ADDITIONAL_FRAME_COUNT = 25;

/**
 * Runs a routine that captures a stack trace, and makes room for the code that called Slonik. The functions of Slonik
 * alone can exceed the default limit of the runtime (10).
 */
export const extendStackTraceLimit = (routine: () => void) => {
  const { stackTraceLimit } = Error;

  // Stack traces are disabled.
  if (!(stackTraceLimit > 0)) {
    routine();

    return;
  }

  // Unlike an assignment, this does not throw if the property is read-only, e.g. because the intrinsics are frozen.
  Reflect.set(Error, "stackTraceLimit", stackTraceLimit + ADDITIONAL_FRAME_COUNT);

  try {
    routine();
  } finally {
    Reflect.set(Error, "stackTraceLimit", stackTraceLimit);
  }
};
