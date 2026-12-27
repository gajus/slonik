import type { ConnectionOptions } from "@slonik/types";
import { isIPv6 } from "node:net";
import { stringify } from "node:querystring";

type NamedParameters = {
  application_name?: string;
  options?: string;
  sslmode?: string;
};

const formatHost = (host: string): string => {
  if (host.startsWith("[") && host.endsWith("]")) {
    return host;
  }

  return isIPv6(host) ? `[${host}]` : host;
};

/**
 * Creates a connection URI.
 * @example
 * ```ts
 * // postgresql://foo@localhost/bar?application_name=baz
 * stringifyDsn({ applicationName: "baz", databaseName: "bar", host: "localhost", username: "foo" });
 * ```
 */
export const stringifyDsn = (connectionOptions: ConnectionOptions): string => {
  const { applicationName, databaseName, host, options, password, port, sslMode, username } =
    connectionOptions;

  const tokens = ["postgresql://"];

  if (username) {
    tokens.push(encodeURIComponent(username));

    if (password) {
      tokens.push(":", encodeURIComponent(password));
    }

    tokens.push("@");
  }

  tokens.push(formatHost(host ?? ""));

  if (port) {
    tokens.push(":", String(port));
  }

  if (databaseName) {
    tokens.push("/", encodeURIComponent(databaseName));
  }

  const namedParameters: NamedParameters = {};

  if (applicationName) {
    // eslint-disable-next-line canonical/id-match
    namedParameters.application_name = applicationName;
  }

  if (options) {
    namedParameters.options = options;
  }

  if (sslMode) {
    namedParameters.sslmode = sslMode;
  }

  if (Object.keys(namedParameters).length > 0) {
    tokens.push("?", stringify(namedParameters as {}));
  }

  return tokens.join("");
};
