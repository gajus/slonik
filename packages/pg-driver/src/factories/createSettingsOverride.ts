import { type DriverQuerySettings, querySettingNames } from "@slonik/driver";
import type { Client, CustomTypesConfig, QueryArrayResult } from "pg";

export type SettingsOverrideOptions = {
  readonly settings?: DriverQuerySettings;
  readonly statementTimeout?: StatementTimeout;
};

export type StatementTimeout = "DISABLE_TIMEOUT" | number;

type NativeClient = Client & {
  /**
   * "E" in a failed transaction, "I" outside of a transaction, and "T" in a transaction.
   */
  getTransactionStatus: () => "E" | "I" | "T" | null;
};

type Override = {
  /**
   * Whether the settings apply to the transaction, as opposed to the session.
   */
  readonly isLocal: boolean;
  readonly settings: ReadonlyMap<string, OverriddenSetting>;
};

type OverriddenSetting = {
  /**
   * The value that the override replaces, e.g. "1min".
   */
  readonly previousValue: string;
  readonly value: string;
};

// The type parsers of the pool must not apply to the settings.
const types = {
  getTypeParser: () => (value: string) => value,
} as unknown as CustomTypesConfig;

/**
 * The names become a part of the SQL. Therefore, they must come from `querySettingNames` and not from the input.
 */
const getRequestedSettings = ({ settings, statementTimeout }: SettingsOverrideOptions) => {
  const requestedSettings = new Map<string, string>();

  if (statementTimeout !== undefined) {
    requestedSettings.set(
      "statement_timeout",
      statementTimeout === "DISABLE_TIMEOUT" ? "0" : String(Math.ceil(statementTimeout)),
    );
  }

  for (const name of querySettingNames) {
    const value = settings?.[name];

    if (value !== undefined) {
      requestedSettings.set(name, String(value));
    }
  }

  return requestedSettings;
};

/**
 * Overrides settings (e.g. `statement_timeout`) for individual statements.
 *
 * The previous settings are restored before the next statement that does not override them, rather than right after the
 * statement. Otherwise, a failure to restore them would have to replace the result of the statement.
 */
export const createSettingsOverride = (client: Client) => {
  let override: null | Override = null;

  return {
    /**
     * Must be called before every statement that overrides settings, and before every statement while an override is
     * active. The client must be ready to run a statement.
     */
    apply: async (options: SettingsOverrideOptions) => {
      const transactionStatus = (client as NativeClient).getTransactionStatus();

      // The settings have been restored when the transaction ended, or are going to be when the failed transaction is
      // rolled back (to a savepoint).
      if (override?.isLocal && transactionStatus !== "T") {
        override = null;
      }

      // The server rejects every statement except for those that roll back the transaction.
      if (transactionStatus === "E") {
        return;
      }

      const requestedSettings = getRequestedSettings(options);
      const activeSettings = override?.settings ?? new Map<string, OverriddenSetting>();
      const isLocal = override?.isLocal ?? transactionStatus === "T";

      const newSettings = [...requestedSettings].filter(([name]) => !activeSettings.has(name));
      const changes = new Map<string, string>(newSettings);
      const nextSettings = new Map<string, OverriddenSetting>();

      for (const [name, { previousValue, value }] of activeSettings) {
        const requestedValue = requestedSettings.get(name);
        const nextValue = requestedValue ?? previousValue;

        if (requestedValue !== undefined) {
          nextSettings.set(name, { previousValue, value: requestedValue });
        }

        if (nextValue !== value) {
          changes.set(name, nextValue);
        }
      }

      if (changes.size > 0) {
        // A single round trip. Outside of a transaction, either all of the settings change or none of them do.
        //
        // None of the statements takes a snapshot, i.e. the isolation level of the transaction can still be changed.
        const result = (await client.query({
          rowMode: "array",
          text: [
            ...newSettings.map(([name]) => `SHOW ${name}`),
            ...Array.from(changes, ([name, value]) => {
              return `SET ${isLocal ? "LOCAL" : "SESSION"} ${name} = ${client.escapeLiteral(value)}`;
            }),
          ].join("; "),
          types,
        })) as unknown as QueryArrayResult | QueryArrayResult[];

        const results = Array.isArray(result) ? result : [result];

        for (const [index, [name, value]] of newSettings.entries()) {
          nextSettings.set(name, { previousValue: results[index].rows[0][0], value });
        }
      }

      override = nextSettings.size > 0 ? { isLocal, settings: nextSettings } : null;
    },
    isActive: () => {
      return override !== null;
    },
  };
};
