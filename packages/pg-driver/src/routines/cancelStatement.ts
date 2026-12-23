/* cspell:ignore PGSQL */

import { StatementCancelledError } from "@slonik/errors";
import { isIP } from "node:net";
import type { Socket } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import type { ConnectionOptions as TlsConnectionOptions } from "node:tls";
import { Connection } from "pg";
import type { Client } from "pg";

/**
 * How long (in milliseconds) to wait for the statement to end before the request is repeated. The server ignores
 * a request that it receives while it is not running a statement, e.g. because the statement has not reached it yet.
 */
const RETRY_INTERVAL = 500;

type NativeClient = Omit<Client, "connection" | "ssl"> & {
  readonly connection: NativeConnection;
  readonly processID: number;
  readonly secretKey: number;
  readonly ssl: boolean | TlsConnectionOptions;
};

type NativeConnection = Connection & {
  cancel: (processId: number, secretKey: number) => void;
  connect: (portOrPath: number | string, host?: string) => void;
  requestSsl: () => void;
  readonly sslNegotiation: "direct" | "postgres";
};

/**
 * Asks the server to cancel the statement that the client is running. The protocol requires a separate connection for
 * this request. Resolves once that connection is closed, which the server does after it has processed the request.
 *
 * @see https://www.postgresql.org/docs/current/protocol-flow.html#PROTOCOL-FLOW-CANCELING-REQUESTS
 */
const sendCancelRequest = async (
  client: NativeClient,
  statementEnd: AbortSignal,
  timeout: number,
) => {
  const { host, port, processID, secretKey, ssl } = client;
  const { sslNegotiation, stream } = client.connection;

  // The name of the host can resolve to several servers, only one of which is running the statement.
  const { remoteAddress = host, remotePort = port } = stream as Socket;

  const tlsOptions = typeof ssl === "object" ? ssl : {};

  const connection = new Connection({
    ssl: ssl && {
      ...tlsOptions,
      // `pg` makes this property non-enumerable, i.e. the spread does not copy it.
      key: tlsOptions.key,
      // `pg` uses the name of the host that it connects to, which is an address in this case.
      servername: isIP(host) === 0 ? host : tlsOptions.servername,
    },
    sslNegotiation,
  } as ConstructorParameters<typeof Connection>[0]) as NativeConnection;

  // `pg` replaces the stream when it upgrades the connection to TLS. Closing this socket closes the connection either way.
  const socket = connection.stream;

  let isRequestSent = false;

  const sendRequest = () => {
    isRequestSent = true;

    connection.cancel(processID, secretKey);
  };

  connection.on("connect", () => {
    if (!ssl) {
      sendRequest();
    } else if (sslNegotiation !== "direct") {
      connection.requestSsl();
    }
  });

  connection.on("sslconnect", sendRequest);

  connection.on("error", () => {
    socket.destroy();
  });

  const onStatementEnd = () => {
    // Once the request is sent, only the server can tell that it can no longer affect the next statement.
    if (!isRequestSent) {
      socket.destroy();
    }
  };

  statementEnd.addEventListener("abort", onStatementEnd);

  const timer = setTimeout(() => {
    socket.destroy();
  }, timeout);

  const { promise: connectionEnd, resolve: onConnectionEnd } = Promise.withResolvers<void>();

  connection.on("end", onConnectionEnd);

  if (host.startsWith("/")) {
    connection.connect(`${host}/.s.PGSQL.${port}`);
  } else {
    connection.connect(remotePort, remoteAddress);
  }

  await connectionEnd;

  clearTimeout(timer);

  statementEnd.removeEventListener("abort", onStatementEnd);
};

/**
 * Cancels the statement that the client is running. If the server does not end the statement within `timeout`
 * milliseconds, closes the connection of the client.
 *
 * Resolves once the client can run another statement. Until then, a request that the server is still processing could
 * cancel that statement instead.
 */
export const cancelStatement = async (
  client: Client,
  {
    reason,
    statementEnd,
    timeout,
  }: {
    /**
     * The reason why the statement is cancelled.
     */
    reason: unknown;
    /**
     * Aborted when the statement ends.
     */
    statementEnd: AbortSignal;
    timeout: number;
  },
) => {
  const deadline = performance.now() + timeout;

  const getRemainingTime = () => {
    return Math.max(deadline - performance.now(), 0);
  };

  const { stream: socket } = client.connection;

  do {
    await sendCancelRequest(client as unknown as NativeClient, statementEnd, getRemainingTime());

    try {
      await delay(Math.min(RETRY_INTERVAL, getRemainingTime()), undefined, {
        signal: statementEnd,
      });
    } catch {
      // The statement ended.
      return;
    }
  } while (getRemainingTime() > 0);

  socket.destroy(
    new StatementCancelledError(
      reason as Error,
      `Statement has been cancelled. The connection was closed, because the server did not end the statement within gracefulTerminationTimeout (${timeout} ms).`,
    ),
  );
};
