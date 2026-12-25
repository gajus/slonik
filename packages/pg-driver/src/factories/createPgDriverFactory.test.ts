import { createPgDriverFactory } from "./createPgDriverFactory.js";
import test from "ava";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createServer } from "node:net";
import type { AddressInfo } from "node:net";
import { TLSSocket } from "node:tls";

/**
 * @see https://www.postgresql.org/docs/current/protocol-message-formats.html#PROTOCOL-MESSAGE-FORMATS-SSLREQUEST
 */
const SSL_REQUEST_CODE = 80_877_103;

const readTestFile = (name: string) => {
  return readFileSync(new URL(`../../../test-ssls/${name}`, import.meta.url));
};

/**
 * Connects to a server whose certificate was not issued by an authority that the client trusts. Returns how the client
 * sent its first message (which includes the name of the user), or `null` if it closed the connection instead.
 */
const connect = async (sslMode: string): Promise<"ENCRYPTED" | "NOT_ENCRYPTED" | null> => {
  let firstMessage = null as "ENCRYPTED" | "NOT_ENCRYPTED" | null;

  const server = createServer((socket) => {
    socket.on("error", () => {});

    socket.once("data", (message) => {
      if (message.readInt32BE(4) !== SSL_REQUEST_CODE) {
        firstMessage = "NOT_ENCRYPTED";

        socket.destroy();

        return;
      }

      socket.write("S");

      const encryptedSocket = new TLSSocket(socket, {
        cert: readTestFile("slonik.crt"),
        isServer: true,
        key: readTestFile("slonik.key"),
      });

      encryptedSocket.on("error", () => {});

      encryptedSocket.once("data", () => {
        firstMessage = "ENCRYPTED";

        encryptedSocket.destroy();
      });
    });
  });

  server.listen(0, "127.0.0.1");

  await once(server, "listening");

  const { port } = server.address() as AddressInfo;

  try {
    // The driver connects to the server to resolve the type parsers.
    await createPgDriverFactory()({
      driverConfiguration: {
        connectionTimeout: 5_000,
        connectionUri: `postgres://127.0.0.1:${port}/?sslmode=${sslMode}`,
        idleInTransactionSessionTimeout: "DISABLE_TIMEOUT",
        statementTimeout: "DISABLE_TIMEOUT",
        typeParsers: [],
      },
    });
  } catch {
    // The server closes every connection.
  } finally {
    server.close();
  }

  return firstMessage;
};

test("sslmode=disable does not encrypt the connection", async (t) => {
  t.is(await connect("disable"), "NOT_ENCRYPTED");
});

test("sslmode=no-verify accepts any certificate", async (t) => {
  t.is(await connect("no-verify"), "ENCRYPTED");
});

for (const sslMode of ["require", "verify-full"]) {
  test(`sslmode=${sslMode} verifies the certificate`, async (t) => {
    t.is(await connect(sslMode), null);
  });
}
