import type { StatementTimeout } from "./createStatementTimeoutOverride.js";
import { SocketTimeoutError } from "@slonik/errors";
import type { Socket } from "node:net";
import type { Client } from "pg";

// The longest delay that `socket.setTimeout` supports.
const MAXIMUM_TIMEOUT = 2_147_483_647;

export type SocketTimeout = {
  /**
   * Starts waiting for the server. Returns a function that stops waiting; calling it more than once has no effect.
   *
   * A statement that has its own timeout can run for that long without returning any rows. The server then has to send
   * data within `statementTimeout + socketTimeout`.
   */
  wait: (statementTimeout?: StatementTimeout) => () => void;
};

/**
 * Closes the connection if the server does not send any data within `socketTimeout` milliseconds while the client
 * waits for it, e.g. because a proxy stopped forwarding traffic without closing the connection. The client waits for
 * the server while a query is in progress, and while a stream fetches rows. It does not wait while the connection is
 * idle (in the pool, or held between queries), or while a stream waits for its consumer.
 */
export const createSocketTimeout = (client: Client, socketTimeout: number): SocketTimeout => {
  // The timeout of everything that waits for the server. The longest of them applies.
  const timeouts = new Set<{ readonly duration: number }>();

  // The socket is replaced when the connection is upgraded to TLS, so it is looked up once the client is connected.
  let socket: null | Socket = null;

  const getLongestDuration = () => {
    return Math.max(0, ...Array.from(timeouts, ({ duration }) => duration));
  };

  const updateSocket = () => {
    const duration = getLongestDuration();

    // The timer restarts whenever the socket receives (or sends) data. 0 disables it.
    socket?.setTimeout(Number.isFinite(duration) ? Math.min(duration, MAXIMUM_TIMEOUT) : 0);
  };

  const onTimeout = () => {
    const duration = getLongestDuration();

    socket?.destroy(
      new SocketTimeoutError(
        `The server did not send any data within ${
          duration === socketTimeout ? "socketTimeout" : "statementTimeout + socketTimeout"
        } (${duration} ms) while a query was in progress.`,
      ),
    );
  };

  return {
    wait: (statementTimeout = 0) => {
      if (!socket) {
        socket = client.connection.stream as Socket;
        socket.on("timeout", onTimeout);
      }

      const timeout = {
        duration:
          statementTimeout === "DISABLE_TIMEOUT"
            ? Number.POSITIVE_INFINITY
            : statementTimeout + socketTimeout,
      };

      timeouts.add(timeout);

      updateSocket();

      return () => {
        if (timeouts.delete(timeout)) {
          updateSocket();
        }
      };
    },
  };
};
