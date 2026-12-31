/* eslint-disable no-console */
/* cspell:ignore isready */

import { execSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

const isAcceptingConnections = (dockerContainerName: string) => {
  try {
    execSync(`docker exec ${dockerContainerName} pg_isready --host 127.0.0.1`, {
      stdio: "ignore",
    });

    return true;
  } catch {
    return false;
  }
};

/**
 * Starts a PostgreSQL server in a Docker container, e.g. to terminate it during a test.
 */
export const startTestContainer = async (image: string) => {
  const dockerContainerName = `slonik-test-${randomUUID()}`;

  const dockerArgs = [
    "run",
    "--name",
    dockerContainerName,
    "--rm",
    "-e",
    "POSTGRES_HOST_AUTH_METHOD=trust",
    // Docker picks the port, because a port that is free when it is chosen can be taken before Docker binds it.
    "-p",
    "127.0.0.1::5432",
    image,
    "-N 1000",
  ];

  const dockerProcess = spawn("docker", dockerArgs);

  dockerProcess.on("error", (error) => {
    console.error(error);
  });

  dockerProcess.stdout.on("data", (data) => {
    console.log(data.toString());
  });

  dockerProcess.stderr.on("data", (data) => {
    console.error(data.toString());
  });

  dockerProcess.on("exit", (code) => {
    console.log(`Docker process exited with code ${code}`);
  });

  // The image initializes the database using a server that does not accept TCP connections, and then starts the
  // server that does.
  while (!isAcceptingConnections(dockerContainerName)) {
    if (dockerProcess.exitCode !== null) {
      throw new Error(`Docker process exited with code ${dockerProcess.exitCode}.`);
    }

    await delay(100);
  }

  // e.g. "127.0.0.1:55000"
  const address = execSync(`docker port ${dockerContainerName} 5432`, {
    encoding: "utf8",
  }).trim();

  const terminate = () => {
    execSync(`docker kill ${dockerContainerName}`);
  };

  return {
    dsn: `postgresql://postgres@${address}/postgres`,
    terminate,
  };
};
