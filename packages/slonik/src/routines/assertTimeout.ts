import type { InvalidConfigurationError, InvalidInputError } from "@slonik/errors";

// The longest delay that setTimeout supports; longer delays fire immediately.
const MAXIMUM_TIMEOUT = 2_147_483_647;

export const assertTimeout = (
  name: string,
  value: unknown,
  minimum: number,
  InvalidTimeoutError: typeof InvalidConfigurationError | typeof InvalidInputError,
) => {
  if (
    value !== undefined &&
    value !== "DISABLE_TIMEOUT" &&
    !(typeof value === "number" && value >= minimum && value <= MAXIMUM_TIMEOUT)
  ) {
    throw new InvalidTimeoutError(
      `${name} must be "DISABLE_TIMEOUT" or a number between ${minimum} and ${MAXIMUM_TIMEOUT}.`,
    );
  }
};
