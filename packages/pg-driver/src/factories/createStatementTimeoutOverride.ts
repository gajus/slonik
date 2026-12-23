import type { Client, CustomTypesConfig, QueryArrayResult } from "pg";

export type StatementTimeout = "DISABLE_TIMEOUT" | number;

type NativeClient = Client & {
  /**
   * "E" in a failed transaction, "I" outside of a transaction, and "T" in a transaction.
   */
  getTransactionStatus: () => "E" | "I" | "T" | null;
};

type Override = {
  /**
   * Whether the setting applies to the transaction, as opposed to the session.
   */
  readonly isLocal: boolean;
  /**
   * The setting that the override replaces, e.g. "1min".
   */
  readonly previousValue: string;
  readonly value: string;
};

// The type parsers of the pool must not apply to the setting.
const types = {
  getTypeParser: () => (value: string) => value,
} as unknown as CustomTypesConfig;

/**
 * Overrides `statement_timeout` for individual statements.
 *
 * The previous setting is restored before the next statement that does not have its own timeout, rather than right after
 * the statement. Otherwise, a failure to restore it would have to replace the result of the statement.
 */
export const createStatementTimeoutOverride = (client: Client) => {
  let override: null | Override = null;

  const setStatementTimeout = async (value: string, isLocal: boolean) => {
    await client.query(`SET ${isLocal ? "LOCAL" : "SESSION"} statement_timeout = '${value}'`);
  };

  return {
    /**
     * Must be called before every statement that has its own timeout, and before every statement while an override is
     * active. The client must be ready to run a statement.
     */
    apply: async (statementTimeout?: StatementTimeout) => {
      const transactionStatus = (client as NativeClient).getTransactionStatus();

      // The setting has been restored when the transaction ended, or is going to be when the failed transaction is rolled
      // back (to a savepoint).
      if (override?.isLocal && transactionStatus !== "T") {
        override = null;
      }

      // The server rejects every statement except for those that roll back the transaction.
      if (transactionStatus === "E") {
        return;
      }

      if (statementTimeout === undefined) {
        if (override) {
          await setStatementTimeout(override.previousValue, override.isLocal);

          override = null;
        }

        return;
      }

      const value =
        statementTimeout === "DISABLE_TIMEOUT" ? "0" : String(Math.ceil(statementTimeout));

      if (override) {
        if (override.value !== value) {
          await setStatementTimeout(value, override.isLocal);

          override = { ...override, value };
        }

        return;
      }

      const isLocal = transactionStatus === "T";

      // Neither of the statements takes a snapshot, i.e. the isolation level of the transaction can still be changed.
      const [{ rows }] = (await client.query({
        rowMode: "array",
        text: `SHOW statement_timeout; SET ${isLocal ? "LOCAL" : "SESSION"} statement_timeout = '${value}'`,
        types,
      })) as unknown as QueryArrayResult[];

      override = {
        isLocal,
        previousValue: rows[0][0],
        value,
      };
    },
    isActive: () => {
      return override !== null;
    },
  };
};
