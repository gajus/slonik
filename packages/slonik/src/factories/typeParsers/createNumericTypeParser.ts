import type { DriverTypeParser } from "@slonik/driver";

const numericParser = (value: string) => {
  return Number.parseFloat(value);
};

/**
 * Parses `numeric` as a number, i.e. a value that has more than 15 significant digits can lose precision.
 */
export const createNumericTypeParser = (): DriverTypeParser => {
  return {
    name: "numeric",
    parse: numericParser,
  };
};
