import type { Client } from "pg";

type NativeClient = Client & {
  readonly readyForQuery: boolean;
};

/**
 * Waits until the client can run a statement, or the connection is closed.
 *
 * `pg` rejects a failed statement as soon as it receives the error. The server reports that it is ready for the next
 * statement, and the status of the transaction, after that.
 */
export const waitUntilReadyForQuery = async (client: Client) => {
  const nativeClient = client as NativeClient;
  const { connection } = client;

  if (nativeClient.readyForQuery || connection.stream.destroyed) {
    return;
  }

  const { promise, resolve } = Promise.withResolvers<void>();

  const onReadyForQuery = () => {
    // `pg` has already started the next statement if there is one in its queue.
    if (nativeClient.readyForQuery) {
      resolve();
    }
  };

  connection.on("readyForQuery", onReadyForQuery);
  connection.on("end", resolve);

  await promise;

  connection.off("readyForQuery", onReadyForQuery);
  connection.off("end", resolve);
};
