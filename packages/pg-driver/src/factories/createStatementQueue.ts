import { cancelStatement } from "../routines/cancelStatement.js";
import { throwIfCancelled } from "../routines/throwIfCancelled.js";
import { waitUntilReadyForQuery } from "../routines/waitUntilReadyForQuery.js";
import type { SocketTimeout } from "./createSocketTimeout.js";
import { createSettingsOverride } from "./createSettingsOverride.js";
import type { SettingsOverrideOptions } from "./createSettingsOverride.js";
import type { Client } from "pg";

/**
 * Runs statements one at a time, in the order in which they are issued.
 *
 * `pg` has a queue of its own, but it is of no use to a statement that requires other statements to run first (e.g. to
 * change its settings): a statement that is issued in the meantime (e.g. `ROLLBACK`) would overtake it. It also starts the
 * next statement as soon as the previous one ends, when a request to cancel the previous one could still affect it.
 */
export const createStatementQueue = (
  client: Client,
  {
    gracefulTerminationTimeout,
    socketTimeout,
  }: {
    gracefulTerminationTimeout: number;
    socketTimeout: null | SocketTimeout;
  },
) => {
  const settingsOverride = createSettingsOverride(client);

  // Resolves when the last statement of the queue no longer affects the statements that follow.
  let lastTurn: null | Promise<void> = null;

  const applySettings = async (options: SettingsOverrideOptions) => {
    if (
      options.settings === undefined &&
      options.statementTimeout === undefined &&
      !settingsOverride.isActive()
    ) {
      return;
    }

    const stopWaiting = socketTimeout?.wait();

    try {
      await settingsOverride.apply(options);
    } finally {
      stopWaiting?.();
    }
  };

  return {
    /**
     * Whether a statement that does not have any options can be passed to `pg` directly.
     */
    isIdle: () => {
      return lastTurn === null && !settingsOverride.isActive();
    },
    /**
     * `routine` must resolve once the statement ends.
     */
    run: async <T>(
      {
        settings,
        signal,
        statementTimeout,
      }: SettingsOverrideOptions & {
        readonly signal?: AbortSignal;
      },
      routine: () => Promise<T>,
    ): Promise<T> => {
      const previousTurn = lastTurn;
      const { promise: turn, resolve: endTurn } = Promise.withResolvers<void>();

      lastTurn = turn;

      const statementEnd = new AbortController();

      let cancellation: null | Promise<void> = null;

      const onAbort = () => {
        cancellation = cancelStatement(client, {
          reason: signal?.reason,
          statementEnd: statementEnd.signal,
          timeout: gracefulTerminationTimeout,
        });
      };

      const finish = async () => {
        signal?.removeEventListener("abort", onAbort);

        if (cancellation) {
          statementEnd.abort();

          await cancellation;
        }

        if (lastTurn === turn) {
          lastTurn = null;
        }

        endTurn();
      };

      try {
        await previousTurn;

        await waitUntilReadyForQuery(client);

        throwIfCancelled(signal);

        // From here on, the server does not run anything but this statement, and the statements that it requires.
        signal?.addEventListener("abort", onAbort);

        await applySettings({ settings, statementTimeout });

        throwIfCancelled(signal);

        return await routine();
      } finally {
        // The result does not depend on what happens to the cancel request.
        void finish();
      }
    },
  };
};
