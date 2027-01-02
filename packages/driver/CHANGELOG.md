# @slonik/driver

## 49.19.2

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.19.2
  - @slonik/utilities@49.19.2

## 49.19.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.19.1
  - @slonik/utilities@49.19.1

## 49.19.0

### Minor Changes

- [#857](https://github.com/gajus/slonik/pull/857) [`febd65f`](https://github.com/gajus/slonik/commit/febd65fcc2234c4ba4be891f303ed8cf3b7b1d91) Thanks [@gajus](https://github.com/gajus)! - add `settings` option to every query method, which changes memory and planner settings of the database for that query, e.g. `pool.any(query, { settings: { work_mem: "256MB" } })`. Supported settings are `hash_mem_multiplier`, `jit`, `maintenance_work_mem`, `max_parallel_workers_per_gather`, `random_page_cost` and `work_mem`.

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.19.0
  - @slonik/utilities@49.19.0

## 49.18.3

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.18.3
  - @slonik/utilities@49.18.3

## 49.18.2

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.18.2
  - @slonik/utilities@49.18.2

## 49.18.1

### Patch Changes

- Updated dependencies [[`9849156`](https://github.com/gajus/slonik/commit/98491565c0e88988e5dfdadd4570a4fd6668eca6)]:
  - @slonik/utilities@49.18.1
  - @slonik/types@49.18.1

## 49.18.0

### Patch Changes

- Updated dependencies [[`8c649de`](https://github.com/gajus/slonik/commit/8c649de150afbc8b1b8932be267a11be60c005c8), [`bd55710`](https://github.com/gajus/slonik/commit/bd5571059544f7851cc1be2b13b3c11b6138ca0e)]:
  - @slonik/types@49.18.0
  - @slonik/utilities@49.18.0

## 49.17.2

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.17.2
  - @slonik/utilities@49.17.2

## 49.17.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.17.1
  - @slonik/utilities@49.17.1

## 49.17.0

### Minor Changes

- [#838](https://github.com/gajus/slonik/pull/838) [`5904c7a`](https://github.com/gajus/slonik/commit/5904c7a9a2cd26ed53675d63c0e04dc51c4b7442) Thanks [@gajus](https://github.com/gajus)! - add `signal` and `statementTimeout` options to every query method, e.g. `pool.any(query, { signal: request.signal, statementTimeout: 600_000 })`. `statementTimeout` overrides the timeout of the pool for that query, and `socketTimeout` allows for it. `signal` cancels the query when it is aborted: a query that waits for a connection is not sent to the database, and the server is asked to cancel a query that is running. The query fails with `StatementCancelledError`, whose `code` is now `57014` even if it was not raised by the database, and its connection remains usable.

### Patch Changes

- [#838](https://github.com/gajus/slonik/pull/838) [`c2ce4c8`](https://github.com/gajus/slonik/commit/c2ce4c8a175d41ec6ca0a5e010aba13e0ccaf1c8) Thanks [@gajus](https://github.com/gajus)! - fix: a query that uses the connection of a transaction either runs inside of the transaction or does not run at all. Queries of a connection wait for each other, but the statements that start and end a transaction did not wait for them, e.g. if one of the queries in `Promise.all` failed, then the queries that followed it could run after `ROLLBACK`, i.e. they were saved even though the transaction was rolled back. The same applied to nested transactions and to transactions that are retried. The queries that have not started when a transaction ends are now rejected with `UnexpectedStateError`. If the handler of a transaction returns before its queries end (e.g. because of a missing `await`), then the transaction now waits for them, and it is rolled back if any of them fails; it used to fail with "Expected `activeQueryPromise` to be set.", or to save only some of the queries.

- Updated dependencies []:
  - @slonik/types@49.17.0
  - @slonik/utilities@49.17.0

## 49.16.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.16.1
  - @slonik/utilities@49.16.1

## 49.16.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.16.0
  - @slonik/utilities@49.16.0

## 49.15.0

### Minor Changes

- [`e905699`](https://github.com/gajus/slonik/commit/e905699d5a5546bf6b622141f92be85c967b5ec2) Thanks [@gajus](https://github.com/gajus)! - add `socketTimeout` configuration, which closes a connection if the server does not send any data for that long while a query is in progress, e.g. because a proxy stopped forwarding traffic without closing the connection. The query fails with `SocketTimeoutError` and the pool replaces the connection. The timeout restarts whenever data arrives, so queries and streams that keep returning rows are not closed, and it does not apply while a connection is idle (in the pool, or held between queries) or while a stream waits for its consumer. It is disabled by default.

### Patch Changes

- [`e905699`](https://github.com/gajus/slonik/commit/e905699d5a5546bf6b622141f92be85c967b5ec2) Thanks [@gajus](https://github.com/gajus)! - fix: a connection that fails while it is reset after release (e.g. while it runs `DISCARD ALL`) is destroyed right away, instead of once `gracefulTerminationTimeout` elapses.

- Updated dependencies []:
  - @slonik/types@49.15.0
  - @slonik/utilities@49.15.0

## 49.14.0

### Minor Changes

- [`8eb25b2`](https://github.com/gajus/slonik/commit/8eb25b2919d02ba7619eede1d5592fe29cf81674) Thanks [@gajus](https://github.com/gajus)! - fix: the type of `QueryResult.command` (and of `DriverCommand`) now includes every command that Postgres reports, e.g. `MERGE`, `SET` and `CREATE` (for `CREATE TABLE`), not only `COPY`, `DELETE`, `INSERT`, `SELECT` and `UPDATE`. The command is `null` if the query has no statement (e.g. it consists only of a comment), which was already the case at runtime. Code that handles the commands exhaustively, or that uses the command without checking for `null`, may need to be updated.

### Patch Changes

- [`777d254`](https://github.com/gajus/slonik/commit/777d254577d499da6438f3bd2d3d3601eb949ae7) Thanks [@gajus](https://github.com/gajus)! - fix: the connections that the pool keeps open for `minPoolSize` are no longer closed and replaced after `idleTimeout`. Besides the pool, the driver closed every connection `idleTimeout` after it was released, regardless of `minPoolSize`, so the pool kept opening new connections to replace them. Now only the pool closes idle connections, and it keeps `minPoolSize` connections open.

- Updated dependencies []:
  - @slonik/types@49.14.0
  - @slonik/utilities@49.14.0

## 49.13.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.13.0
  - @slonik/utilities@49.13.0

## 49.12.0

### Minor Changes

- [#824](https://github.com/gajus/slonik/pull/824) [`3fb9109`](https://github.com/gajus/slonik/commit/3fb9109ae59f8d3d9cebc8ae833145d47392b437) Thanks [@gajus](https://github.com/gajus)! - add `typeParsers` option to `createSqlTag`: queries created by the tag override the pool's type parsers for the types they name, e.g. `createSqlTag({ typeParsers: [{ name: "numeric", parse: (value) => value }] })`. `slonik-interceptor-query-cache` does not cache queries that override type parsers.

### Patch Changes

- Updated dependencies [[`3fb9109`](https://github.com/gajus/slonik/commit/3fb9109ae59f8d3d9cebc8ae833145d47392b437)]:
  - @slonik/types@49.12.0
  - @slonik/utilities@49.12.0

## 49.11.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.11.0
  - @slonik/utilities@49.11.0

## 49.10.10

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.10.10
  - @slonik/utilities@49.10.10

## 49.10.9

### Patch Changes

- [`de20433`](https://github.com/gajus/slonik/commit/de20433bc2b21a8f3a0320408ac1e80f7be29a12) Thanks [@gajus](https://github.com/gajus)! - Update `roarr` to `^7.21.7`

- Updated dependencies []:
  - @slonik/types@49.10.9
  - @slonik/utilities@49.10.9

## 49.10.8

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.10.8
  - @slonik/utilities@49.10.8

## 49.10.7

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.10.7
  - @slonik/utilities@49.10.7

## 49.10.6

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.10.6
  - @slonik/utilities@49.10.6

## 49.10.5

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.10.5
  - @slonik/utilities@49.10.5

## 49.10.4

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.10.4
  - @slonik/utilities@49.10.4

## 49.10.3

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.10.3
  - @slonik/utilities@49.10.3

## 49.10.2

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.10.2
  - @slonik/utilities@49.10.2

## 49.10.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.10.1
  - @slonik/utilities@49.10.1

## 49.10.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.10.0
  - @slonik/utilities@49.10.0

## 49.9.0

### Minor Changes

- [`1329b45`](https://github.com/gajus/slonik/commit/1329b4569b5249b26fea78467c7277b3ce383a7e) Thanks [@gajus](https://github.com/gajus)! - Add `maxPoolSize` and `minPoolSize` configuration options

  `maximumPoolSize` and `minimumPoolSize` have been renamed to `maxPoolSize` and `minPoolSize`. The original options continue to work but are now deprecated and will be removed in a future major release. When both a new and a deprecated option are provided, the new option takes precedence.

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.9.0
  - @slonik/utilities@49.9.0

## 49.8.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.8.0
  - @slonik/utilities@49.8.0

## 49.7.0

### Patch Changes

- Updated dependencies [[`4a18a70`](https://github.com/gajus/slonik/commit/4a18a70934bc4b328d7a2e321397b13f098fd5e3)]:
  - @slonik/types@49.7.0
  - @slonik/utilities@49.7.0

## 49.6.0

### Patch Changes

- Updated dependencies [[`7bb0a65`](https://github.com/gajus/slonik/commit/7bb0a655eec886c4463cbe20bc4d922b80651292)]:
  - @slonik/types@49.6.0
  - @slonik/utilities@49.6.0

## 49.5.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.5.0
  - @slonik/utilities@49.5.0

## 49.4.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.4.0
  - @slonik/utilities@49.4.0

## 49.3.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.3.0
  - @slonik/utilities@49.3.0

## 49.2.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.2.1
  - @slonik/utilities@49.2.1

## 49.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.2.0
  - @slonik/utilities@49.2.0

## 49.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.1.0
  - @slonik/utilities@49.1.0

## 49.0.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.0.1
  - @slonik/utilities@49.0.1

## 49.0.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@49.0.0
  - @slonik/utilities@49.0.0

## 48.19.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.19.0
  - @slonik/utilities@48.19.0

## 48.18.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.18.0
  - @slonik/utilities@48.18.0

## 48.17.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.17.0
  - @slonik/utilities@48.17.0

## 48.16.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.16.0
  - @slonik/utilities@48.16.0

## 48.15.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.15.0
  - @slonik/utilities@48.15.0

## 48.14.4

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.14.4
  - @slonik/utilities@48.14.4

## 48.14.3

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.14.3
  - @slonik/utilities@48.14.3

## 48.14.2

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.14.2
  - @slonik/utilities@48.14.2

## 48.14.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.14.1
  - @slonik/utilities@48.14.1

## 48.14.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.14.0
  - @slonik/utilities@48.14.0

## 48.13.2

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.13.2
  - @slonik/utilities@48.13.2

## 48.13.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.13.1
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

- Updated dependencies []:
  - @slonik/types@48.13.0
  - @slonik/utilities@48.13.0

## 48.12.3

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.12.3
  - @slonik/utilities@48.12.3

## 48.12.2

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.12.2
  - @slonik/utilities@48.12.2

## 48.12.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.12.1
  - @slonik/utilities@48.12.1

## 48.12.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.12.0
  - @slonik/utilities@48.12.0

## 48.11.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.11.0
  - @slonik/utilities@48.11.0

## 48.10.3

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.10.3
  - @slonik/utilities@48.10.3

## 48.10.2

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.10.2
  - @slonik/utilities@48.10.2

## 48.10.1

### Patch Changes

- [#753](https://github.com/gajus/slonik/pull/753) [`1f68743`](https://github.com/gajus/slonik/commit/1f68743aea6303dd4cfedab831f9b68c4423acc2) Thanks [@Weldawadyathink](https://github.com/Weldawadyathink)! - Improve support for runtimes without setTimeout().unref() (Cloudflare Workers)

- Updated dependencies []:
  - @slonik/types@48.10.1
  - @slonik/utilities@48.10.1

## 48.10.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.10.0
  - @slonik/utilities@48.10.0

## 48.9.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.9.0
  - @slonik/utilities@48.9.0

## 48.8.12

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.8.12
  - @slonik/utilities@48.8.12

## 48.8.11

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.8.11
  - @slonik/utilities@48.8.11

## 48.8.10

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.8.10
  - @slonik/utilities@48.8.10

## 48.8.9

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.8.9
  - @slonik/utilities@48.8.9

## 48.8.8

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.8.8
  - @slonik/utilities@48.8.8

## 48.8.7

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.8.7
  - @slonik/utilities@48.8.7

## 48.8.6

### Patch Changes

- [`84bf1d2`](https://github.com/gajus/slonik/commit/84bf1d23ec6700284013435c0d315cc908c3b8fa) Thanks [@gajus](https://github.com/gajus)! - handle minor memory leak

- Updated dependencies []:
  - @slonik/types@48.8.6
  - @slonik/utilities@48.8.6

## 48.8.5

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.8.5
  - @slonik/utilities@48.8.5

## 48.8.4

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.8.4
  - @slonik/utilities@48.8.4

## 48.8.3

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.8.3
  - @slonik/utilities@48.8.3

## 48.8.2

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.8.2
  - @slonik/utilities@48.8.2

## 48.8.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.8.1
  - @slonik/utilities@48.8.1

## 48.8.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.8.0
  - @slonik/utilities@48.8.0

## 48.7.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.7.1
  - @slonik/utilities@48.7.1

## 48.7.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.7.0
  - @slonik/utilities@48.7.0

## 48.6.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.6.0
  - @slonik/utilities@48.6.0

## 48.5.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.5.0
  - @slonik/utilities@48.5.0

## 48.4.2

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.4.2
  - @slonik/utilities@48.4.2

## 48.4.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.4.1
  - @slonik/utilities@48.4.1

## 48.4.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.4.0
  - @slonik/utilities@48.4.0

## 48.3.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.3.0
  - @slonik/utilities@48.3.0

## 48.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.2.0
  - @slonik/utilities@48.2.0

## 48.1.2

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.1.2
  - @slonik/utilities@48.1.2

## 48.1.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.1.1
  - @slonik/utilities@48.1.1

## 48.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@48.1.0
  - @slonik/utilities@48.1.0

## 48.0.0

### Major Changes

- [#692](https://github.com/gajus/slonik/pull/692) [`31db3aa`](https://github.com/gajus/slonik/commit/31db3aa0f0f64cd2fadfc854815d2c0e346b75be) Thanks [@gajus](https://github.com/gajus)! - migrate to esm

### Patch Changes

- Updated dependencies [[`31db3aa`](https://github.com/gajus/slonik/commit/31db3aa0f0f64cd2fadfc854815d2c0e346b75be)]:
  - @slonik/utilities@48.0.0
  - @slonik/types@48.0.0

## 47.3.2

### Patch Changes

- Updated dependencies []:
  - @slonik/types@47.3.2
  - @slonik/utilities@47.3.2

## 47.3.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@47.3.1
  - @slonik/utilities@47.3.1

## 47.3.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@47.3.0
  - @slonik/utilities@47.3.0

## 47.2.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@47.2.1
  - @slonik/utilities@47.2.1

## 47.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@47.2.0
  - @slonik/utilities@47.2.0

## 47.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@47.1.0
  - @slonik/utilities@47.1.0

## 47.0.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@47.0.1
  - @slonik/utilities@47.0.1

## 47.0.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@47.0.0
  - @slonik/utilities@47.0.0

## 46.8.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@46.8.0
  - @slonik/utilities@46.8.0

## 46.7.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@46.7.0
  - @slonik/utilities@46.7.0

## 46.6.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@46.6.1
  - @slonik/utilities@46.6.1

## 46.6.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@46.6.0
  - @slonik/utilities@46.6.0

## 46.5.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@46.5.0
  - @slonik/utilities@46.5.0

## 46.4.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@46.4.0
  - @slonik/utilities@46.4.0

## 46.3.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@46.3.0
  - @slonik/utilities@46.3.0

## 46.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@46.2.0
  - @slonik/utilities@46.2.0

## 46.1.0

### Minor Changes

- [#639](https://github.com/gajus/slonik/pull/639) [`97924d6`](https://github.com/gajus/slonik/commit/97924d663c8f948c70dc3f3a3248000e298627d7) Thanks [@gajus](https://github.com/gajus)! - add minimumPoolSize option

### Patch Changes

- Updated dependencies []:
  - @slonik/types@46.1.0
  - @slonik/utilities@46.1.0

## 46.0.1

### Patch Changes

- [`a478df5`](https://github.com/gajus/slonik/commit/a478df56482e9f9ee6adc6489d101259c91fa89d) Thanks [@gajus](https://github.com/gajus)! - update lock file

- Updated dependencies [[`a478df5`](https://github.com/gajus/slonik/commit/a478df56482e9f9ee6adc6489d101259c91fa89d)]:
  - @slonik/types@46.0.1
  - @slonik/utilities@46.0.1

## 46.0.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@46.0.0
  - @slonik/utilities@46.0.0

## 45.6.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@45.6.0
  - @slonik/utilities@45.6.0

## 45.5.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@45.5.0
  - @slonik/utilities@45.5.0

## 45.4.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@45.4.1
  - @slonik/utilities@45.4.1

## 45.4.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@45.4.0
  - @slonik/utilities@45.4.0

## 45.3.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@45.3.0
  - @slonik/utilities@45.3.0

## 45.2.1

### Patch Changes

- Updated dependencies []:
  - @slonik/types@45.2.1
  - @slonik/utilities@45.2.1

## 45.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@45.2.0
  - @slonik/utilities@45.2.0

## 45.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@45.1.0
  - @slonik/utilities@45.1.0

## 45.0.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@45.0.0
  - @slonik/utilities@45.0.0

## 44.0.0

### Patch Changes

- Updated dependencies []:
  - @slonik/types@44.0.0
  - @slonik/utilities@44.0.0

## 43.0.8

### Patch Changes

- [`30f1dc4`](https://github.com/gajus/slonik/commit/30f1dc4469fe6065f90651c2e1c501d5374358c7) Thanks [@gajus](https://github.com/gajus)! - remove exports

- Updated dependencies [[`30f1dc4`](https://github.com/gajus/slonik/commit/30f1dc4469fe6065f90651c2e1c501d5374358c7)]:
  - @slonik/types@43.0.8
  - @slonik/utilities@43.0.8

## 43.0.7

### Patch Changes

- [`dba5be1`](https://github.com/gajus/slonik/commit/dba5be1b34868059c3f64a8dc44e48703625a3b9) Thanks [@gajus](https://github.com/gajus)! - corrects exports; adds more logging about pool state

- Updated dependencies [[`dba5be1`](https://github.com/gajus/slonik/commit/dba5be1b34868059c3f64a8dc44e48703625a3b9)]:
  - @slonik/types@43.0.7
  - @slonik/utilities@43.0.7

## 43.0.6

### Patch Changes

- [#591](https://github.com/gajus/slonik/pull/591) [`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8) Thanks [@gajus](https://github.com/gajus)! - split driver into a separate package

- [#591](https://github.com/gajus/slonik/pull/591) [`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8) Thanks [@gajus](https://github.com/gajus)! - add slonik-interceptor-query-cache to monorepo

- Updated dependencies [[`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8), [`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8)]:
  - @slonik/utilities@43.0.6
  - @slonik/types@43.0.6
