# slonik

## 49.19.2

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.19.2
  - @slonik/errors@49.19.2
  - @slonik/pg-driver@49.19.2
  - @slonik/sql-tag@49.19.2
  - @slonik/utilities@49.19.2

## 49.19.1

### Patch Changes

- Updated dependencies [[`986d9fe`](https://github.com/gajus/slonik/commit/986d9fe93b53531c6adeb490800681a4d137b422)]:
  - @slonik/sql-tag@49.19.1
  - @slonik/driver@49.19.1
  - @slonik/errors@49.19.1
  - @slonik/pg-driver@49.19.1
  - @slonik/utilities@49.19.1

## 49.19.0

### Minor Changes

- [#857](https://github.com/gajus/slonik/pull/857) [`febd65f`](https://github.com/gajus/slonik/commit/febd65fcc2234c4ba4be891f303ed8cf3b7b1d91) Thanks [@gajus](https://github.com/gajus)! - add `settings` option to every query method, which changes memory and planner settings of the database for that query, e.g. `pool.any(query, { settings: { work_mem: "256MB" } })`. Supported settings are `hash_mem_multiplier`, `jit`, `maintenance_work_mem`, `max_parallel_workers_per_gather`, `random_page_cost` and `work_mem`.

### Patch Changes

- Updated dependencies [[`febd65f`](https://github.com/gajus/slonik/commit/febd65fcc2234c4ba4be891f303ed8cf3b7b1d91)]:
  - @slonik/driver@49.19.0
  - @slonik/pg-driver@49.19.0
  - @slonik/errors@49.19.0
  - @slonik/sql-tag@49.19.0
  - @slonik/utilities@49.19.0

## 49.18.3

### Patch Changes

- [#854](https://github.com/gajus/slonik/pull/854) [`3ed04f3`](https://github.com/gajus/slonik/commit/3ed04f37ecb7efce40461b7f1c1293de49a2a425) Thanks [@BackendCat](https://github.com/BackendCat)! - fix: a stream handler that throws synchronously no longer leaves the cursor open. The next query on the same connection waited for the cursor to close, e.g. in `pool.connect` or in a transaction.

- Updated dependencies []:
  - @slonik/driver@49.18.3
  - @slonik/errors@49.18.3
  - @slonik/pg-driver@49.18.3
  - @slonik/sql-tag@49.18.3
  - @slonik/utilities@49.18.3

## 49.18.2

### Patch Changes

- Updated dependencies [[`0e8fa86`](https://github.com/gajus/slonik/commit/0e8fa86120677b111b2ca6c13d3dea6b2c2b72af)]:
  - @slonik/pg-driver@49.18.2
  - @slonik/driver@49.18.2
  - @slonik/errors@49.18.2
  - @slonik/sql-tag@49.18.2
  - @slonik/utilities@49.18.2

## 49.18.1

### Patch Changes

- [#849](https://github.com/gajus/slonik/pull/849) [`71f6289`](https://github.com/gajus/slonik/commit/71f62898cebf6338d3704031ede3f8417ac8b424) Thanks [@BackendCat](https://github.com/BackendCat)! - fix: `queryRetryLimit` no longer applies to streams. Retrying a stream could send the same rows to the handler twice. Retrying a transaction can still call the stream handler again.

- Updated dependencies [[`cbce1f4`](https://github.com/gajus/slonik/commit/cbce1f4bceb7877d6763abd5b6f9e1af24cc4380), [`9849156`](https://github.com/gajus/slonik/commit/98491565c0e88988e5dfdadd4570a4fd6668eca6), [`f6dc4fb`](https://github.com/gajus/slonik/commit/f6dc4fb31e005f9ab31930b9f66f990c27661ccb)]:
  - @slonik/pg-driver@49.18.1
  - @slonik/utilities@49.18.1
  - @slonik/sql-tag@49.18.1
  - @slonik/driver@49.18.1
  - @slonik/errors@49.18.1

## 49.18.0

### Minor Changes

- [`7dcdbcf`](https://github.com/gajus/slonik/commit/7dcdbcfe27824a3521d8bbed9e7bef07113013c6) Thanks [@gajus](https://github.com/gajus)! - support declaring a pool using `await using`, e.g. `await using pool = await createPool("postgres://")`. The pool is ended when the scope that declares it exits, including when it exits because of an error.

- [`8906a4d`](https://github.com/gajus/slonik/commit/8906a4d98fa31d7950e2e3b5c41cecff68ca08f2) Thanks [@gajus](https://github.com/gajus)! - export the `DateSqlToken`, `IntervalSqlToken` and `TimestampSqlToken` types. Without them, TypeScript could not generate the declaration of a function that returns the result of `sql.date`, `sql.interval` or `sql.timestamp`, e.g. `export const daysAgo = (days: number) => sql.interval({ days })` failed with "The inferred type of 'daysAgo' cannot be named without a reference to …" (TS2742) if the packages were installed using pnpm.

- [`bd55710`](https://github.com/gajus/slonik/commit/bd5571059544f7851cc1be2b13b3c11b6138ca0e) Thanks [@gajus](https://github.com/gajus)! - accept `sslmode=verify-full` in the connection URI, e.g. `postgres://user@db.example.com/app?sslmode=verify-full`. It is equivalent to `sslmode=require`, which already verifies the certificate of the server, including its host name. Previously, a connection URI with this mode was rejected with a `ZodError`.

- [`4023f99`](https://github.com/gajus/slonik/commit/4023f9988e709b4888d8e5e5c7ffe32f9d76d4e4) Thanks [@gajus](https://github.com/gajus)! - describe queries using the [standard OpenTelemetry attributes](https://opentelemetry.io/docs/specs/semconv/db/postgresql/) if `tracing` is enabled, i.e. observability tools recognise the `slonik.executeQuery` spans as database queries: `db.system.name`, `db.namespace`, `db.query.text`, `server.address` and `server.port`, and `db.response.status_code` and `error.type` if the query failed. The kind of these spans is now `CLIENT` instead of `INTERNAL`. The `sql` attribute is unchanged.

### Patch Changes

- [`8c649de`](https://github.com/gajus/slonik/commit/8c649de150afbc8b1b8932be267a11be60c005c8) Thanks [@gajus](https://github.com/gajus)! - describe the API in the editor: the query methods (what they return, and which errors they throw), the interceptor methods, the `sql` helpers and the errors now have a description, which editors show when you hover over them and in the autocomplete list.

- [#843](https://github.com/gajus/slonik/pull/843) [`4cee2d8`](https://github.com/gajus/slonik/commit/4cee2d8a70958c943aabb47e66b8b14673964721) Thanks [@inj-src](https://github.com/inj-src)! - perf: reduce the overhead of `transformRowAsync` (e.g. of a result parser) for results with many rows

  If a transformation rejects, Slonik skips the remaining rows, waits for those in progress, and rejects with the first reason, even if it is `undefined`.

- Updated dependencies [[`8c649de`](https://github.com/gajus/slonik/commit/8c649de150afbc8b1b8932be267a11be60c005c8), [`4acb150`](https://github.com/gajus/slonik/commit/4acb150ebef20ee402f3417a1377a8044e374db4), [`bd55710`](https://github.com/gajus/slonik/commit/bd5571059544f7851cc1be2b13b3c11b6138ca0e)]:
  - @slonik/errors@49.18.0
  - @slonik/sql-tag@49.18.0
  - @slonik/utilities@49.18.0
  - @slonik/pg-driver@49.18.0
  - @slonik/driver@49.18.0

## 49.17.2

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.17.2
  - @slonik/errors@49.17.2
  - @slonik/pg-driver@49.17.2
  - @slonik/sql-tag@49.17.2
  - @slonik/utilities@49.17.2

## 49.17.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.17.1
  - @slonik/errors@49.17.1
  - @slonik/pg-driver@49.17.1
  - @slonik/sql-tag@49.17.1
  - @slonik/utilities@49.17.1

## 49.17.0

### Minor Changes

- [#838](https://github.com/gajus/slonik/pull/838) [`77ea114`](https://github.com/gajus/slonik/commit/77ea114b7b8c08f62cc9b88371c152632bd2b374) Thanks [@gajus](https://github.com/gajus)! - fix: errors identify the query that failed and the code that ran it. Every `SlonikError` now has the `name` of its class, the `sql` of the query (without the bound values) and the PostgreSQL error `code`, and its `stack` includes the code that ran the query, which Slonik's own functions used to push out of the stack trace. The same applies to the stack traces captured by `captureStackTrace`. PostgreSQL errors that do not have a dedicated class (e.g. a column that does not exist, or `RAISE EXCEPTION`) are now thrown as `DatabaseError` instead of the error of `pg`, i.e. they are also emitted by the `error` event of the pool; properties that are specific to `pg` are available under `cause`. A query that is in progress when the connection is reset now always fails with `BackendTerminatedUnexpectedlyError`; queries without values used to fail with `read ECONNRESET`. Transactions that fail with `TupleMovedToAnotherPartitionError` are now retried, as documented.

- [#838](https://github.com/gajus/slonik/pull/838) [`5904c7a`](https://github.com/gajus/slonik/commit/5904c7a9a2cd26ed53675d63c0e04dc51c4b7442) Thanks [@gajus](https://github.com/gajus)! - add `signal` and `statementTimeout` options to every query method, e.g. `pool.any(query, { signal: request.signal, statementTimeout: 600_000 })`. `statementTimeout` overrides the timeout of the pool for that query, and `socketTimeout` allows for it. `signal` cancels the query when it is aborted: a query that waits for a connection is not sent to the database, and the server is asked to cancel a query that is running. The query fails with `StatementCancelledError`, whose `code` is now `57014` even if it was not raised by the database, and its connection remains usable.

- [#838](https://github.com/gajus/slonik/pull/838) [`91cebb4`](https://github.com/gajus/slonik/commit/91cebb415e4705df5b0edd9b4af370eb56668785) Thanks [@gajus](https://github.com/gajus)! - add `isolationLevel` and `readOnly` options to the `transaction` method of pools and connections, e.g. `pool.transaction(handler, { isolationLevel: "SERIALIZABLE", readOnly: true })`. The modes are a part of the statement that starts the transaction, i.e. they also apply to every attempt when the transaction is retried. Nested transactions do not accept them, because they use the modes of their parent transaction: a function that uses the options must accept `DatabasePool` or `DatabasePoolConnection` instead of `CommonQueryMethods`.

### Patch Changes

- [`aebdbf2`](https://github.com/gajus/slonik/commit/aebdbf2dde75b0052e05473518a957e3232d3600) Thanks [@gajus](https://github.com/gajus)! - fix: a transaction is rejected if PostgreSQL rolled it back instead of committing it. If a query fails, then PostgreSQL aborts the entire transaction and answers `COMMIT` with `ROLLBACK`, which is not an error. If the handler of the transaction caught the error of the query and returned, then the transaction was resolved and emitted the `commit` event, even though none of its changes were saved. It is now rejected with `UnexpectedStateError`, whose `cause` is the error of the query, and it is retried if that error can be retried. To recover from a failed query, run it in a nested transaction and catch the error of the nested transaction.

- [#838](https://github.com/gajus/slonik/pull/838) [`c2ce4c8`](https://github.com/gajus/slonik/commit/c2ce4c8a175d41ec6ca0a5e010aba13e0ccaf1c8) Thanks [@gajus](https://github.com/gajus)! - fix: a query that uses the connection of a transaction either runs inside of the transaction or does not run at all. Queries of a connection wait for each other, but the statements that start and end a transaction did not wait for them, e.g. if one of the queries in `Promise.all` failed, then the queries that followed it could run after `ROLLBACK`, i.e. they were saved even though the transaction was rolled back. The same applied to nested transactions and to transactions that are retried. The queries that have not started when a transaction ends are now rejected with `UnexpectedStateError`. If the handler of a transaction returns before its queries end (e.g. because of a missing `await`), then the transaction now waits for them, and it is rolled back if any of them fails; it used to fail with "Expected `activeQueryPromise` to be set.", or to save only some of the queries.

- Updated dependencies [[`77ea114`](https://github.com/gajus/slonik/commit/77ea114b7b8c08f62cc9b88371c152632bd2b374), [`5904c7a`](https://github.com/gajus/slonik/commit/5904c7a9a2cd26ed53675d63c0e04dc51c4b7442), [`c2ce4c8`](https://github.com/gajus/slonik/commit/c2ce4c8a175d41ec6ca0a5e010aba13e0ccaf1c8)]:
  - @slonik/errors@49.17.0
  - @slonik/pg-driver@49.17.0
  - @slonik/driver@49.17.0
  - @slonik/sql-tag@49.17.0
  - @slonik/utilities@49.17.0

## 49.16.1

### Patch Changes

- [#834](https://github.com/gajus/slonik/pull/834) [`eef8398`](https://github.com/gajus/slonik/commit/eef8398712a685d5109ac1c80f075a80e0639fa6) Thanks [@inj-src](https://github.com/inj-src)! - fix: the pool no longer exceeds `maxPoolSize` when `acquire` evicts idle connections that are older than `maximumConnectionAge` and `minPoolSize` makes the pool replace them.

- Updated dependencies []:
  - @slonik/driver@49.16.1
  - @slonik/errors@49.16.1
  - @slonik/pg-driver@49.16.1
  - @slonik/sql-tag@49.16.1
  - @slonik/utilities@49.16.1

## 49.16.0

### Minor Changes

- [`6f41667`](https://github.com/gajus/slonik/commit/6f416673a8d6351a8d95e5752d36b5861defd062) Thanks [@gajus](https://github.com/gajus)! - fix: `sql.and` and `sql.or` no longer accept numbers and strings as members. A condition such as `age && sql.fragment…` evaluates to `0` when `age` is `0`, and `0` was bound as a value (`WHERE $1`), so the query silently returned no rows. The types now reject such members, and they throw `InvalidInputError` at runtime. Compare the value explicitly instead, e.g. `age !== undefined && sql.fragment…`. Code that passes members typed as `ValueExpression` no longer compiles; type them as `SqlToken` instead.

- [`579beb0`](https://github.com/gajus/slonik/commit/579beb0b85b81c9c5e9a749f80c721c77bada41e) Thanks [@gajus](https://github.com/gajus)! - fix: `StatementTimeoutError` extends `StatementCancelledError` again, as documented. It stopped extending it in v35, so code that handles `StatementCancelledError` did not handle statement timeouts. If you handle the two errors differently, check for `StatementTimeoutError` first.

### Patch Changes

- [`d2822d1`](https://github.com/gajus/slonik/commit/d2822d125c60cc4c51b6f2b97fc07a1f16073297) Thanks [@gajus](https://github.com/gajus)! - fix: queries created using `sql.prepared` no longer fail with `prepared statement "…" does not exist` (or `Prepared statements must be unique`) when they use a connection that was returned to the pool. Releasing a connection runs `DISCARD ALL`, which deallocates its prepared statements, but the driver assumed that they still exist. Now the driver prepares them again. This also applies to `DEALLOCATE ALL`.

- Updated dependencies [[`d2822d1`](https://github.com/gajus/slonik/commit/d2822d125c60cc4c51b6f2b97fc07a1f16073297), [`6f41667`](https://github.com/gajus/slonik/commit/6f416673a8d6351a8d95e5752d36b5861defd062), [`579beb0`](https://github.com/gajus/slonik/commit/579beb0b85b81c9c5e9a749f80c721c77bada41e)]:
  - @slonik/pg-driver@49.16.0
  - @slonik/sql-tag@49.16.0
  - @slonik/errors@49.16.0
  - @slonik/driver@49.16.0
  - @slonik/utilities@49.16.0

## 49.15.0

### Minor Changes

- [`e905699`](https://github.com/gajus/slonik/commit/e905699d5a5546bf6b622141f92be85c967b5ec2) Thanks [@gajus](https://github.com/gajus)! - add `socketTimeout` configuration, which closes a connection if the server does not send any data for that long while a query is in progress, e.g. because a proxy stopped forwarding traffic without closing the connection. The query fails with `SocketTimeoutError` and the pool replaces the connection. The timeout restarts whenever data arrives, so queries and streams that keep returning rows are not closed, and it does not apply while a connection is idle (in the pool, or held between queries) or while a stream waits for its consumer. It is disabled by default.

### Patch Changes

- Updated dependencies [[`e905699`](https://github.com/gajus/slonik/commit/e905699d5a5546bf6b622141f92be85c967b5ec2), [`e905699`](https://github.com/gajus/slonik/commit/e905699d5a5546bf6b622141f92be85c967b5ec2)]:
  - @slonik/driver@49.15.0
  - @slonik/errors@49.15.0
  - @slonik/pg-driver@49.15.0
  - @slonik/sql-tag@49.15.0
  - @slonik/utilities@49.15.0

## 49.14.0

### Minor Changes

- [`8eb25b2`](https://github.com/gajus/slonik/commit/8eb25b2919d02ba7619eede1d5592fe29cf81674) Thanks [@gajus](https://github.com/gajus)! - fix: the type of `QueryResult.command` (and of `DriverCommand`) now includes every command that Postgres reports, e.g. `MERGE`, `SET` and `CREATE` (for `CREATE TABLE`), not only `COPY`, `DELETE`, `INSERT`, `SELECT` and `UPDATE`. The command is `null` if the query has no statement (e.g. it consists only of a comment), which was already the case at runtime. Code that handles the commands exhaustively, or that uses the command without checking for `null`, may need to be updated.

- [#832](https://github.com/gajus/slonik/pull/832) [`6090a3c`](https://github.com/gajus/slonik/commit/6090a3c6e001062a5f8dd81292e17c6db88734fd) Thanks [@sgtoj](https://github.com/sgtoj)! - add `queueTimeout` configuration, which limits how long a query waits for a connection when the pool is full. Once the timeout elapses, the query fails with `QueueTimeoutError`, which extends `ConnectionError`. The query is not retried: `connectionRetryLimit` applies to establishing a connection. The timeout is disabled by default, i.e. a query waits until a connection becomes available.

- [`625c3e7`](https://github.com/gajus/slonik/commit/625c3e74de2a67bb2343171b002eb4d0fe3cdced) Thanks [@gajus](https://github.com/gajus)! - fix: the types no longer accept arrays and buffers as values interpolated in a query, or as members of `sql.join`, `sql.list`, `sql.and` and `sql.or`. They passed type-checking, but always threw at runtime (e.g. "Unexpected value expression."). Bind arrays using `sql.array` and buffers using `sql.binary`. Code that interpolates a value typed as `PrimitiveValueExpression` (which includes arrays and buffers) no longer compiles; type the value as `ValueExpression` instead.

### Patch Changes

- [`777d254`](https://github.com/gajus/slonik/commit/777d254577d499da6438f3bd2d3d3601eb949ae7) Thanks [@gajus](https://github.com/gajus)! - fix: the connections that the pool keeps open for `minPoolSize` are no longer closed and replaced after `idleTimeout`. Besides the pool, the driver closed every connection `idleTimeout` after it was released, regardless of `minPoolSize`, so the pool kept opening new connections to replace them. Now only the pool closes idle connections, and it keeps `minPoolSize` connections open.

- [#832](https://github.com/gajus/slonik/pull/832) [`6090a3c`](https://github.com/gajus/slonik/commit/6090a3c6e001062a5f8dd81292e17c6db88734fd) Thanks [@sgtoj](https://github.com/sgtoj)! - fix: the pool no longer exceeds `maxPoolSize` when it replaces a destroyed connection to keep `minPoolSize` connections while another connection is being established.

- [#832](https://github.com/gajus/slonik/pull/832) [`6090a3c`](https://github.com/gajus/slonik/commit/6090a3c6e001062a5f8dd81292e17c6db88734fd) Thanks [@sgtoj](https://github.com/sgtoj)! - fix: queries that wait for a connection no longer wait forever when the connections that the pool is establishing fail (e.g. because the database refuses connections) and the pool has no other connections. They fail with the connection error, which is retried according to `connectionRetryLimit`.

- [`4edcfd6`](https://github.com/gajus/slonik/commit/4edcfd6f317afacd9eccef2b240a4cce372d6470) Thanks [@gajus](https://github.com/gajus)! - fix: `rowCount` is the number of returned rows for statements that do not report a row count (e.g. `SHOW` and `EXPLAIN`), instead of 0. This also stops `slonik-interceptor-query-cache` from treating the results of such statements as empty (`discardEmpty`).

- Updated dependencies [[`8eb25b2`](https://github.com/gajus/slonik/commit/8eb25b2919d02ba7619eede1d5592fe29cf81674), [`777d254`](https://github.com/gajus/slonik/commit/777d254577d499da6438f3bd2d3d3601eb949ae7), [`6090a3c`](https://github.com/gajus/slonik/commit/6090a3c6e001062a5f8dd81292e17c6db88734fd), [`625c3e7`](https://github.com/gajus/slonik/commit/625c3e74de2a67bb2343171b002eb4d0fe3cdced)]:
  - @slonik/driver@49.14.0
  - @slonik/errors@49.14.0
  - @slonik/sql-tag@49.14.0
  - @slonik/pg-driver@49.14.0
  - @slonik/utilities@49.14.0

## 49.13.0

### Minor Changes

- [#826](https://github.com/gajus/slonik/pull/826) [`4f74b91`](https://github.com/gajus/slonik/commit/4f74b91351b583a8beadff374bf4dbc03f4d8ad4) Thanks [@gajus](https://github.com/gajus)! - fix: `UnexpectedForeignConnectionError` is raised only while the transaction is open. Previously, async work that was started inside of a transaction (e.g. a deferred side effect, or a `commit` / `rollback` event listener) raised the error for any query that it ran on another connection, even after the transaction had ended. Add `runOutsideTransaction(routine)` to run queries on other connections while a transaction is open, e.g. `await runOutsideTransaction(() => pool.query(auditLogQuery))`.

- [#826](https://github.com/gajus/slonik/pull/826) [`4f74b91`](https://github.com/gajus/slonik/commit/4f74b91351b583a8beadff374bf4dbc03f4d8ad4) Thanks [@gajus](https://github.com/gajus)! - add `foreignConnections` configuration (`"reject"` (default) or `"allow"`), which replaces `dangerouslyAllowForeignConnections`. `dangerouslyAllowForeignConnections: true` keeps working as a deprecated alias of `foreignConnections: "allow"`; `foreignConnections` takes precedence when both are provided.

- [#829](https://github.com/gajus/slonik/pull/829) [`bed6b20`](https://github.com/gajus/slonik/commit/bed6b20f1327390940a5295b2f924f2f18be3fff) Thanks [@gajus](https://github.com/gajus)! - fix: `oneFirst` throws `DataIntegrityError` (instead of `UnexpectedStateError`) when the query returns multiple columns, like `maybeOneFirst`, `anyFirst` and `manyFirst`.

- [#829](https://github.com/gajus/slonik/pull/829) [`bed6b20`](https://github.com/gajus/slonik/commit/bed6b20f1327390940a5295b2f924f2f18be3fff) Thanks [@gajus](https://github.com/gajus)! - remove the `values` parameter from the types of the query methods (e.g. `pool.query(query, values)`). The parameter was accepted, but ignored; values are bound using the `sql` tag.

- [#829](https://github.com/gajus/slonik/pull/829) [`bed6b20`](https://github.com/gajus/slonik/commit/bed6b20f1327390940a5295b2f924f2f18be3fff) Thanks [@gajus](https://github.com/gajus)! - fix: a query that fails with `NotFoundError`, `DataIntegrityError` or `SchemaValidationError` (e.g. `pool.one()` that finds no rows) no longer destroys its connection; the connection is returned to the pool. This applies to queries and transactions on the pool. Connections used by `pool.connect()` are still destroyed when the routine fails.

- [#829](https://github.com/gajus/slonik/pull/829) [`bed6b20`](https://github.com/gajus/slonik/commit/bed6b20f1327390940a5295b2f924f2f18be3fff) Thanks [@gajus](https://github.com/gajus)! - fix: `stream()` rejects with the error of a `transformRow` or `transformRowAsync` interceptor (e.g. a `SchemaValidationError` of a result parser). Previously, the error was an unhandled rejection, `stream()` never settled, and the connection was never released. `stream()` also waits for the promise returned by the stream handler (e.g. an `async` function that uses `for await`). When the consumer of a stream fails, the driver closes the cursor, so that the connection can be used again (e.g. to roll back the transaction).

- [#829](https://github.com/gajus/slonik/pull/829) [`bed6b20`](https://github.com/gajus/slonik/commit/bed6b20f1327390940a5295b2f924f2f18be3fff) Thanks [@gajus](https://github.com/gajus)! - add the `retryLimit` option to `transaction()`, e.g. `pool.transaction(handler, { retryLimit: 3 })`. Passing the retry limit as the second argument (`pool.transaction(handler, 3)`) is deprecated. Also fixes `pool.transaction()` dropping the retry limit when a `beforePoolConnection` interceptor returns another pool: the options are now passed to that pool.

### Patch Changes

- Updated dependencies [[`bed6b20`](https://github.com/gajus/slonik/commit/bed6b20f1327390940a5295b2f924f2f18be3fff), [`bed6b20`](https://github.com/gajus/slonik/commit/bed6b20f1327390940a5295b2f924f2f18be3fff)]:
  - @slonik/pg-driver@49.13.0
  - @slonik/driver@49.13.0
  - @slonik/errors@49.13.0
  - @slonik/sql-tag@49.13.0
  - @slonik/utilities@49.13.0

## 49.12.0

### Minor Changes

- [#824](https://github.com/gajus/slonik/pull/824) [`3fb9109`](https://github.com/gajus/slonik/commit/3fb9109ae59f8d3d9cebc8ae833145d47392b437) Thanks [@gajus](https://github.com/gajus)! - add `typeParsers` option to `createSqlTag`: queries created by the tag override the pool's type parsers for the types they name, e.g. `createSqlTag({ typeParsers: [{ name: "numeric", parse: (value) => value }] })`. `slonik-interceptor-query-cache` does not cache queries that override type parsers.

### Patch Changes

- Updated dependencies [[`3fb9109`](https://github.com/gajus/slonik/commit/3fb9109ae59f8d3d9cebc8ae833145d47392b437)]:
  - @slonik/driver@49.12.0
  - @slonik/pg-driver@49.12.0
  - @slonik/sql-tag@49.12.0
  - @slonik/errors@49.12.0
  - @slonik/utilities@49.12.0

## 49.11.0

### Minor Changes

- [`48fcccd`](https://github.com/gajus/slonik/commit/48fcccd931e7974909118e467759aa0f27983fad) Thanks [@gajus](https://github.com/gajus)! - fix: `sql.and` and `sql.or` wrap each member and the combined expression in parentheses so that nested and embedded conditions keep their meaning, e.g. `sql.and([sql.or([a, b]), c])` now produces `(((a) OR (b)) AND (c))` instead of `a OR b AND c`. This changes the SQL generated by every `sql.and` / `sql.or` call.

### Patch Changes

- Updated dependencies [[`48fcccd`](https://github.com/gajus/slonik/commit/48fcccd931e7974909118e467759aa0f27983fad)]:
  - @slonik/sql-tag@49.11.0
  - @slonik/driver@49.11.0
  - @slonik/errors@49.11.0
  - @slonik/pg-driver@49.11.0
  - @slonik/utilities@49.11.0

## 49.10.10

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.10.10
  - @slonik/errors@49.10.10
  - @slonik/pg-driver@49.10.10
  - @slonik/sql-tag@49.10.10
  - @slonik/utilities@49.10.10

## 49.10.9

### Patch Changes

- [`de20433`](https://github.com/gajus/slonik/commit/de20433bc2b21a8f3a0320408ac1e80f7be29a12) Thanks [@gajus](https://github.com/gajus)! - Update `roarr` to `^7.21.7`

- Updated dependencies [[`de20433`](https://github.com/gajus/slonik/commit/de20433bc2b21a8f3a0320408ac1e80f7be29a12)]:
  - @slonik/sql-tag@49.10.9
  - @slonik/driver@49.10.9
  - @slonik/errors@49.10.9
  - @slonik/pg-driver@49.10.9
  - @slonik/utilities@49.10.9

## 49.10.8

### Patch Changes

- [`45f2ebe`](https://github.com/gajus/slonik/commit/45f2ebefb020068c59d7b3b00603474549bd6891) Thanks [@gajus](https://github.com/gajus)! - Avoid `Promise.race` allocation on every connection checkout

  Every pool-level query wrapped its handler in `Promise.race`, so that a connection-level `error` event surfaces immediately instead of leaving the checkout waiting. That guard is needed — without it, an error arriving while no query is in flight is not surfaced at all, which is exactly the `idleInTransactionSessionTimeout` case — but `Promise.race` is an expensive way to express it: it allocates the array, a capability, and a resolve-element closure per entry, on every checkout.

  A deferred's `resolve` and `reject` are already idempotent, so forwarding both the routine and the connection error into the same deferred gives identical semantics with materially less machinery. The first settlement wins and later calls are no-ops, so a connection error arriving after the routine has settled is still discarded, and a routine that rejects after a connection error still cannot produce an unhandled rejection.

  Measured over 500,000 checkouts: 1,829 B and 237 ns per checkout, down to 1,095 B and 153 ns — roughly 40% fewer bytes and 36% less time. End to end against PostgreSQL 17 at a pool size of 10, CPU per query fell from ~41.5 µs to ~38.7 µs (about 7%), and the `raceError` frame fell from 1.40% to 0.48% of active CPU.

- Updated dependencies [[`8a9878a`](https://github.com/gajus/slonik/commit/8a9878a95ee47ec1e17afed826ea88d6182fcd08)]:
  - @slonik/sql-tag@49.10.8
  - @slonik/driver@49.10.8
  - @slonik/errors@49.10.8
  - @slonik/pg-driver@49.10.8
  - @slonik/utilities@49.10.8

## 49.10.7

### Patch Changes

- [`df0ff9c`](https://github.com/gajus/slonik/commit/df0ff9c78cd380d40ef14a81a9819edd0f46ea1c) Thanks [@gajus](https://github.com/gajus)! - Reduce allocations in `anyFirst()` and `manyFirst()` on large result sets

  Both methods previously projected the first column of every row with `Array.prototype.map`, which allocates a callback closure on each call. They now pre-size the output array and fill it by index, avoiding the closure and the result array's dynamic growth. In an isolated micro-benchmark this was roughly 15% faster on a 1,000-row result, with correspondingly fewer garbage-collection scavenges. Behavior is unchanged.

- Updated dependencies []:
  - @slonik/driver@49.10.7
  - @slonik/errors@49.10.7
  - @slonik/pg-driver@49.10.7
  - @slonik/sql-tag@49.10.7
  - @slonik/utilities@49.10.7

## 49.10.6

### Patch Changes

- [`ff7a4ea`](https://github.com/gajus/slonik/commit/ff7a4ead7157eb5e1e9415f404abdd11868faa27) Thanks [@gajus](https://github.com/gajus)! - Reduce heap allocations on hot query construction and result paths

  Several internal paths allocated short-lived intermediate arrays/objects that are now avoided, with no change in behavior:

  - `sql.join`/`sql.list` no longer re-validate and copy the assembled values array — the members are already narrowed to SQL tokens or primitive value expressions while the fragment is built.
  - `sql.unnest` no longer builds a separate values array and spreads the per-column bindings into it; the bindings array is returned directly.
  - `pool.record()` builds the result object in a single pass instead of `Object.fromEntries(rows.map(...))`, avoiding a `[key, value]` tuple allocation per row. The prototype-pollution safety for a `__proto__` key is preserved via `Object.defineProperty`, and the result is still a normal `Object.prototype` object.
  - `sql.and`/`sql.or` reuse a hoisted filter predicate instead of allocating a new closure on every call.

  In an isolated benchmark the `record` transform produced roughly 3x fewer garbage-collection scavenges (and ran ~3.6x faster) on a 1,000-row result, and the `sql.join` value handling dropped from one array allocation per call to none. Real-world impact scales with how large and frequent these operations are; for I/O-bound workloads the gain is modest but free.

- Updated dependencies []:
  - @slonik/driver@49.10.6
  - @slonik/errors@49.10.6
  - @slonik/pg-driver@49.10.6
  - @slonik/sql-tag@49.10.6
  - @slonik/utilities@49.10.6

## 49.10.5

### Patch Changes

- [`86c123c`](https://github.com/gajus/slonik/commit/86c123c002754966f432b70eba783be312e09bbf) Thanks [@gajus](https://github.com/gajus)! - Fix the value-binding-only query guard for tagged queries

  A query whose entire body is a single value binding (e.g.
  `pool.query(sql.unsafe\`${'something'}\`)`) is meant to be rejected with
  `InvalidInputError` ("Unexpected SQL input. Query cannot be empty. Found only
  value binding."). Since the migration to Slonik's internal `$slonik_N`placeholders, the guard ran against the not-yet-converted SQL and compared it to`$1`, while the tag actually produces `$slonik_1` at that point — so the check
  never fired for real tagged queries and they were forwarded to PostgreSQL
  instead (where they fail with a less helpful syntax error).

  The placeholder conversion now happens before the validation, so the guard
  correctly detects value-only queries regardless of how they are constructed. The
  existing test only exercised a hand-built `$1` token; a regression test that goes
  through the tag has been added.

- Updated dependencies []:
  - @slonik/driver@49.10.5
  - @slonik/errors@49.10.5
  - @slonik/pg-driver@49.10.5
  - @slonik/sql-tag@49.10.5
  - @slonik/utilities@49.10.5

## 49.10.4

### Patch Changes

- [`f7feb3e`](https://github.com/gajus/slonik/commit/f7feb3ea0d48232e77fd22274849394f82a933d6) Thanks [@gajus](https://github.com/gajus)! - fix: avoid double trim

- Updated dependencies []:
  - @slonik/driver@49.10.4
  - @slonik/errors@49.10.4
  - @slonik/pg-driver@49.10.4
  - @slonik/sql-tag@49.10.4
  - @slonik/utilities@49.10.4

## 49.10.3

### Patch Changes

- [`e445fea`](https://github.com/gajus/slonik/commit/e445feab3970ee26571bf29f17b179429f921162) Thanks [@gajus](https://github.com/gajus)! - Avoid copying the interceptor array on every query

  `executeQueryInternal` copied `clientConfiguration.interceptors` with `.slice()`
  on every query before running the result hooks. The array is `readonly` and is
  never mutated during a query — the before-query and error hooks already iterate
  it directly — so the copy was a wasted array allocation per query.

  The interceptors are now read directly. Behaviour is unchanged; this removes
  fixed-per-query allocation, most noticeable on high-throughput workloads.

- Updated dependencies []:
  - @slonik/driver@49.10.3
  - @slonik/errors@49.10.3
  - @slonik/pg-driver@49.10.3
  - @slonik/sql-tag@49.10.3
  - @slonik/utilities@49.10.3

## 49.10.2

### Patch Changes

- [`6a959fb`](https://github.com/gajus/slonik/commit/6a959fbdce76d018a797efeb12bd548c1d1b3ac8) Thanks [@gajus](https://github.com/gajus)! - Avoid redundant per-query field array allocation

  The query execution routine rebuilt the result's `fields` array on every query,
  copying each `{ dataTypeId, name }` descriptor into a freshly allocated array of
  objects. The driver already returns fields in exactly this shape (`DriverField`
  is structurally identical to `Field`), so the copy was pure per-query overhead —
  one array plus one object per column on every query.

  The driver's array is now forwarded directly. Behaviour is unchanged; this only
  removes fixed-per-query allocation, which is most noticeable on high-throughput,
  small-result workloads (e.g. `maybeOne` and other single-row queries).

- Updated dependencies []:
  - @slonik/driver@49.10.2
  - @slonik/errors@49.10.2
  - @slonik/pg-driver@49.10.2
  - @slonik/sql-tag@49.10.2
  - @slonik/utilities@49.10.2

## 49.10.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.10.1
  - @slonik/errors@49.10.1
  - @slonik/pg-driver@49.10.1
  - @slonik/sql-tag@49.10.1
  - @slonik/utilities@49.10.1

## 49.10.0

### Minor Changes

- [`fbff275`](https://github.com/gajus/slonik/commit/fbff275a8e31c3c397be9da7ea0424ac9ee13f51) Thanks [@gajus](https://github.com/gajus)! - Add `record()` query method

  `record()` returns the result rows as a `key` → `value` record. The query must return exactly two columns, named `"key"` and `"value"`, which is enforced at the type level by requiring a typed query (`sql.type`). Throws `DataIntegrityError` if the query returns rows with any other columns, or if the query returns duplicate keys.

  ```ts
  const memberCounts = await pool.record(sql.type(
    z.object({
      key: z.number(),
      value: z.number(),
    })
  )`
    SELECT
      team_id AS "key",
      count(*)::int AS "value"
    FROM team_member
    GROUP BY team_id
  `);

  // Record<number, number>, e.g. { 1: 2, 2: 5 }
  ```

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.10.0
  - @slonik/errors@49.10.0
  - @slonik/pg-driver@49.10.0
  - @slonik/sql-tag@49.10.0
  - @slonik/utilities@49.10.0

## 49.9.0

### Minor Changes

- [`1329b45`](https://github.com/gajus/slonik/commit/1329b4569b5249b26fea78467c7277b3ce383a7e) Thanks [@gajus](https://github.com/gajus)! - Add `maxPoolSize` and `minPoolSize` configuration options

  `maximumPoolSize` and `minimumPoolSize` have been renamed to `maxPoolSize` and `minPoolSize`. The original options continue to work but are now deprecated and will be removed in a future major release. When both a new and a deprecated option are provided, the new option takes precedence.

### Patch Changes

- Updated dependencies [[`1329b45`](https://github.com/gajus/slonik/commit/1329b4569b5249b26fea78467c7277b3ce383a7e)]:
  - @slonik/driver@49.9.0
  - @slonik/errors@49.9.0
  - @slonik/pg-driver@49.9.0
  - @slonik/sql-tag@49.9.0
  - @slonik/utilities@49.9.0

## 49.8.0

### Patch Changes

- Updated dependencies [[`73b5dab`](https://github.com/gajus/slonik/commit/73b5dabf2b29f7314c08154a11500b02f56f6ab4)]:
  - @slonik/errors@49.8.0
  - @slonik/driver@49.8.0
  - @slonik/pg-driver@49.8.0
  - @slonik/sql-tag@49.8.0
  - @slonik/utilities@49.8.0

## 49.7.0

### Patch Changes

- Updated dependencies [[`4a18a70`](https://github.com/gajus/slonik/commit/4a18a70934bc4b328d7a2e321397b13f098fd5e3)]:
  - @slonik/sql-tag@49.7.0
  - @slonik/driver@49.7.0
  - @slonik/errors@49.7.0
  - @slonik/pg-driver@49.7.0
  - @slonik/utilities@49.7.0

## 49.6.0

### Patch Changes

- Updated dependencies [[`7bb0a65`](https://github.com/gajus/slonik/commit/7bb0a655eec886c4463cbe20bc4d922b80651292)]:
  - @slonik/sql-tag@49.6.0
  - @slonik/driver@49.6.0
  - @slonik/errors@49.6.0
  - @slonik/pg-driver@49.6.0
  - @slonik/utilities@49.6.0

## 49.5.0

### Patch Changes

- Updated dependencies [[`6e07e1e`](https://github.com/gajus/slonik/commit/6e07e1e22d5e3b176577c33e28e084ab5df832f8)]:
  - @slonik/sql-tag@49.5.0
  - @slonik/driver@49.5.0
  - @slonik/errors@49.5.0
  - @slonik/pg-driver@49.5.0
  - @slonik/utilities@49.5.0

## 49.4.0

### Patch Changes

- Updated dependencies [[`4cca58c`](https://github.com/gajus/slonik/commit/4cca58c605c9702948798ae55ad09d64672c9e65)]:
  - @slonik/sql-tag@49.4.0
  - @slonik/driver@49.4.0
  - @slonik/errors@49.4.0
  - @slonik/pg-driver@49.4.0
  - @slonik/utilities@49.4.0

## 49.3.0

### Patch Changes

- Updated dependencies [[`dce1bb5`](https://github.com/gajus/slonik/commit/dce1bb544572743157bb51a3419d8a10938631bb)]:
  - @slonik/sql-tag@49.3.0
  - @slonik/driver@49.3.0
  - @slonik/errors@49.3.0
  - @slonik/pg-driver@49.3.0
  - @slonik/utilities@49.3.0

## 49.2.1

### Patch Changes

- [`5475137`](https://github.com/gajus/slonik/commit/54751378e47d1fdbc8567b445d16c17510f292c4) Thanks [@gajus](https://github.com/gajus)! - fix: explicit `undefined` for timeout options now falls back to defaults instead of disabling timeouts (fixes #743)

- Updated dependencies []:
  - @slonik/driver@49.2.1
  - @slonik/errors@49.2.1
  - @slonik/pg-driver@49.2.1
  - @slonik/sql-tag@49.2.1
  - @slonik/utilities@49.2.1

## 49.2.0

### Minor Changes

- [#797](https://github.com/gajus/slonik/pull/797) [`2f1700b`](https://github.com/gajus/slonik/commit/2f1700b84ee15e727649fe19e699315388fd2a2a) Thanks [@gajus](https://github.com/gajus)! - Expose `connectionId` on `DatabasePoolConnection` and `DatabaseTransactionConnection`, enabling correlation between application logs and Slonik's Roarr logs.

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.2.0
  - @slonik/errors@49.2.0
  - @slonik/pg-driver@49.2.0
  - @slonik/sql-tag@49.2.0
  - @slonik/utilities@49.2.0

## 49.1.0

### Minor Changes

- [#795](https://github.com/gajus/slonik/pull/795) [`2f55223`](https://github.com/gajus/slonik/commit/2f552238d7b2581bce69d61107c946d86f7e3617) Thanks [@gajus](https://github.com/gajus)! - Return query results immediately without waiting for connection reset (`DISCARD ALL`) to complete (fixes #719)

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.1.0
  - @slonik/errors@49.1.0
  - @slonik/pg-driver@49.1.0
  - @slonik/sql-tag@49.1.0
  - @slonik/utilities@49.1.0

## 49.0.1

### Patch Changes

- [#793](https://github.com/gajus/slonik/pull/793) [`3c93765`](https://github.com/gajus/slonik/commit/3c93765e365b93743fcdc16740b7fb3813f17f16) Thanks [@gajus](https://github.com/gajus)! - Fixed connection pool leak when `release()` fails due to an in-flight query (fixes #660)

- Updated dependencies []:
  - @slonik/driver@49.0.1
  - @slonik/errors@49.0.1
  - @slonik/pg-driver@49.0.1
  - @slonik/sql-tag@49.0.1
  - @slonik/utilities@49.0.1

## 49.0.0

### Major Changes

- [#791](https://github.com/gajus/slonik/pull/791) [`b55f021`](https://github.com/gajus/slonik/commit/b55f02195e233459853c011738cbadf00def997f) Thanks [@gajus](https://github.com/gajus)! - Replaced `any` with `unknown` for `sql.unsafe` query results. `sql.unsafe` now uses `z.unknown()` instead of `z.any()`, and the default `QuerySqlToken` generic is `StandardSchemaV1<unknown, unknown>`. This forces consumers to narrow the type before use, aligning with Slonik's philosophy of enforcing runtime type validation.

### Patch Changes

- Updated dependencies [[`b55f021`](https://github.com/gajus/slonik/commit/b55f02195e233459853c011738cbadf00def997f)]:
  - @slonik/sql-tag@49.0.0
  - @slonik/pg-driver@49.0.0
  - @slonik/driver@49.0.0
  - @slonik/errors@49.0.0
  - @slonik/utilities@49.0.0

## 48.19.0

### Minor Changes

- [#789](https://github.com/gajus/slonik/pull/789) [`77869f0`](https://github.com/gajus/slonik/commit/77869f020a700523a5deb4a74894ffe65be9651d) Thanks [@gajus](https://github.com/gajus)! - replace p-limit with p-queue for async row transformation and yield to the event loop during processing to prevent monopolization (fixes #751)

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.19.0
  - @slonik/errors@48.19.0
  - @slonik/pg-driver@48.19.0
  - @slonik/sql-tag@48.19.0
  - @slonik/utilities@48.19.0

## 48.18.0

### Minor Changes

- [#787](https://github.com/gajus/slonik/pull/787) [`87ad6d2`](https://github.com/gajus/slonik/commit/87ad6d245e3b0f7cff6944a77e71f7d9d3f108f7) Thanks [@gajus](https://github.com/gajus)! - allow to opt-out from OTel

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.18.0
  - @slonik/errors@48.18.0
  - @slonik/pg-driver@48.18.0
  - @slonik/sql-tag@48.18.0
  - @slonik/utilities@48.18.0

## 48.17.0

### Minor Changes

- [#785](https://github.com/gajus/slonik/pull/785) [`6d0df59`](https://github.com/gajus/slonik/commit/6d0df591f807938936c3b7c392a94216d68f2120) Thanks [@gajus](https://github.com/gajus)! - deprecate SqlFragmentToken

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.17.0
  - @slonik/errors@48.17.0
  - @slonik/pg-driver@48.17.0
  - @slonik/sql-tag@48.17.0
  - @slonik/utilities@48.17.0

## 48.16.0

### Minor Changes

- [#783](https://github.com/gajus/slonik/pull/783) [`8ce945a`](https://github.com/gajus/slonik/commit/8ce945aa1063942326489a610ab864d4aa5e2c4e) Thanks [@gajus](https://github.com/gajus)! - dynamic password

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.16.0
  - @slonik/errors@48.16.0
  - @slonik/pg-driver@48.16.0
  - @slonik/sql-tag@48.16.0
  - @slonik/utilities@48.16.0

## 48.15.0

### Minor Changes

- [#781](https://github.com/gajus/slonik/pull/781) [`09712d4`](https://github.com/gajus/slonik/commit/09712d4fb9e62d9749c9dde6330ef7ae519e6961) Thanks [@gajus](https://github.com/gajus)! - support Temporal

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.15.0
  - @slonik/errors@48.15.0
  - @slonik/pg-driver@48.15.0
  - @slonik/sql-tag@48.15.0
  - @slonik/utilities@48.15.0

## 48.14.4

### Patch Changes

- [`9bb15ab`](https://github.com/gajus/slonik/commit/9bb15ab56524788746818b1cf9d0bc214cc3539e) Thanks [@gajus](https://github.com/gajus)! - perf: use single-pass grouping in batchQueries to avoid O(n\*m) iteration

- Updated dependencies []:
  - @slonik/driver@48.14.4
  - @slonik/errors@48.14.4
  - @slonik/pg-driver@48.14.4
  - @slonik/sql-tag@48.14.4
  - @slonik/utilities@48.14.4

## 48.14.3

### Patch Changes

- [`906ae67`](https://github.com/gajus/slonik/commit/906ae67e6f9287cd0c8db209f2de274d5bedd59a) Thanks [@gajus](https://github.com/gajus)! - reduce object churn/GC pressure

- Updated dependencies []:
  - @slonik/driver@48.14.3
  - @slonik/errors@48.14.3
  - @slonik/pg-driver@48.14.3
  - @slonik/sql-tag@48.14.3
  - @slonik/utilities@48.14.3

## 48.14.2

### Patch Changes

- [`2a69b25`](https://github.com/gajus/slonik/commit/2a69b257b416922e53dd0e84363003e78b80f19f) Thanks [@gajus](https://github.com/gajus)! - minor performance improvements

- Updated dependencies []:
  - @slonik/driver@48.14.2
  - @slonik/errors@48.14.2
  - @slonik/pg-driver@48.14.2
  - @slonik/sql-tag@48.14.2
  - @slonik/utilities@48.14.2

## 48.14.1

### Patch Changes

- [#776](https://github.com/gajus/slonik/pull/776) [`4e822ff`](https://github.com/gajus/slonik/commit/4e822ffd130b701b4be1e41ea80587acb6b8ff64) Thanks [@Boeing787](https://github.com/Boeing787)! - Add support for the `poolName` configuration property to make it easier to distinguish logs and traces when using multiple pools in the same application.

- Updated dependencies []:
  - @slonik/driver@48.14.1
  - @slonik/errors@48.14.1
  - @slonik/pg-driver@48.14.1
  - @slonik/sql-tag@48.14.1
  - @slonik/utilities@48.14.1

## 48.14.0

### Minor Changes

- [#771](https://github.com/gajus/slonik/pull/771) [`21a8b5a`](https://github.com/gajus/slonik/commit/21a8b5acb35407ff81ee4b41656cc51ecb125099) Thanks [@gajus](https://github.com/gajus)! - perf: use Error.prepareStackTrace

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.14.0
  - @slonik/errors@48.14.0
  - @slonik/pg-driver@48.14.0
  - @slonik/sql-tag@48.14.0
  - @slonik/utilities@48.14.0

## 48.13.2

### Patch Changes

- [`60a19c8`](https://github.com/gajus/slonik/commit/60a19c8f8265187a6d0d412d5629d2a49ae111d4) Thanks [@gajus](https://github.com/gajus)! - preserve connectionContext identity across pool interceptors

- Updated dependencies []:
  - @slonik/driver@48.13.2
  - @slonik/errors@48.13.2
  - @slonik/pg-driver@48.13.2
  - @slonik/sql-tag@48.13.2
  - @slonik/utilities@48.13.2

## 48.13.1

### Patch Changes

- [`0cc29b6`](https://github.com/gajus/slonik/commit/0cc29b66efe0e7143639bca5daf7d9abe2fc38c1) Thanks [@gajus](https://github.com/gajus)! - fix resetConnection failures leaking pool capacity

- Updated dependencies []:
  - @slonik/driver@48.13.1
  - @slonik/errors@48.13.1
  - @slonik/pg-driver@48.13.1
  - @slonik/sql-tag@48.13.1
  - @slonik/utilities@48.13.1

## 48.13.0

### Minor Changes

- [#764](https://github.com/gajus/slonik/pull/764) [`c92d1df`](https://github.com/gajus/slonik/commit/c92d1df8e0e7fa3124dc69f32175a8b6df1b866d) Thanks [@gajus](https://github.com/gajus)! - Add `'DISABLE_TIMEOUT'` support for `idleTimeout` and `maximumConnectionAge`.

  Previously, passing `idleTimeout: 'DISABLE_TIMEOUT'` was silently ignored — the sentinel string was accepted by the type but never propagated through `createPoolConfiguration`, so the idle timer always fired at the default 10s. Similarly, `maximumConnectionAge` only accepted a plain number with no way to opt out of age-based connection recycling.

  **Changes:**

  - `idleTimeout: 'DISABLE_TIMEOUT'` now correctly disables idle connection cleanup. Connections above `minimumPoolSize` are kept alive indefinitely until explicitly released or the pool is ended.
  - `maximumConnectionAge` now accepts `'DISABLE_TIMEOUT'` to disable age-based recycling. Connections are no longer destroyed and replaced after the default 30-minute lifetime.
  - Passing `0` for either field now emits a warning and clamps to `1ms` (matching the existing `idleTimeout=0` behaviour), rather than being silently ignored.
  - `DriverConfiguration.maximumConnectionAge` in `@slonik/driver` is widened to `'DISABLE_TIMEOUT' | number` for consistency with the other timeout fields.

  Internally, `'DISABLE_TIMEOUT'` is resolved to `Number.POSITIVE_INFINITY` at the `createPoolConfiguration` boundary so that `createConnectionPool` works with plain numeric comparisons throughout.

### Patch Changes

- Updated dependencies [[`c92d1df`](https://github.com/gajus/slonik/commit/c92d1df8e0e7fa3124dc69f32175a8b6df1b866d)]:
  - @slonik/driver@48.13.0
  - @slonik/errors@48.13.0
  - @slonik/pg-driver@48.13.0
  - @slonik/sql-tag@48.13.0
  - @slonik/utilities@48.13.0

## 48.12.3

### Patch Changes

- [`e44b096`](https://github.com/gajus/slonik/commit/e44b096c65e5dbc8ac1c40a227dbcb6050f3d5aa) Thanks [@gajus](https://github.com/gajus)! - unref delay timers in driver to prevent blocking process exit

- Updated dependencies []:
  - @slonik/driver@48.12.3
  - @slonik/errors@48.12.3
  - @slonik/pg-driver@48.12.3
  - @slonik/sql-tag@48.12.3
  - @slonik/utilities@48.12.3

## 48.12.2

### Patch Changes

- [`c477b3f`](https://github.com/gajus/slonik/commit/c477b3f9b3fb3f9522796451ad4c4105286b13c6) Thanks [@gajus](https://github.com/gajus)! - added .unref?.() to the idle timer

- Updated dependencies []:
  - @slonik/driver@48.12.2
  - @slonik/errors@48.12.2
  - @slonik/pg-driver@48.12.2
  - @slonik/sql-tag@48.12.2
  - @slonik/utilities@48.12.2

## 48.12.1

### Patch Changes

- [`1deeb3b`](https://github.com/gajus/slonik/commit/1deeb3bcd0d8b1e914a62763df47b7edc662f437) Thanks [@gajus](https://github.com/gajus)! - fix: prevent pool deadlock when connections are stuck in PENDING_DESTROY

- Updated dependencies []:
  - @slonik/driver@48.12.1
  - @slonik/errors@48.12.1
  - @slonik/pg-driver@48.12.1
  - @slonik/sql-tag@48.12.1
  - @slonik/utilities@48.12.1

## 48.12.0

### Minor Changes

- [`e89dc6a`](https://github.com/gajus/slonik/commit/e89dc6aa3470ce1e186428a59ce70a1ee12a1f69) Thanks [@gajus](https://github.com/gajus)! - drop get-stack-trace dependency

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.12.0
  - @slonik/errors@48.12.0
  - @slonik/pg-driver@48.12.0
  - @slonik/sql-tag@48.12.0
  - @slonik/utilities@48.12.0

## 48.11.0

### Minor Changes

- [`b3a0539`](https://github.com/gajus/slonik/commit/b3a053941d4abb73f4c4228890b1637bb499127b) Thanks [@gajus](https://github.com/gajus)! - warm up min connection pool

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.11.0
  - @slonik/errors@48.11.0
  - @slonik/pg-driver@48.11.0
  - @slonik/sql-tag@48.11.0
  - @slonik/utilities@48.11.0

## 48.10.3

### Patch Changes

- [`31dfd11`](https://github.com/gajus/slonik/commit/31dfd11f4004b0ff77d481362901faf43f92d040) Thanks [@gajus](https://github.com/gajus)! - Fix connection pool bug where minimumPoolSize replacement connections were never added to the

- Updated dependencies []:
  - @slonik/driver@48.10.3
  - @slonik/errors@48.10.3
  - @slonik/pg-driver@48.10.3
  - @slonik/sql-tag@48.10.3
  - @slonik/utilities@48.10.3

## 48.10.2

### Patch Changes

- [`7cf3abc`](https://github.com/gajus/slonik/commit/7cf3abc560f1de937a044c0140a5d5e99f434f67) Thanks [@gajus](https://github.com/gajus)! - handle waiting clients that are orphaned

- Updated dependencies []:
  - @slonik/driver@48.10.2
  - @slonik/errors@48.10.2
  - @slonik/pg-driver@48.10.2
  - @slonik/sql-tag@48.10.2
  - @slonik/utilities@48.10.2

## 48.10.1

### Patch Changes

- [`383d6e0`](https://github.com/gajus/slonik/commit/383d6e06ce8c6e399f090cca3eba2ab29f7844d2) Thanks [@gajus](https://github.com/gajus)! - update dependencies

- [`61a8b67`](https://github.com/gajus/slonik/commit/61a8b6795fb5495f6221121cd5350b425f7f726c) Thanks [@gajus](https://github.com/gajus)! - add timeout to releasePromise in connection destroy path

- Updated dependencies [[`1f68743`](https://github.com/gajus/slonik/commit/1f68743aea6303dd4cfedab831f9b68c4423acc2)]:
  - @slonik/driver@48.10.1
  - @slonik/errors@48.10.1
  - @slonik/pg-driver@48.10.1
  - @slonik/sql-tag@48.10.1
  - @slonik/utilities@48.10.1

## 48.10.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.10.0
  - @slonik/errors@48.10.0
  - @slonik/pg-driver@48.10.0
  - @slonik/sql-tag@48.10.0
  - @slonik/utilities@48.10.0

## 48.9.0

### Minor Changes

- [`b9629b3`](https://github.com/gajus/slonik/commit/b9629b385fd75b6126a8356b5cf76d2dc45211d6) Thanks [@gajus](https://github.com/gajus)! - add named prepared statements

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.9.0
  - @slonik/errors@48.9.0
  - @slonik/pg-driver@48.9.0
  - @slonik/sql-tag@48.9.0
  - @slonik/utilities@48.9.0

## 48.8.12

### Patch Changes

- [`680b5dd`](https://github.com/gajus/slonik/commit/680b5dd245bb981cebd5911d75e668f7aade922e) Thanks [@gajus](https://github.com/gajus)! - minor performance improvements

- [`fddc5b0`](https://github.com/gajus/slonik/commit/fddc5b0231e7398ad1a84848b5219a028af68ce7) Thanks [@gajus](https://github.com/gajus)! - minor performance improvements

- [`f821c59`](https://github.com/gajus/slonik/commit/f821c5994f319c18435ef381bf766bdb79912db9) Thanks [@gajus](https://github.com/gajus)! - minor performance improvements

- [`874cec3`](https://github.com/gajus/slonik/commit/874cec39f333a1772fbccc964c221a725947f328) Thanks [@gajus](https://github.com/gajus)! - use sets to manage connections

- Updated dependencies []:
  - @slonik/driver@48.8.12
  - @slonik/errors@48.8.12
  - @slonik/pg-driver@48.8.12
  - @slonik/sql-tag@48.8.12
  - @slonik/utilities@48.8.12

## 48.8.11

### Patch Changes

- [`3ce8e14`](https://github.com/gajus/slonik/commit/3ce8e1471c4ab7d471ba04ffbd601b286aae2bf4) Thanks [@gajus](https://github.com/gajus)! - improve connection pooling logic

- Updated dependencies []:
  - @slonik/driver@48.8.11
  - @slonik/errors@48.8.11
  - @slonik/pg-driver@48.8.11
  - @slonik/sql-tag@48.8.11
  - @slonik/utilities@48.8.11

## 48.8.10

### Patch Changes

- [`0380c06`](https://github.com/gajus/slonik/commit/0380c069fef3376ee618d434695d0937312c339a) Thanks [@gajus](https://github.com/gajus)! - use trusted publishing

- Updated dependencies []:
  - @slonik/driver@48.8.10
  - @slonik/errors@48.8.10
  - @slonik/pg-driver@48.8.10
  - @slonik/sql-tag@48.8.10
  - @slonik/utilities@48.8.10

## 48.8.9

### Patch Changes

- [`ebd94dd`](https://github.com/gajus/slonik/commit/ebd94ddc996f9b6ac0f62492a62c112fecc343bc) Thanks [@gajus](https://github.com/gajus)! - update dependencies

- Updated dependencies []:
  - @slonik/driver@48.8.9
  - @slonik/errors@48.8.9
  - @slonik/pg-driver@48.8.9
  - @slonik/sql-tag@48.8.9
  - @slonik/utilities@48.8.9

## 48.8.8

### Patch Changes

- [`40edc3c`](https://github.com/gajus/slonik/commit/40edc3c02bbfe43478bfba053c8320dc793c8260) Thanks [@gajus](https://github.com/gajus)! - reduce object creation

- Updated dependencies []:
  - @slonik/driver@48.8.8
  - @slonik/errors@48.8.8
  - @slonik/pg-driver@48.8.8
  - @slonik/sql-tag@48.8.8
  - @slonik/utilities@48.8.8

## 48.8.7

### Patch Changes

- [`4d132f4`](https://github.com/gajus/slonik/commit/4d132f4dac330ace304de45b8b445cf03a13bdd6) Thanks [@gajus](https://github.com/gajus)! - avoid unnecessary promise

- Updated dependencies []:
  - @slonik/driver@48.8.7
  - @slonik/errors@48.8.7
  - @slonik/pg-driver@48.8.7
  - @slonik/sql-tag@48.8.7
  - @slonik/utilities@48.8.7

## 48.8.6

### Patch Changes

- Updated dependencies [[`6b0eb76`](https://github.com/gajus/slonik/commit/6b0eb76e426594b351dd50a19a57f9a78c41551a), [`0bf9f16`](https://github.com/gajus/slonik/commit/0bf9f166b85f3ec70b82759d10d162d867ce1cf6), [`84bf1d2`](https://github.com/gajus/slonik/commit/84bf1d23ec6700284013435c0d315cc908c3b8fa), [`5a9ef19`](https://github.com/gajus/slonik/commit/5a9ef19f27993746a9fd4f6542cf51e75b8480bc)]:
  - @slonik/pg-driver@48.8.6
  - @slonik/driver@48.8.6
  - @slonik/errors@48.8.6
  - @slonik/sql-tag@48.8.6
  - @slonik/utilities@48.8.6

## 48.8.5

### Patch Changes

- [`d6629d3`](https://github.com/gajus/slonik/commit/d6629d39ff0c5fd8f7edc5b6e4959ecf2a24905d) Thanks [@gajus](https://github.com/gajus)! - correct types for stream

- Updated dependencies []:
  - @slonik/driver@48.8.5
  - @slonik/errors@48.8.5
  - @slonik/pg-driver@48.8.5
  - @slonik/sql-tag@48.8.5
  - @slonik/utilities@48.8.5

## 48.8.4

### Patch Changes

- [`3238a49`](https://github.com/gajus/slonik/commit/3238a499e998e818408429d211602605546ef859) Thanks [@gajus](https://github.com/gajus)! - remove unnecessary async/await

- Updated dependencies []:
  - @slonik/driver@48.8.4
  - @slonik/errors@48.8.4
  - @slonik/pg-driver@48.8.4
  - @slonik/sql-tag@48.8.4
  - @slonik/utilities@48.8.4

## 48.8.3

### Patch Changes

- [`872c0a7`](https://github.com/gajus/slonik/commit/872c0a728e3b58854bafb6afcfb44bca02a72cd0) Thanks [@gajus](https://github.com/gajus)! - refactor ZodTypeAny

- Updated dependencies []:
  - @slonik/driver@48.8.3
  - @slonik/errors@48.8.3
  - @slonik/pg-driver@48.8.3
  - @slonik/sql-tag@48.8.3
  - @slonik/utilities@48.8.3

## 48.8.2

### Patch Changes

- [`046be14`](https://github.com/gajus/slonik/commit/046be1476c96ea801fbb62d9cd7fde6a1e8da273) Thanks [@gajus](https://github.com/gajus)! - correct peer dep version range

- Updated dependencies []:
  - @slonik/driver@48.8.2
  - @slonik/errors@48.8.2
  - @slonik/pg-driver@48.8.2
  - @slonik/sql-tag@48.8.2
  - @slonik/utilities@48.8.2

## 48.8.1

### Patch Changes

- [`d548a71`](https://github.com/gajus/slonik/commit/d548a71c19cd97bc957b3b26e3f9d17afcc687f7) Thanks [@gajus](https://github.com/gajus)! - minor performance optimization

- Updated dependencies []:
  - @slonik/driver@48.8.1
  - @slonik/errors@48.8.1
  - @slonik/pg-driver@48.8.1
  - @slonik/sql-tag@48.8.1
  - @slonik/utilities@48.8.1

## 48.8.0

### Minor Changes

- [`0166816`](https://github.com/gajus/slonik/commit/0166816b9608addbf19802b34c250a3039534f09) Thanks [@gajus](https://github.com/gajus)! - only discard connection on release

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.8.0
  - @slonik/errors@48.8.0
  - @slonik/pg-driver@48.8.0
  - @slonik/sql-tag@48.8.0
  - @slonik/utilities@48.8.0

## 48.7.1

### Patch Changes

- Updated dependencies [[`a78a9a1`](https://github.com/gajus/slonik/commit/a78a9a146b54dba1f4e1ca33650ab3875cd93bda)]:
  - @slonik/pg-driver@48.7.1
  - @slonik/driver@48.7.1
  - @slonik/errors@48.7.1
  - @slonik/sql-tag@48.7.1
  - @slonik/utilities@48.7.1

## 48.7.0

### Patch Changes

- Updated dependencies [[`3e66d88`](https://github.com/gajus/slonik/commit/3e66d881b6b5785396a59883f3368fde29a19726)]:
  - @slonik/sql-tag@48.7.0
  - @slonik/driver@48.7.0
  - @slonik/errors@48.7.0
  - @slonik/pg-driver@48.7.0
  - @slonik/utilities@48.7.0

## 48.6.0

### Minor Changes

- [#717](https://github.com/gajus/slonik/pull/717) [`652d2ff`](https://github.com/gajus/slonik/commit/652d2ffee4eeb5cef791bb2673bb4092ef2abbeb) Thanks [@gajus](https://github.com/gajus)! - parameterize ArraySqlToken

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.6.0
  - @slonik/errors@48.6.0
  - @slonik/pg-driver@48.6.0
  - @slonik/sql-tag@48.6.0
  - @slonik/utilities@48.6.0

## 48.5.0

### Minor Changes

- [#714](https://github.com/gajus/slonik/pull/714) [`86d232c`](https://github.com/gajus/slonik/commit/86d232c20b092f59426ef9e90b250d2a69ab3eb7) Thanks [@gajus](https://github.com/gajus)! - add sql.boolean utility

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.5.0
  - @slonik/errors@48.5.0
  - @slonik/pg-driver@48.5.0
  - @slonik/sql-tag@48.5.0
  - @slonik/utilities@48.5.0

## 48.4.2

### Patch Changes

- [`a777bcf`](https://github.com/gajus/slonik/commit/a777bcfe14cae1e281f184063c268bb983b93c24) Thanks [@gajus](https://github.com/gajus)! - remove validate connection step

- Updated dependencies []:
  - @slonik/driver@48.4.2
  - @slonik/errors@48.4.2
  - @slonik/pg-driver@48.4.2
  - @slonik/sql-tag@48.4.2
  - @slonik/utilities@48.4.2

## 48.4.1

### Patch Changes

- [`3cc5531`](https://github.com/gajus/slonik/commit/3cc5531ea17427efabf1dab5b23fadc6b6a3fe33) Thanks [@gajus](https://github.com/gajus)! - expose maximum connection age param

- Updated dependencies []:
  - @slonik/driver@48.4.1
  - @slonik/errors@48.4.1
  - @slonik/pg-driver@48.4.1
  - @slonik/sql-tag@48.4.1
  - @slonik/utilities@48.4.1

## 48.4.0

### Minor Changes

- [`ae6bd40`](https://github.com/gajus/slonik/commit/ae6bd4070cedaca1fe6050f47e56d3a35b48a63a) Thanks [@gajus](https://github.com/gajus)! - add maximumConnectionAge

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.4.0
  - @slonik/errors@48.4.0
  - @slonik/pg-driver@48.4.0
  - @slonik/sql-tag@48.4.0
  - @slonik/utilities@48.4.0

## 48.3.0

### Minor Changes

- [`14f39c3`](https://github.com/gajus/slonik/commit/14f39c396f1a9be3866211b37e79a0ae2d052d42) Thanks [@gajus](https://github.com/gajus)! - add dateIntegrityError middleware

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.3.0
  - @slonik/errors@48.3.0
  - @slonik/pg-driver@48.3.0
  - @slonik/sql-tag@48.3.0
  - @slonik/utilities@48.3.0

## 48.2.0

### Minor Changes

- [#703](https://github.com/gajus/slonik/pull/703) [`7b8e200`](https://github.com/gajus/slonik/commit/7b8e2003e3d3d7a0dae25548284a92ee3e94baea) Thanks [@gajus](https://github.com/gajus)! - add transaction events

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.2.0
  - @slonik/errors@48.2.0
  - @slonik/pg-driver@48.2.0
  - @slonik/sql-tag@48.2.0
  - @slonik/utilities@48.2.0

## 48.1.2

### Patch Changes

- [`c926df6`](https://github.com/gajus/slonik/commit/c926df636c922984adc431f3f0144eddc219ab88) Thanks [@gajus](https://github.com/gajus)! - update dependencies

- Updated dependencies []:
  - @slonik/driver@48.1.2
  - @slonik/errors@48.1.2
  - @slonik/pg-driver@48.1.2
  - @slonik/sql-tag@48.1.2
  - @slonik/utilities@48.1.2

## 48.1.1

### Patch Changes

- [`491a515`](https://github.com/gajus/slonik/commit/491a515d2acb11f2ab0434b1f6adcec7da1379aa) Thanks [@gajus](https://github.com/gajus)! - update dependencies

- Updated dependencies []:
  - @slonik/driver@48.1.1
  - @slonik/errors@48.1.1
  - @slonik/pg-driver@48.1.1
  - @slonik/sql-tag@48.1.1
  - @slonik/utilities@48.1.1

## 48.1.0

### Minor Changes

- [#695](https://github.com/gajus/slonik/pull/695) [`b8e0936`](https://github.com/gajus/slonik/commit/b8e0936cc7c845803d8f20ada3c58bbc1906e125) Thanks [@gajus](https://github.com/gajus)! - adopt standard schema

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.1.0
  - @slonik/errors@48.1.0
  - @slonik/pg-driver@48.1.0
  - @slonik/sql-tag@48.1.0
  - @slonik/utilities@48.1.0

## 48.0.0

### Major Changes

- [#692](https://github.com/gajus/slonik/pull/692) [`31db3aa`](https://github.com/gajus/slonik/commit/31db3aa0f0f64cd2fadfc854815d2c0e346b75be) Thanks [@gajus](https://github.com/gajus)! - migrate to esm

### Patch Changes

- [`363cafb`](https://github.com/gajus/slonik/commit/363cafbffd69a64354ed0e23a56d88ac78af78cf) Thanks [@gajus](https://github.com/gajus)! - update zod

- Updated dependencies [[`31db3aa`](https://github.com/gajus/slonik/commit/31db3aa0f0f64cd2fadfc854815d2c0e346b75be)]:
  - @slonik/pg-driver@48.0.0
  - @slonik/utilities@48.0.0
  - @slonik/sql-tag@48.0.0
  - @slonik/driver@48.0.0
  - @slonik/errors@48.0.0

## 47.3.2

### Patch Changes

- [`ce93282`](https://github.com/gajus/slonik/commit/ce93282ff3da12c77f5e15e2b729a1de58beefd1) Thanks [@gajus](https://github.com/gajus)! - update zod

- Updated dependencies []:
  - @slonik/driver@47.3.2
  - @slonik/errors@47.3.2
  - @slonik/pg-driver@47.3.2
  - @slonik/sql-tag@47.3.2
  - @slonik/utilities@47.3.2

## 47.3.1

### Patch Changes

- [`b7c9c34`](https://github.com/gajus/slonik/commit/b7c9c34116553c143feec9ae84df09ffe28c5db4) Thanks [@gajus](https://github.com/gajus)! - update zod to v4 compatible version

- Updated dependencies []:
  - @slonik/driver@47.3.1
  - @slonik/errors@47.3.1
  - @slonik/pg-driver@47.3.1
  - @slonik/sql-tag@47.3.1
  - @slonik/utilities@47.3.1

## 47.3.0

### Minor Changes

- [`50ebfbe`](https://github.com/gajus/slonik/commit/50ebfbe04bf796519788e515b9092edd2dd1bd83) Thanks [@gajus](https://github.com/gajus)! - group together beforePoolConnection

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@47.3.0
  - @slonik/errors@47.3.0
  - @slonik/pg-driver@47.3.0
  - @slonik/sql-tag@47.3.0
  - @slonik/utilities@47.3.0

## 47.2.1

### Patch Changes

- [`2225991`](https://github.com/gajus/slonik/commit/2225991d4d368d0b9181ea59def88455a77772ce) Thanks [@gajus](https://github.com/gajus)! - add missing await

- Updated dependencies []:
  - @slonik/driver@47.2.1
  - @slonik/errors@47.2.1
  - @slonik/pg-driver@47.2.1
  - @slonik/sql-tag@47.2.1
  - @slonik/utilities@47.2.1

## 47.2.0

### Minor Changes

- [`dbc7b15`](https://github.com/gajus/slonik/commit/dbc7b15b0f2d21638686777fe76947b4bf216bdf) Thanks [@gajus](https://github.com/gajus)! - instrument slonik.connection.create

- [`0caecd5`](https://github.com/gajus/slonik/commit/0caecd5e1b2e03869229fc06783d3365eac6143b) Thanks [@gajus](https://github.com/gajus)! - add span for beforePoolConnection

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@47.2.0
  - @slonik/errors@47.2.0
  - @slonik/pg-driver@47.2.0
  - @slonik/sql-tag@47.2.0
  - @slonik/utilities@47.2.0

## 47.1.0

### Minor Changes

- [`8e8e819`](https://github.com/gajus/slonik/commit/8e8e819b029ca1d30a74779def57f49d6700f83f) Thanks [@gajus](https://github.com/gajus)! - instrument executeQuery

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@47.1.0
  - @slonik/errors@47.1.0
  - @slonik/pg-driver@47.1.0
  - @slonik/sql-tag@47.1.0
  - @slonik/utilities@47.1.0

## 47.0.1

### Patch Changes

- [`97d6887`](https://github.com/gajus/slonik/commit/97d6887fd9fa0691c847238317c70a74e4d51895) Thanks [@gajus](https://github.com/gajus)! - use a copy of interceptors

- Updated dependencies []:
  - @slonik/driver@47.0.1
  - @slonik/errors@47.0.1
  - @slonik/pg-driver@47.0.1
  - @slonik/sql-tag@47.0.1
  - @slonik/utilities@47.0.1

## 47.0.0

### Major Changes

- [`cdd1d9a`](https://github.com/gajus/slonik/commit/cdd1d9a2c8d9b30ac21297ff71c45f52bb0f922c) Thanks [@gajus](https://github.com/gajus)! - separate transformRow and transformRowAsync

### Minor Changes

- [`1b4032c`](https://github.com/gajus/slonik/commit/1b4032c589cc8788a617d651be70720f2f60936a) Thanks [@gajus](https://github.com/gajus)! - add p-limit to avoid saturating the event loop

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@47.0.0
  - @slonik/errors@47.0.0
  - @slonik/pg-driver@47.0.0
  - @slonik/sql-tag@47.0.0
  - @slonik/utilities@47.0.0

## 46.8.0

### Minor Changes

- [`60613bd`](https://github.com/gajus/slonik/commit/60613bd56bb2ab85c970dd20f35ef68bd09eeb22) Thanks [@gajus](https://github.com/gajus)! - instrument middleware invocations

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@46.8.0
  - @slonik/errors@46.8.0
  - @slonik/pg-driver@46.8.0
  - @slonik/sql-tag@46.8.0
  - @slonik/utilities@46.8.0

## 46.7.0

### Minor Changes

- [`ef65a7f`](https://github.com/gajus/slonik/commit/ef65a7fafe4e76c13c4a1a1e60f264ad9558f853) Thanks [@gajus](https://github.com/gajus)! - add otel to slonik pool

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@46.7.0
  - @slonik/errors@46.7.0
  - @slonik/pg-driver@46.7.0
  - @slonik/sql-tag@46.7.0
  - @slonik/utilities@46.7.0

## 46.6.1

### Patch Changes

- [`45bff8b`](https://github.com/gajus/slonik/commit/45bff8b901b6bc70d5fb397e38c49ca410bae6b8) Thanks [@gajus](https://github.com/gajus)! - handle error while adding a new connection to satisfy the minimum pool size

- Updated dependencies []:
  - @slonik/driver@46.6.1
  - @slonik/errors@46.6.1
  - @slonik/pg-driver@46.6.1
  - @slonik/sql-tag@46.6.1
  - @slonik/utilities@46.6.1

## 46.6.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@46.6.0
  - @slonik/errors@46.6.0
  - @slonik/pg-driver@46.6.0
  - @slonik/sql-tag@46.6.0
  - @slonik/utilities@46.6.0

## 46.5.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@46.5.0
  - @slonik/errors@46.5.0
  - @slonik/pg-driver@46.5.0
  - @slonik/sql-tag@46.5.0
  - @slonik/utilities@46.5.0

## 46.4.0

### Minor Changes

- [#661](https://github.com/gajus/slonik/pull/661) [`a97891b`](https://github.com/gajus/slonik/commit/a97891b7f58cbc9af912654a78cf786a184620bf) Thanks [@mikeroelens](https://github.com/mikeroelens)! - fix: connection pool edge cases that could lead to hanging connections or effectively incorrect pool sizing

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@46.4.0
  - @slonik/errors@46.4.0
  - @slonik/pg-driver@46.4.0
  - @slonik/sql-tag@46.4.0
  - @slonik/utilities@46.4.0

## 46.3.0

### Minor Changes

- [#653](https://github.com/gajus/slonik/pull/653) [`960bf89`](https://github.com/gajus/slonik/commit/960bf891f8f280551cc405210ea87e8dca2ff278) Thanks [@gajus](https://github.com/gajus)! - add the ability to configure sslrootcert, sslkey and sslrootcert

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@46.3.0
  - @slonik/errors@46.3.0
  - @slonik/pg-driver@46.3.0
  - @slonik/sql-tag@46.3.0
  - @slonik/utilities@46.3.0

## 46.2.0

### Minor Changes

- [`c8f9741`](https://github.com/gajus/slonik/commit/c8f9741855d3a564b1709fb539cbf0a09610056e) Thanks [@gajus](https://github.com/gajus)! - give pool instance EventEmitter prototype

### Patch Changes

- Updated dependencies [[`6aa21ad`](https://github.com/gajus/slonik/commit/6aa21ad31300ba904d26853e0c78b70f21393bf7)]:
  - @slonik/pg-driver@46.2.0
  - @slonik/driver@46.2.0
  - @slonik/errors@46.2.0
  - @slonik/sql-tag@46.2.0
  - @slonik/utilities@46.2.0

## 46.1.0

### Minor Changes

- [#639](https://github.com/gajus/slonik/pull/639) [`97924d6`](https://github.com/gajus/slonik/commit/97924d663c8f948c70dc3f3a3248000e298627d7) Thanks [@gajus](https://github.com/gajus)! - add minimumPoolSize option

### Patch Changes

- Updated dependencies [[`97924d6`](https://github.com/gajus/slonik/commit/97924d663c8f948c70dc3f3a3248000e298627d7)]:
  - @slonik/driver@46.1.0
  - @slonik/errors@46.1.0
  - @slonik/pg-driver@46.1.0
  - @slonik/sql-tag@46.1.0
  - @slonik/utilities@46.1.0

## 46.0.1

### Patch Changes

- [`a478df5`](https://github.com/gajus/slonik/commit/a478df56482e9f9ee6adc6489d101259c91fa89d) Thanks [@gajus](https://github.com/gajus)! - update lock file

- Updated dependencies [[`a478df5`](https://github.com/gajus/slonik/commit/a478df56482e9f9ee6adc6489d101259c91fa89d)]:
  - @slonik/driver@46.0.1
  - @slonik/errors@46.0.1
  - @slonik/pg-driver@46.0.1
  - @slonik/sql-tag@46.0.1
  - @slonik/utilities@46.0.1

## 46.0.0

### Major Changes

- [#633](https://github.com/gajus/slonik/pull/633) [`c415b16`](https://github.com/gajus/slonik/commit/c415b16616871073fa0aa11a4965e2ba86db60a0) Thanks [@mikeroelens](https://github.com/mikeroelens)! - fix: close all connections in pool.end(). Previously a subset idleConnections would hang until idleTimeout was reached

### Patch Changes

- [#632](https://github.com/gajus/slonik/pull/632) [`48263cd`](https://github.com/gajus/slonik/commit/48263cd4845aa89539bd7004ae195d1a968bbeb1) Thanks [@yamnigh](https://github.com/yamnigh)! - Fix: release pending pool connections on error

- Updated dependencies []:
  - @slonik/driver@46.0.0
  - @slonik/errors@46.0.0
  - @slonik/pg-driver@46.0.0
  - @slonik/sql-tag@46.0.0
  - @slonik/utilities@46.0.0

## 45.6.0

### Minor Changes

- [#617](https://github.com/gajus/slonik/pull/617) [`2968b32`](https://github.com/gajus/slonik/commit/2968b32bec2e9bd8f2f757dd830a730824bf0e47) Thanks [@gajus](https://github.com/gajus)! - utilize extended query mode

### Patch Changes

- Updated dependencies [[`2968b32`](https://github.com/gajus/slonik/commit/2968b32bec2e9bd8f2f757dd830a730824bf0e47)]:
  - @slonik/pg-driver@45.6.0
  - @slonik/driver@45.6.0
  - @slonik/errors@45.6.0
  - @slonik/sql-tag@45.6.0
  - @slonik/utilities@45.6.0

## 45.5.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@45.5.0
  - @slonik/errors@45.5.0
  - @slonik/pg-driver@45.5.0
  - @slonik/sql-tag@45.5.0
  - @slonik/utilities@45.5.0

## 45.4.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@45.4.1
  - @slonik/errors@45.4.1
  - @slonik/pg-driver@45.4.1
  - @slonik/sql-tag@45.4.1
  - @slonik/utilities@45.4.1

## 45.4.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@45.4.0
  - @slonik/errors@45.4.0
  - @slonik/pg-driver@45.4.0
  - @slonik/sql-tag@45.4.0
  - @slonik/utilities@45.4.0

## 45.3.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@45.3.0
  - @slonik/errors@45.3.0
  - @slonik/pg-driver@45.3.0
  - @slonik/sql-tag@45.3.0
  - @slonik/utilities@45.3.0

## 45.2.1

### Patch Changes

- Updated dependencies [[`0378001`](https://github.com/gajus/slonik/commit/0378001b3de22b749348ce40cdea1ce75c423b30)]:
  - @slonik/sql-tag@45.2.1
  - @slonik/driver@45.2.1
  - @slonik/errors@45.2.1
  - @slonik/pg-driver@45.2.1
  - @slonik/utilities@45.2.1

## 45.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@45.2.0
  - @slonik/errors@45.2.0
  - @slonik/pg-driver@45.2.0
  - @slonik/sql-tag@45.2.0
  - @slonik/utilities@45.2.0

## 45.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@45.1.0
  - @slonik/errors@45.1.0
  - @slonik/pg-driver@45.1.0
  - @slonik/sql-tag@45.1.0
  - @slonik/utilities@45.1.0

## 45.0.0

### Minor Changes

- [`5525659`](https://github.com/gajus/slonik/commit/552565961fa65e9951e363a2388538713388c5b5) Thanks [@gajus](https://github.com/gajus)! - \* fixes TypeScript error due to clashing "cause" property in Error object (#567)
  - protects against unsafe invocation of sql.fragment (#602)
  - correct manyFirst example in README (#600)

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@45.0.0
  - @slonik/errors@45.0.0
  - @slonik/pg-driver@45.0.0
  - @slonik/sql-tag@45.0.0
  - @slonik/utilities@45.0.0

## 44.0.0

### Major Changes

- [`96db9f0`](https://github.com/gajus/slonik/commit/96db9f08faefb0e7da0cc0d817d9e8fae361e590) Thanks [@gajus](https://github.com/gajus)! - Convert token types to symbols to ensures that SQL tokens cannot be injected from outside of the codebase, e.g. through JSON.

  Thanks to @alxndrsn for reporting the issue and suggesting patch (https://github.com/gajus/slonik/pull/595).

  Thanks to @danielrearden for suggesting a viable patch.

### Patch Changes

- Updated dependencies [[`96db9f0`](https://github.com/gajus/slonik/commit/96db9f08faefb0e7da0cc0d817d9e8fae361e590)]:
  - @slonik/sql-tag@44.0.0
  - @slonik/pg-driver@44.0.0
  - @slonik/driver@44.0.0
  - @slonik/errors@44.0.0
  - @slonik/utilities@44.0.0

## 43.0.8

### Patch Changes

- [`30f1dc4`](https://github.com/gajus/slonik/commit/30f1dc4469fe6065f90651c2e1c501d5374358c7) Thanks [@gajus](https://github.com/gajus)! - remove exports

- Updated dependencies [[`30f1dc4`](https://github.com/gajus/slonik/commit/30f1dc4469fe6065f90651c2e1c501d5374358c7)]:
  - @slonik/driver@43.0.8
  - @slonik/errors@43.0.8
  - @slonik/pg-driver@43.0.8
  - @slonik/sql-tag@43.0.8
  - @slonik/utilities@43.0.8

## 43.0.7

### Patch Changes

- [`dba5be1`](https://github.com/gajus/slonik/commit/dba5be1b34868059c3f64a8dc44e48703625a3b9) Thanks [@gajus](https://github.com/gajus)! - corrects exports; adds more logging about pool state

- Updated dependencies [[`dba5be1`](https://github.com/gajus/slonik/commit/dba5be1b34868059c3f64a8dc44e48703625a3b9)]:
  - @slonik/driver@43.0.7
  - @slonik/errors@43.0.7
  - @slonik/pg-driver@43.0.7
  - @slonik/sql-tag@43.0.7
  - @slonik/utilities@43.0.7

## 43.0.6

### Patch Changes

- [#591](https://github.com/gajus/slonik/pull/591) [`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8) Thanks [@gajus](https://github.com/gajus)! - split driver into a separate package

- [#591](https://github.com/gajus/slonik/pull/591) [`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8) Thanks [@gajus](https://github.com/gajus)! - add slonik-interceptor-query-cache to monorepo

- Updated dependencies [[`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8), [`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8)]:
  - @slonik/pg-driver@43.0.6
  - @slonik/utilities@43.0.6
  - @slonik/sql-tag@43.0.6
  - @slonik/driver@43.0.6
  - @slonik/errors@43.0.6

## 43.0.5

### Patch Changes

- [`d1958fd`](https://github.com/gajus/slonik/commit/d1958fd6acfcd48cc4148811106b63daf28b52a8) Thanks [@gajus](https://github.com/gajus)! - log how long it took to acquire a connection

- Updated dependencies [[`d1958fd`](https://github.com/gajus/slonik/commit/d1958fd6acfcd48cc4148811106b63daf28b52a8)]:
  - @slonik/errors@43.0.5
  - @slonik/sql-tag@43.0.5

## 43.0.4

### Patch Changes

- [`d0d9a82`](https://github.com/gajus/slonik/commit/d0d9a82dee0980c4768d74e90e20491ada126816) Thanks [@gajus](https://github.com/gajus)! - use $slonik\_ bindings

- Updated dependencies [[`d0d9a82`](https://github.com/gajus/slonik/commit/d0d9a82dee0980c4768d74e90e20491ada126816)]:
  - @slonik/errors@43.0.4
  - @slonik/sql-tag@43.0.4

## 43.0.3

### Patch Changes

- [`c9e261d`](https://github.com/gajus/slonik/commit/c9e261d8af6490ad84b450b6e4b598f662d92203) Thanks [@gajus](https://github.com/gajus)! - log when connection pool is full

- [`0f072df`](https://github.com/gajus/slonik/commit/0f072df5f3796fc2571c0e5e81405a36000ab9ec) Thanks [@gajus](https://github.com/gajus)! - drop ambiguous SqlFragment member

- Updated dependencies [[`0f072df`](https://github.com/gajus/slonik/commit/0f072df5f3796fc2571c0e5e81405a36000ab9ec)]:
  - @slonik/sql-tag@43.0.3
  - @slonik/errors@43.0.3

## 43.0.2

### Patch Changes

- Updated dependencies [[`a28e8ac`](https://github.com/gajus/slonik/commit/a28e8ac7325e24b2c27c05f22b597dbd1898049b)]:
  - @slonik/sql-tag@43.0.2
  - @slonik/errors@43.0.2

## 43.0.1

### Patch Changes

- [`146a301`](https://github.com/gajus/slonik/commit/146a3011b6b9cbd1a3a5dbc7ce3a13d9cc6bb2ae) Thanks [@gajus](https://github.com/gajus)! - add missing type exports

- Updated dependencies [[`146a301`](https://github.com/gajus/slonik/commit/146a3011b6b9cbd1a3a5dbc7ce3a13d9cc6bb2ae)]:
  - @slonik/errors@43.0.1
  - @slonik/sql-tag@43.0.1

## 43.0.0

### Minor Changes

- [`8c58884`](https://github.com/gajus/slonik/commit/8c588849338dbc626d661a04af9f162a791f3e31) Thanks [@gajus](https://github.com/gajus)! - force version bump

### Patch Changes

- [`cb257c5`](https://github.com/gajus/slonik/commit/cb257c55a72ce82364ce1e3bf787e4cc2a517989) Thanks [@gajus](https://github.com/gajus)! - correct createSqlTokenSqlFragment export

- Updated dependencies [[`cb257c5`](https://github.com/gajus/slonik/commit/cb257c55a72ce82364ce1e3bf787e4cc2a517989), [`8c58884`](https://github.com/gajus/slonik/commit/8c588849338dbc626d661a04af9f162a791f3e31)]:
  - @slonik/errors@43.0.0
  - @slonik/sql-tag@43.0.0

## 42.0.0

### Minor Changes

- [`fb83bd9`](https://github.com/gajus/slonik/commit/fb83bd900b85b5e672db49694a8171b9296c252c) Thanks [@gajus](https://github.com/gajus)! - force update version

### Patch Changes

- Updated dependencies [[`fb83bd9`](https://github.com/gajus/slonik/commit/fb83bd900b85b5e672db49694a8171b9296c252c)]:
  - @slonik/sql-tag@41.3.0
  - @slonik/errors@41.3.0

## 40.2.5

### Patch Changes

- [`ef802a9`](https://github.com/gajus/slonik/commit/ef802a91be2bc6e69b077c544cc7f9e5a2687433) Thanks [@gajus](https://github.com/gajus)! - force patch bump

- Updated dependencies [[`ef802a9`](https://github.com/gajus/slonik/commit/ef802a91be2bc6e69b077c544cc7f9e5a2687433)]:
  - @slonik/errors@40.2.5
  - @slonik/sql-tag@40.2.5

## 40.2.4

### Patch Changes

- [`c1064fc`](https://github.com/gajus/slonik/commit/c1064fc3f21f839effc1687737942332a7c05b0d) Thanks [@gajus](https://github.com/gajus)! - update access

- Updated dependencies [[`c1064fc`](https://github.com/gajus/slonik/commit/c1064fc3f21f839effc1687737942332a7c05b0d)]:
  - @slonik/errors@40.2.4
  - @slonik/sql-tag@40.2.4

## 40.2.3

### Patch Changes

- [#577](https://github.com/gajus/slonik/pull/577) [`4007ab7`](https://github.com/gajus/slonik/commit/4007ab7e07d5b71e8f41e145584979fa36885275) Thanks [@gajus](https://github.com/gajus)! - abstract packages using internal modules

- [#579](https://github.com/gajus/slonik/pull/579) [`2779fd1`](https://github.com/gajus/slonik/commit/2779fd15ddae35b9830f4c156648e444cd793f13) Thanks [@gajus](https://github.com/gajus)! - add slonik-sql-tag-raw

- Updated dependencies [[`4007ab7`](https://github.com/gajus/slonik/commit/4007ab7e07d5b71e8f41e145584979fa36885275), [`2779fd1`](https://github.com/gajus/slonik/commit/2779fd15ddae35b9830f4c156648e444cd793f13)]:
  - @slonik/sql-tag@40.2.3
  - @slonik/errors@40.2.3

## 40.2.2

### Patch Changes

- [`caf2b5e`](https://github.com/gajus/slonik/commit/caf2b5e7b03d2cf1bfe76201cde1e44c15589601) Thanks [@gajus](https://github.com/gajus)! - Add README.md

## 0.0.0

### Patch Changes

- [#572](https://github.com/gajus/slonik/pull/572) [`d69a83d`](https://github.com/gajus/slonik/commit/d69a83d379dfa5ac68226717dfcbe617bbd041f1) Thanks [@gajus](https://github.com/gajus)! - migrate from semantic-release to changeset
