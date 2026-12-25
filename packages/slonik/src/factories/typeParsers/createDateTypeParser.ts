import type { DriverTypeParser } from "@slonik/driver";

const dateParser = (value: string) => {
  return value;
};

/**
 * Parses `date` as a string (YYYY-MM-DD).
 */
export const createDateTypeParser = (): DriverTypeParser => {
  return {
    name: "date",
    parse: dateParser,
  };
};
