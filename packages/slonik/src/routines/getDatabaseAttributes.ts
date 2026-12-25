import type { ClientConfiguration } from "../types.js";
import type { Attributes } from "@opentelemetry/api";
import { parseDsn } from "@slonik/utilities";

const DEFAULT_PORT = 5_432;

const cachedAttributes = new WeakMap<ClientConfiguration, Attributes>();

const createDatabaseAttributes = (connectionUri: string): Attributes => {
  const attributes: Attributes = {
    "db.system.name": "postgresql",
  };

  try {
    const { databaseName, host, port } = parseDsn(connectionUri);

    if (databaseName) {
      attributes["db.namespace"] = databaseName;
    }

    if (host) {
      attributes["server.address"] = host;

      if (port && port !== DEFAULT_PORT) {
        attributes["server.port"] = port;
      }
    }
  } catch {
    // A custom driver can use a connection URI that Slonik does not understand.
  }

  return attributes;
};

/**
 * Returns the attributes that describe the database that the pool is connected to. They are derived from the connection
 * URI, i.e. they do not include what is configured using environment variables.
 * @see https://opentelemetry.io/docs/specs/semconv/db/postgresql/
 */
export const getDatabaseAttributes = (clientConfiguration: ClientConfiguration): Attributes => {
  let attributes = cachedAttributes.get(clientConfiguration);

  if (!attributes) {
    attributes = createDatabaseAttributes(clientConfiguration.connectionUri);

    cachedAttributes.set(clientConfiguration, attributes);
  }

  return attributes;
};
