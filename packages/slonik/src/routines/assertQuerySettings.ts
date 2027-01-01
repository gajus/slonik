import { querySettingNames } from "@slonik/driver";
import { InvalidInputError } from "@slonik/errors";

const supportedNames: ReadonlySet<string> = new Set(querySettingNames);

export const assertQuerySettings = (settings: unknown) => {
  if (settings === undefined) {
    return;
  }

  if (typeof settings !== "object" || settings === null) {
    throw new InvalidInputError("settings must be an object.");
  }

  for (const [name, value] of Object.entries(settings)) {
    if (!supportedNames.has(name)) {
      throw new InvalidInputError(
        `Setting "${name}" cannot be changed for a query. Supported settings: ${querySettingNames.join(", ")}.`,
      );
    }

    if (
      value !== undefined &&
      typeof value !== "string" &&
      typeof value !== "boolean" &&
      !Number.isFinite(value)
    ) {
      throw new InvalidInputError(
        `Value of setting "${name}" must be a string, a boolean or a finite number.`,
      );
    }
  }
};
