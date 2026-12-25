import { createBigintTypeParser } from "./typeParsers/createBigintTypeParser.js";
import { createDateTypeParser } from "./typeParsers/createDateTypeParser.js";
import { createIntervalTypeParser } from "./typeParsers/createIntervalTypeParser.js";
import { createNumericTypeParser } from "./typeParsers/createNumericTypeParser.js";
import { createTimestampTypeParser } from "./typeParsers/createTimestampTypeParser.js";
import { createTimestampWithTimeZoneTypeParser } from "./typeParsers/createTimestampWithTimeZoneTypeParser.js";
import type { DriverTypeParser } from "@slonik/driver";

/**
 * Creates the default type parsers. Use it to add a type parser to them, because the `typeParsers` configuration replaces
 * them.
 * @example
 * ```ts
 * const pool = await createPool("postgres://", {
 *   typeParsers: [...createTypeParserPreset(), { name: "money", parse: (value) => value }],
 * });
 * ```
 */
export const createTypeParserPreset = (): readonly DriverTypeParser[] => {
  return [
    createBigintTypeParser(),
    createDateTypeParser(),
    createIntervalTypeParser(),
    createNumericTypeParser(),
    createTimestampTypeParser(),
    createTimestampWithTimeZoneTypeParser(),
  ];
};
