import type { DriverTypeParser } from "@slonik/driver";

const timestampParser = (value: null | string) => {
  if (value === "infinity") {
    return Number.POSITIVE_INFINITY;
  }

  if (value === "-infinity") {
    return Number.NEGATIVE_INFINITY;
  }

  return value === null ? value : Date.parse(value + " UTC");
};

/**
 * Parses `timestamp` as a unix timestamp (in milliseconds). The value is assumed to be in the UTC time zone.
 */
export const createTimestampTypeParser = (): DriverTypeParser => {
  return {
    name: "timestamp",
    parse: timestampParser,
  };
};
