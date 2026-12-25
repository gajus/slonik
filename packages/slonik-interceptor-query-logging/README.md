# slonik-interceptor-query-logging

[![NPM version](http://img.shields.io/npm/v/slonik-interceptor-query-logging.svg?style=flat-square)](https://www.npmjs.org/package/slonik-interceptor-query-logging)
[![Canonical Code Style](https://img.shields.io/badge/code%20style-canonical-blue.svg?style=flat-square)](https://github.com/gajus/canonical)
[![Twitter Follow](https://img.shields.io/twitter/follow/kuizinas.svg?style=social&label=Follow)](https://twitter.com/kuizinas)

Logs [Slonik](https://github.com/gajus/slonik) queries.

## API

```ts
import { createQueryLoggingInterceptor } from "slonik-interceptor-query-logging";
```

```ts
/**
 * @property logValues Dictates whether to include parameter values used to execute the query. (default: true)
 */
type UserConfiguration = {
  logValues: boolean;
};

declare function createQueryLoggingInterceptor(userConfiguration?: UserConfiguration): Interceptor;
```

## Example usage

Note: You must export `ROARR_LOG=true` environment variable for logs to be printed. Refer to [Roarr](https://github.com/gajus/roarr) documentation for more information.

```ts
import { createPool, sql } from "slonik";
import { createQueryLoggingInterceptor } from "slonik-interceptor-query-logging";

const interceptors = [createQueryLoggingInterceptor()];

const pool = await createPool("postgres://", {
  interceptors,
});

await pool.any(sql.unsafe`
  SELECT
    id,
    code_alpha_2
  FROM country
`);
```

Produces log:

```json
{"context":{"package":"slonik","poolId":"1","connectionId":"3","queryId":"4","sql":"SELECT id, code_alpha_2 FROM country","values":[],"logLevel":20},"message":"executing query","sequence":"0","time":1798179334165,"version":"2.0.0"}
{"context":{"package":"slonik","poolId":"1","connectionId":"3","queryId":"4","executionTime":"1ms","rowCount":250,"logLevel":20},"message":"query execution result","sequence":"1","time":1798179334167,"version":"2.0.0"}
```

Use [`@roarr/cli`](https://github.com/gajus/roarr-cli) to pretty-print the logs, e.g. `node index.js | roarr` produces:

```yaml
[06:15:34.278]       debug @slonik: executing query
poolId:       1
connectionId: 3
queryId:      4
sql:          SELECT id, code_alpha_2 FROM country
values:
  (empty array)
[06:15:34.280]   2ms debug @slonik: query execution result
poolId:        1
connectionId:  3
queryId:       4
executionTime: 2ms
rowCount:      250
```

## Logging `auto_explain`

`executionTime` log property describes how long it took for the client to execute the query, i.e. it includes the overhead of waiting for a connection and the network latency, among other things. However, it is possible to get the real query execution time by using [`auto_explain` module](https://www.postgresql.org/docs/current/auto-explain.html).

There are several pre-requisites:

```sql
-- Load the extension.
LOAD 'auto_explain';
-- or (if you are using AWS RDS):
LOAD '$libdir/plugins/auto_explain';

-- Enable logging of all queries.
SET auto_explain.log_analyze=true;
SET auto_explain.log_format=json;
SET auto_explain.log_min_duration=0;
SET auto_explain.log_timing=true;

-- Enables Slonik to capture auto_explain logs.
SET client_min_messages=log;
```

This can be configured using `afterPoolConnection` interceptor, e.g.

```ts
import { createPool } from "slonik";
import { createQueryLoggingInterceptor } from "slonik-interceptor-query-logging";

const pool = await createPool("postgres://localhost", {
  interceptors: [
    createQueryLoggingInterceptor(),
    {
      name: "auto-explain",
      afterPoolConnection: async (context, connection) => {
        await connection.query(sql.unsafe`LOAD 'auto_explain'`);
        await connection.query(sql.unsafe`SET auto_explain.log_analyze=true`);
        await connection.query(sql.unsafe`SET auto_explain.log_format=json`);
        await connection.query(sql.unsafe`SET auto_explain.log_min_duration=0`);
        await connection.query(sql.unsafe`SET auto_explain.log_timing=true`);
        await connection.query(sql.unsafe`SET client_min_messages=log`);

        return null;
      },
    },
  ],
});
```

Slonik logging interceptor recognises and parses the `auto_explain` JSON message e.g.

```yaml
[06:15:34.394]   1ms info  @slonik: auto explain
poolId:       1
connectionId: 3
queryId:      a
autoExplain:
  Query Text: SELECT count(*) FROM country
  Plan:
    Node Type:           Aggregate
    Strategy:            Plain
    Partial Mode:        Simple
    Parallel Aware:      false
    Async Capable:       false
    Startup Cost:        5.12
    Total Cost:          5.13
    Plan Rows:           1
    Plan Width:          8
    Actual Startup Time: 0.018
    Actual Total Time:   0.018
    Actual Rows:         1
    Actual Loops:        1
    Plans:
      -
        Node Type:           Seq Scan
        Parent Relationship: Outer
        Parallel Aware:      false
        Async Capable:       false
        Relation Name:       country
        Alias:               country
        Startup Cost:        0
        Total Cost:          4.5
        Plan Rows:           250
        Plan Width:          0
        Actual Startup Time: 0.004
        Actual Total Time:   0.011
        Actual Rows:         250
        Actual Loops:        1
```
