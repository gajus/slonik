# @slonik/pg-driver

## 49.19.2

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.19.2
  - @slonik/errors@49.19.2
  - @slonik/sql-tag@49.19.2
  - @slonik/types@49.19.2
  - @slonik/utilities@49.19.2

## 49.19.1

### Patch Changes

- Updated dependencies [[`986d9fe`](https://github.com/gajus/slonik/commit/986d9fe93b53531c6adeb490800681a4d137b422)]:
  - @slonik/sql-tag@49.19.1
  - @slonik/driver@49.19.1
  - @slonik/errors@49.19.1
  - @slonik/types@49.19.1
  - @slonik/utilities@49.19.1

## 49.19.0

### Minor Changes

- [#857](https://github.com/gajus/slonik/pull/857) [`febd65f`](https://github.com/gajus/slonik/commit/febd65fcc2234c4ba4be891f303ed8cf3b7b1d91) Thanks [@gajus](https://github.com/gajus)! - add `settings` option to every query method, which changes memory and planner settings of the database for that query, e.g. `pool.any(query, { settings: { work_mem: "256MB" } })`. Supported settings are `hash_mem_multiplier`, `jit`, `maintenance_work_mem`, `max_parallel_workers_per_gather`, `random_page_cost` and `work_mem`.

### Patch Changes

- Updated dependencies [[`febd65f`](https://github.com/gajus/slonik/commit/febd65fcc2234c4ba4be891f303ed8cf3b7b1d91)]:
  - @slonik/driver@49.19.0
  - @slonik/errors@49.19.0
  - @slonik/sql-tag@49.19.0
  - @slonik/types@49.19.0
  - @slonik/utilities@49.19.0

## 49.18.3

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.18.3
  - @slonik/errors@49.18.3
  - @slonik/sql-tag@49.18.3
  - @slonik/types@49.18.3
  - @slonik/utilities@49.18.3

## 49.18.2

### Patch Changes

- [#851](https://github.com/gajus/slonik/pull/851) [`0e8fa86`](https://github.com/gajus/slonik/commit/0e8fa86120677b111b2ca6c13d3dea6b2c2b72af) Thanks [@gajus](https://github.com/gajus)! - fix: a type parser that throws no longer crashes the process when it parses the rows of a stream. The stream fails with the error, as other queries do.

- Updated dependencies []:
  - @slonik/driver@49.18.2
  - @slonik/errors@49.18.2
  - @slonik/sql-tag@49.18.2
  - @slonik/types@49.18.2
  - @slonik/utilities@49.18.2

## 49.18.1

### Patch Changes

- [#848](https://github.com/gajus/slonik/pull/848) [`cbce1f4`](https://github.com/gajus/slonik/commit/cbce1f4bceb7877d6763abd5b6f9e1af24cc4380) Thanks [@BackendCat](https://github.com/BackendCat)! - fix: type parsers no longer receive the `NULL` elements and the nested arrays of an array. `ARRAY[1.5, NULL]::numeric[]` is `[1.5, null]` instead of `[1.5, NaN]`, and multidimensional arrays keep their dimensions.

- Updated dependencies [[`9849156`](https://github.com/gajus/slonik/commit/98491565c0e88988e5dfdadd4570a4fd6668eca6), [`f6dc4fb`](https://github.com/gajus/slonik/commit/f6dc4fb31e005f9ab31930b9f66f990c27661ccb)]:
  - @slonik/utilities@49.18.1
  - @slonik/sql-tag@49.18.1
  - @slonik/driver@49.18.1
  - @slonik/errors@49.18.1
  - @slonik/types@49.18.1

## 49.18.0

### Minor Changes

- [`bd55710`](https://github.com/gajus/slonik/commit/bd5571059544f7851cc1be2b13b3c11b6138ca0e) Thanks [@gajus](https://github.com/gajus)! - accept `sslmode=verify-full` in the connection URI, e.g. `postgres://user@db.example.com/app?sslmode=verify-full`. It is equivalent to `sslmode=require`, which already verifies the certificate of the server, including its host name. Previously, a connection URI with this mode was rejected with a `ZodError`.

### Patch Changes

- [`4acb150`](https://github.com/gajus/slonik/commit/4acb150ebef20ee402f3417a1377a8044e374db4) Thanks [@gajus](https://github.com/gajus)! - add `@types/pg` as a dependency. Without it, TypeScript did not know the type of the `DatabaseError` that `@slonik/pg-driver` exports, e.g. `if (error.cause instanceof DatabaseError) console.log(error.cause.code)` failed with "Property 'code' does not exist on type 'Error'", unless the project had `@types/pg` installed.

- Updated dependencies [[`8c649de`](https://github.com/gajus/slonik/commit/8c649de150afbc8b1b8932be267a11be60c005c8), [`bd55710`](https://github.com/gajus/slonik/commit/bd5571059544f7851cc1be2b13b3c11b6138ca0e)]:
  - @slonik/errors@49.18.0
  - @slonik/sql-tag@49.18.0
  - @slonik/types@49.18.0
  - @slonik/utilities@49.18.0
  - @slonik/driver@49.18.0

## 49.17.2

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.17.2
  - @slonik/errors@49.17.2
  - @slonik/sql-tag@49.17.2
  - @slonik/types@49.17.2
  - @slonik/utilities@49.17.2

## 49.17.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.17.1
  - @slonik/errors@49.17.1
  - @slonik/sql-tag@49.17.1
  - @slonik/types@49.17.1
  - @slonik/utilities@49.17.1

## 49.17.0

### Minor Changes

- [#838](https://github.com/gajus/slonik/pull/838) [`77ea114`](https://github.com/gajus/slonik/commit/77ea114b7b8c08f62cc9b88371c152632bd2b374) Thanks [@gajus](https://github.com/gajus)! - fix: errors identify the query that failed and the code that ran it. Every `SlonikError` now has the `name` of its class, the `sql` of the query (without the bound values) and the PostgreSQL error `code`, and its `stack` includes the code that ran the query, which Slonik's own functions used to push out of the stack trace. The same applies to the stack traces captured by `captureStackTrace`. PostgreSQL errors that do not have a dedicated class (e.g. a column that does not exist, or `RAISE EXCEPTION`) are now thrown as `DatabaseError` instead of the error of `pg`, i.e. they are also emitted by the `error` event of the pool; properties that are specific to `pg` are available under `cause`. A query that is in progress when the connection is reset now always fails with `BackendTerminatedUnexpectedlyError`; queries without values used to fail with `read ECONNRESET`. Transactions that fail with `TupleMovedToAnotherPartitionError` are now retried, as documented.

- [#838](https://github.com/gajus/slonik/pull/838) [`5904c7a`](https://github.com/gajus/slonik/commit/5904c7a9a2cd26ed53675d63c0e04dc51c4b7442) Thanks [@gajus](https://github.com/gajus)! - add `signal` and `statementTimeout` options to every query method, e.g. `pool.any(query, { signal: request.signal, statementTimeout: 600_000 })`. `statementTimeout` overrides the timeout of the pool for that query, and `socketTimeout` allows for it. `signal` cancels the query when it is aborted: a query that waits for a connection is not sent to the database, and the server is asked to cancel a query that is running. The query fails with `StatementCancelledError`, whose `code` is now `57014` even if it was not raised by the database, and its connection remains usable.

### Patch Changes

- Updated dependencies [[`77ea114`](https://github.com/gajus/slonik/commit/77ea114b7b8c08f62cc9b88371c152632bd2b374), [`5904c7a`](https://github.com/gajus/slonik/commit/5904c7a9a2cd26ed53675d63c0e04dc51c4b7442), [`c2ce4c8`](https://github.com/gajus/slonik/commit/c2ce4c8a175d41ec6ca0a5e010aba13e0ccaf1c8)]:
  - @slonik/errors@49.17.0
  - @slonik/driver@49.17.0
  - @slonik/sql-tag@49.17.0
  - @slonik/types@49.17.0
  - @slonik/utilities@49.17.0

## 49.16.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.16.1
  - @slonik/errors@49.16.1
  - @slonik/sql-tag@49.16.1
  - @slonik/types@49.16.1
  - @slonik/utilities@49.16.1

## 49.16.0

### Patch Changes

- [`d2822d1`](https://github.com/gajus/slonik/commit/d2822d125c60cc4c51b6f2b97fc07a1f16073297) Thanks [@gajus](https://github.com/gajus)! - fix: queries created using `sql.prepared` no longer fail with `prepared statement "…" does not exist` (or `Prepared statements must be unique`) when they use a connection that was returned to the pool. Releasing a connection runs `DISCARD ALL`, which deallocates its prepared statements, but the driver assumed that they still exist. Now the driver prepares them again. This also applies to `DEALLOCATE ALL`.

- Updated dependencies [[`6f41667`](https://github.com/gajus/slonik/commit/6f416673a8d6351a8d95e5752d36b5861defd062), [`579beb0`](https://github.com/gajus/slonik/commit/579beb0b85b81c9c5e9a749f80c721c77bada41e)]:
  - @slonik/sql-tag@49.16.0
  - @slonik/errors@49.16.0
  - @slonik/driver@49.16.0
  - @slonik/types@49.16.0
  - @slonik/utilities@49.16.0

## 49.15.0

### Minor Changes

- [`e905699`](https://github.com/gajus/slonik/commit/e905699d5a5546bf6b622141f92be85c967b5ec2) Thanks [@gajus](https://github.com/gajus)! - add `socketTimeout` configuration, which closes a connection if the server does not send any data for that long while a query is in progress, e.g. because a proxy stopped forwarding traffic without closing the connection. The query fails with `SocketTimeoutError` and the pool replaces the connection. The timeout restarts whenever data arrives, so queries and streams that keep returning rows are not closed, and it does not apply while a connection is idle (in the pool, or held between queries) or while a stream waits for its consumer. It is disabled by default.

### Patch Changes

- Updated dependencies [[`e905699`](https://github.com/gajus/slonik/commit/e905699d5a5546bf6b622141f92be85c967b5ec2), [`e905699`](https://github.com/gajus/slonik/commit/e905699d5a5546bf6b622141f92be85c967b5ec2)]:
  - @slonik/driver@49.15.0
  - @slonik/errors@49.15.0
  - @slonik/sql-tag@49.15.0
  - @slonik/types@49.15.0
  - @slonik/utilities@49.15.0

## 49.14.0

### Patch Changes

- Updated dependencies [[`8eb25b2`](https://github.com/gajus/slonik/commit/8eb25b2919d02ba7619eede1d5592fe29cf81674), [`777d254`](https://github.com/gajus/slonik/commit/777d254577d499da6438f3bd2d3d3601eb949ae7), [`6090a3c`](https://github.com/gajus/slonik/commit/6090a3c6e001062a5f8dd81292e17c6db88734fd), [`625c3e7`](https://github.com/gajus/slonik/commit/625c3e74de2a67bb2343171b002eb4d0fe3cdced)]:
  - @slonik/driver@49.14.0
  - @slonik/errors@49.14.0
  - @slonik/sql-tag@49.14.0
  - @slonik/types@49.14.0
  - @slonik/utilities@49.14.0

## 49.13.0

### Minor Changes

- [#829](https://github.com/gajus/slonik/pull/829) [`bed6b20`](https://github.com/gajus/slonik/commit/bed6b20f1327390940a5295b2f924f2f18be3fff) Thanks [@gajus](https://github.com/gajus)! - fix: `InvalidInputError` raised for SQLSTATE 22P02 (invalid text representation) includes the original error as `cause`, like the other errors that the driver maps.

- [#829](https://github.com/gajus/slonik/pull/829) [`bed6b20`](https://github.com/gajus/slonik/commit/bed6b20f1327390940a5295b2f924f2f18be3fff) Thanks [@gajus](https://github.com/gajus)! - fix: `stream()` rejects with the error of a `transformRow` or `transformRowAsync` interceptor (e.g. a `SchemaValidationError` of a result parser). Previously, the error was an unhandled rejection, `stream()` never settled, and the connection was never released. `stream()` also waits for the promise returned by the stream handler (e.g. an `async` function that uses `for await`). When the consumer of a stream fails, the driver closes the cursor, so that the connection can be used again (e.g. to roll back the transaction).

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.13.0
  - @slonik/errors@49.13.0
  - @slonik/sql-tag@49.13.0
  - @slonik/types@49.13.0
  - @slonik/utilities@49.13.0

## 49.12.0

### Minor Changes

- [#824](https://github.com/gajus/slonik/pull/824) [`3fb9109`](https://github.com/gajus/slonik/commit/3fb9109ae59f8d3d9cebc8ae833145d47392b437) Thanks [@gajus](https://github.com/gajus)! - add `typeParsers` option to `createSqlTag`: queries created by the tag override the pool's type parsers for the types they name, e.g. `createSqlTag({ typeParsers: [{ name: "numeric", parse: (value) => value }] })`. `slonik-interceptor-query-cache` does not cache queries that override type parsers.

### Patch Changes

- Updated dependencies [[`3fb9109`](https://github.com/gajus/slonik/commit/3fb9109ae59f8d3d9cebc8ae833145d47392b437)]:
  - @slonik/driver@49.12.0
  - @slonik/sql-tag@49.12.0
  - @slonik/types@49.12.0
  - @slonik/errors@49.12.0
  - @slonik/utilities@49.12.0

## 49.11.0

### Patch Changes

- Updated dependencies [[`48fcccd`](https://github.com/gajus/slonik/commit/48fcccd931e7974909118e467759aa0f27983fad)]:
  - @slonik/sql-tag@49.11.0
  - @slonik/driver@49.11.0
  - @slonik/errors@49.11.0
  - @slonik/types@49.11.0
  - @slonik/utilities@49.11.0

## 49.10.10

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.10.10
  - @slonik/errors@49.10.10
  - @slonik/sql-tag@49.10.10
  - @slonik/types@49.10.10
  - @slonik/utilities@49.10.10

## 49.10.9

### Patch Changes

- Updated dependencies [[`de20433`](https://github.com/gajus/slonik/commit/de20433bc2b21a8f3a0320408ac1e80f7be29a12)]:
  - @slonik/sql-tag@49.10.9
  - @slonik/driver@49.10.9
  - @slonik/errors@49.10.9
  - @slonik/types@49.10.9
  - @slonik/utilities@49.10.9

## 49.10.8

### Patch Changes

- Updated dependencies [[`8a9878a`](https://github.com/gajus/slonik/commit/8a9878a95ee47ec1e17afed826ea88d6182fcd08)]:
  - @slonik/sql-tag@49.10.8
  - @slonik/driver@49.10.8
  - @slonik/errors@49.10.8
  - @slonik/types@49.10.8
  - @slonik/utilities@49.10.8

## 49.10.7

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.10.7
  - @slonik/errors@49.10.7
  - @slonik/sql-tag@49.10.7
  - @slonik/types@49.10.7
  - @slonik/utilities@49.10.7

## 49.10.6

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.10.6
  - @slonik/errors@49.10.6
  - @slonik/sql-tag@49.10.6
  - @slonik/types@49.10.6
  - @slonik/utilities@49.10.6

## 49.10.5

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.10.5
  - @slonik/errors@49.10.5
  - @slonik/sql-tag@49.10.5
  - @slonik/types@49.10.5
  - @slonik/utilities@49.10.5

## 49.10.4

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.10.4
  - @slonik/errors@49.10.4
  - @slonik/sql-tag@49.10.4
  - @slonik/types@49.10.4
  - @slonik/utilities@49.10.4

## 49.10.3

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.10.3
  - @slonik/errors@49.10.3
  - @slonik/sql-tag@49.10.3
  - @slonik/types@49.10.3
  - @slonik/utilities@49.10.3

## 49.10.2

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.10.2
  - @slonik/errors@49.10.2
  - @slonik/sql-tag@49.10.2
  - @slonik/types@49.10.2
  - @slonik/utilities@49.10.2

## 49.10.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.10.1
  - @slonik/errors@49.10.1
  - @slonik/sql-tag@49.10.1
  - @slonik/types@49.10.1
  - @slonik/utilities@49.10.1

## 49.10.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.10.0
  - @slonik/errors@49.10.0
  - @slonik/sql-tag@49.10.0
  - @slonik/types@49.10.0
  - @slonik/utilities@49.10.0

## 49.9.0

### Patch Changes

- Updated dependencies [[`1329b45`](https://github.com/gajus/slonik/commit/1329b4569b5249b26fea78467c7277b3ce383a7e)]:
  - @slonik/driver@49.9.0
  - @slonik/errors@49.9.0
  - @slonik/sql-tag@49.9.0
  - @slonik/types@49.9.0
  - @slonik/utilities@49.9.0

## 49.8.0

### Patch Changes

- Updated dependencies [[`73b5dab`](https://github.com/gajus/slonik/commit/73b5dabf2b29f7314c08154a11500b02f56f6ab4)]:
  - @slonik/errors@49.8.0
  - @slonik/driver@49.8.0
  - @slonik/sql-tag@49.8.0
  - @slonik/types@49.8.0
  - @slonik/utilities@49.8.0

## 49.7.0

### Patch Changes

- Updated dependencies [[`4a18a70`](https://github.com/gajus/slonik/commit/4a18a70934bc4b328d7a2e321397b13f098fd5e3)]:
  - @slonik/sql-tag@49.7.0
  - @slonik/types@49.7.0
  - @slonik/driver@49.7.0
  - @slonik/errors@49.7.0
  - @slonik/utilities@49.7.0

## 49.6.0

### Patch Changes

- Updated dependencies [[`7bb0a65`](https://github.com/gajus/slonik/commit/7bb0a655eec886c4463cbe20bc4d922b80651292)]:
  - @slonik/sql-tag@49.6.0
  - @slonik/types@49.6.0
  - @slonik/driver@49.6.0
  - @slonik/errors@49.6.0
  - @slonik/utilities@49.6.0

## 49.5.0

### Patch Changes

- Updated dependencies [[`6e07e1e`](https://github.com/gajus/slonik/commit/6e07e1e22d5e3b176577c33e28e084ab5df832f8)]:
  - @slonik/sql-tag@49.5.0
  - @slonik/driver@49.5.0
  - @slonik/errors@49.5.0
  - @slonik/types@49.5.0
  - @slonik/utilities@49.5.0

## 49.4.0

### Patch Changes

- Updated dependencies [[`4cca58c`](https://github.com/gajus/slonik/commit/4cca58c605c9702948798ae55ad09d64672c9e65)]:
  - @slonik/sql-tag@49.4.0
  - @slonik/driver@49.4.0
  - @slonik/errors@49.4.0
  - @slonik/types@49.4.0
  - @slonik/utilities@49.4.0

## 49.3.0

### Patch Changes

- Updated dependencies [[`dce1bb5`](https://github.com/gajus/slonik/commit/dce1bb544572743157bb51a3419d8a10938631bb)]:
  - @slonik/sql-tag@49.3.0
  - @slonik/driver@49.3.0
  - @slonik/errors@49.3.0
  - @slonik/types@49.3.0
  - @slonik/utilities@49.3.0

## 49.2.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.2.1
  - @slonik/errors@49.2.1
  - @slonik/sql-tag@49.2.1
  - @slonik/types@49.2.1
  - @slonik/utilities@49.2.1

## 49.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.2.0
  - @slonik/errors@49.2.0
  - @slonik/sql-tag@49.2.0
  - @slonik/types@49.2.0
  - @slonik/utilities@49.2.0

## 49.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.1.0
  - @slonik/errors@49.1.0
  - @slonik/sql-tag@49.1.0
  - @slonik/types@49.1.0
  - @slonik/utilities@49.1.0

## 49.0.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@49.0.1
  - @slonik/errors@49.0.1
  - @slonik/sql-tag@49.0.1
  - @slonik/types@49.0.1
  - @slonik/utilities@49.0.1

## 49.0.0

### Patch Changes

- Updated dependencies [[`b55f021`](https://github.com/gajus/slonik/commit/b55f02195e233459853c011738cbadf00def997f)]:
  - @slonik/sql-tag@49.0.0
  - @slonik/driver@49.0.0
  - @slonik/errors@49.0.0
  - @slonik/types@49.0.0
  - @slonik/utilities@49.0.0

## 48.19.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.19.0
  - @slonik/errors@48.19.0
  - @slonik/sql-tag@48.19.0
  - @slonik/types@48.19.0
  - @slonik/utilities@48.19.0

## 48.18.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.18.0
  - @slonik/errors@48.18.0
  - @slonik/sql-tag@48.18.0
  - @slonik/types@48.18.0
  - @slonik/utilities@48.18.0

## 48.17.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.17.0
  - @slonik/errors@48.17.0
  - @slonik/sql-tag@48.17.0
  - @slonik/types@48.17.0
  - @slonik/utilities@48.17.0

## 48.16.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.16.0
  - @slonik/errors@48.16.0
  - @slonik/sql-tag@48.16.0
  - @slonik/types@48.16.0
  - @slonik/utilities@48.16.0

## 48.15.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.15.0
  - @slonik/errors@48.15.0
  - @slonik/sql-tag@48.15.0
  - @slonik/types@48.15.0
  - @slonik/utilities@48.15.0

## 48.14.4

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.14.4
  - @slonik/errors@48.14.4
  - @slonik/sql-tag@48.14.4
  - @slonik/types@48.14.4
  - @slonik/utilities@48.14.4

## 48.14.3

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.14.3
  - @slonik/errors@48.14.3
  - @slonik/sql-tag@48.14.3
  - @slonik/types@48.14.3
  - @slonik/utilities@48.14.3

## 48.14.2

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.14.2
  - @slonik/errors@48.14.2
  - @slonik/sql-tag@48.14.2
  - @slonik/types@48.14.2
  - @slonik/utilities@48.14.2

## 48.14.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.14.1
  - @slonik/errors@48.14.1
  - @slonik/sql-tag@48.14.1
  - @slonik/types@48.14.1
  - @slonik/utilities@48.14.1

## 48.14.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.14.0
  - @slonik/errors@48.14.0
  - @slonik/sql-tag@48.14.0
  - @slonik/types@48.14.0
  - @slonik/utilities@48.14.0

## 48.13.2

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.13.2
  - @slonik/errors@48.13.2
  - @slonik/sql-tag@48.13.2
  - @slonik/types@48.13.2
  - @slonik/utilities@48.13.2

## 48.13.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.13.1
  - @slonik/errors@48.13.1
  - @slonik/sql-tag@48.13.1
  - @slonik/types@48.13.1
  - @slonik/utilities@48.13.1

## 48.13.0

### Patch Changes

- Updated dependencies [[`c92d1df`](https://github.com/gajus/slonik/commit/c92d1df8e0e7fa3124dc69f32175a8b6df1b866d)]:
  - @slonik/driver@48.13.0
  - @slonik/errors@48.13.0
  - @slonik/sql-tag@48.13.0
  - @slonik/types@48.13.0
  - @slonik/utilities@48.13.0

## 48.12.3

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.12.3
  - @slonik/errors@48.12.3
  - @slonik/sql-tag@48.12.3
  - @slonik/types@48.12.3
  - @slonik/utilities@48.12.3

## 48.12.2

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.12.2
  - @slonik/errors@48.12.2
  - @slonik/sql-tag@48.12.2
  - @slonik/types@48.12.2
  - @slonik/utilities@48.12.2

## 48.12.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.12.1
  - @slonik/errors@48.12.1
  - @slonik/sql-tag@48.12.1
  - @slonik/types@48.12.1
  - @slonik/utilities@48.12.1

## 48.12.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.12.0
  - @slonik/errors@48.12.0
  - @slonik/sql-tag@48.12.0
  - @slonik/types@48.12.0
  - @slonik/utilities@48.12.0

## 48.11.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.11.0
  - @slonik/errors@48.11.0
  - @slonik/sql-tag@48.11.0
  - @slonik/types@48.11.0
  - @slonik/utilities@48.11.0

## 48.10.3

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.10.3
  - @slonik/errors@48.10.3
  - @slonik/sql-tag@48.10.3
  - @slonik/types@48.10.3
  - @slonik/utilities@48.10.3

## 48.10.2

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.10.2
  - @slonik/errors@48.10.2
  - @slonik/sql-tag@48.10.2
  - @slonik/types@48.10.2
  - @slonik/utilities@48.10.2

## 48.10.1

### Patch Changes

- Updated dependencies [[`1f68743`](https://github.com/gajus/slonik/commit/1f68743aea6303dd4cfedab831f9b68c4423acc2)]:
  - @slonik/driver@48.10.1
  - @slonik/errors@48.10.1
  - @slonik/sql-tag@48.10.1
  - @slonik/types@48.10.1
  - @slonik/utilities@48.10.1

## 48.10.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.10.0
  - @slonik/errors@48.10.0
  - @slonik/sql-tag@48.10.0
  - @slonik/types@48.10.0
  - @slonik/utilities@48.10.0

## 48.9.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.9.0
  - @slonik/errors@48.9.0
  - @slonik/sql-tag@48.9.0
  - @slonik/types@48.9.0
  - @slonik/utilities@48.9.0

## 48.8.12

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.8.12
  - @slonik/errors@48.8.12
  - @slonik/sql-tag@48.8.12
  - @slonik/types@48.8.12
  - @slonik/utilities@48.8.12

## 48.8.11

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.8.11
  - @slonik/errors@48.8.11
  - @slonik/sql-tag@48.8.11
  - @slonik/types@48.8.11
  - @slonik/utilities@48.8.11

## 48.8.10

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.8.10
  - @slonik/errors@48.8.10
  - @slonik/sql-tag@48.8.10
  - @slonik/types@48.8.10
  - @slonik/utilities@48.8.10

## 48.8.9

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.8.9
  - @slonik/errors@48.8.9
  - @slonik/sql-tag@48.8.9
  - @slonik/types@48.8.9
  - @slonik/utilities@48.8.9

## 48.8.8

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.8.8
  - @slonik/errors@48.8.8
  - @slonik/sql-tag@48.8.8
  - @slonik/types@48.8.8
  - @slonik/utilities@48.8.8

## 48.8.7

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.8.7
  - @slonik/errors@48.8.7
  - @slonik/sql-tag@48.8.7
  - @slonik/types@48.8.7
  - @slonik/utilities@48.8.7

## 48.8.6

### Patch Changes

- [`6b0eb76`](https://github.com/gajus/slonik/commit/6b0eb76e426594b351dd50a19a57f9a78c41551a) Thanks [@gajus](https://github.com/gajus)! - minor memory leak

- [`0bf9f16`](https://github.com/gajus/slonik/commit/0bf9f166b85f3ec70b82759d10d162d867ce1cf6) Thanks [@gajus](https://github.com/gajus)! - fixes potential leak if createTypeOverrides fails

- [`5a9ef19`](https://github.com/gajus/slonik/commit/5a9ef19f27993746a9fd4f6542cf51e75b8480bc) Thanks [@gajus](https://github.com/gajus)! - fix minor memory leak in stream

- Updated dependencies [[`84bf1d2`](https://github.com/gajus/slonik/commit/84bf1d23ec6700284013435c0d315cc908c3b8fa)]:
  - @slonik/driver@48.8.6
  - @slonik/errors@48.8.6
  - @slonik/sql-tag@48.8.6
  - @slonik/types@48.8.6
  - @slonik/utilities@48.8.6

## 48.8.5

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.8.5
  - @slonik/errors@48.8.5
  - @slonik/sql-tag@48.8.5
  - @slonik/types@48.8.5
  - @slonik/utilities@48.8.5

## 48.8.4

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.8.4
  - @slonik/errors@48.8.4
  - @slonik/sql-tag@48.8.4
  - @slonik/types@48.8.4
  - @slonik/utilities@48.8.4

## 48.8.3

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.8.3
  - @slonik/errors@48.8.3
  - @slonik/sql-tag@48.8.3
  - @slonik/types@48.8.3
  - @slonik/utilities@48.8.3

## 48.8.2

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.8.2
  - @slonik/errors@48.8.2
  - @slonik/sql-tag@48.8.2
  - @slonik/types@48.8.2
  - @slonik/utilities@48.8.2

## 48.8.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.8.1
  - @slonik/errors@48.8.1
  - @slonik/sql-tag@48.8.1
  - @slonik/types@48.8.1
  - @slonik/utilities@48.8.1

## 48.8.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.8.0
  - @slonik/errors@48.8.0
  - @slonik/sql-tag@48.8.0
  - @slonik/types@48.8.0
  - @slonik/utilities@48.8.0

## 48.7.1

### Patch Changes

- [#726](https://github.com/gajus/slonik/pull/726) [`a78a9a1`](https://github.com/gajus/slonik/commit/a78a9a146b54dba1f4e1ca33650ab3875cd93bda) Thanks [@erwinssaget](https://github.com/erwinssaget)! - Update zod peer dependency version range to fix #707

- Updated dependencies []:
  - @slonik/driver@48.7.1
  - @slonik/errors@48.7.1
  - @slonik/sql-tag@48.7.1
  - @slonik/types@48.7.1
  - @slonik/utilities@48.7.1

## 48.7.0

### Patch Changes

- Updated dependencies [[`3e66d88`](https://github.com/gajus/slonik/commit/3e66d881b6b5785396a59883f3368fde29a19726)]:
  - @slonik/sql-tag@48.7.0
  - @slonik/driver@48.7.0
  - @slonik/errors@48.7.0
  - @slonik/types@48.7.0
  - @slonik/utilities@48.7.0

## 48.6.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.6.0
  - @slonik/errors@48.6.0
  - @slonik/sql-tag@48.6.0
  - @slonik/types@48.6.0
  - @slonik/utilities@48.6.0

## 48.5.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.5.0
  - @slonik/errors@48.5.0
  - @slonik/sql-tag@48.5.0
  - @slonik/types@48.5.0
  - @slonik/utilities@48.5.0

## 48.4.2

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.4.2
  - @slonik/errors@48.4.2
  - @slonik/sql-tag@48.4.2
  - @slonik/types@48.4.2
  - @slonik/utilities@48.4.2

## 48.4.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.4.1
  - @slonik/errors@48.4.1
  - @slonik/sql-tag@48.4.1
  - @slonik/types@48.4.1
  - @slonik/utilities@48.4.1

## 48.4.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.4.0
  - @slonik/errors@48.4.0
  - @slonik/sql-tag@48.4.0
  - @slonik/types@48.4.0
  - @slonik/utilities@48.4.0

## 48.3.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.3.0
  - @slonik/errors@48.3.0
  - @slonik/sql-tag@48.3.0
  - @slonik/types@48.3.0
  - @slonik/utilities@48.3.0

## 48.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.2.0
  - @slonik/errors@48.2.0
  - @slonik/sql-tag@48.2.0
  - @slonik/types@48.2.0
  - @slonik/utilities@48.2.0

## 48.1.2

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.1.2
  - @slonik/errors@48.1.2
  - @slonik/sql-tag@48.1.2
  - @slonik/types@48.1.2
  - @slonik/utilities@48.1.2

## 48.1.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.1.1
  - @slonik/errors@48.1.1
  - @slonik/sql-tag@48.1.1
  - @slonik/types@48.1.1
  - @slonik/utilities@48.1.1

## 48.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@48.1.0
  - @slonik/errors@48.1.0
  - @slonik/sql-tag@48.1.0
  - @slonik/types@48.1.0
  - @slonik/utilities@48.1.0

## 48.0.0

### Major Changes

- [#692](https://github.com/gajus/slonik/pull/692) [`31db3aa`](https://github.com/gajus/slonik/commit/31db3aa0f0f64cd2fadfc854815d2c0e346b75be) Thanks [@gajus](https://github.com/gajus)! - migrate to esm

### Patch Changes

- Updated dependencies [[`31db3aa`](https://github.com/gajus/slonik/commit/31db3aa0f0f64cd2fadfc854815d2c0e346b75be)]:
  - @slonik/utilities@48.0.0
  - @slonik/sql-tag@48.0.0
  - @slonik/driver@48.0.0
  - @slonik/errors@48.0.0
  - @slonik/types@48.0.0

## 47.3.2

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@47.3.2
  - @slonik/errors@47.3.2
  - @slonik/sql-tag@47.3.2
  - @slonik/types@47.3.2
  - @slonik/utilities@47.3.2

## 47.3.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@47.3.1
  - @slonik/errors@47.3.1
  - @slonik/sql-tag@47.3.1
  - @slonik/types@47.3.1
  - @slonik/utilities@47.3.1

## 47.3.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@47.3.0
  - @slonik/errors@47.3.0
  - @slonik/sql-tag@47.3.0
  - @slonik/types@47.3.0
  - @slonik/utilities@47.3.0

## 47.2.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@47.2.1
  - @slonik/errors@47.2.1
  - @slonik/sql-tag@47.2.1
  - @slonik/types@47.2.1
  - @slonik/utilities@47.2.1

## 47.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@47.2.0
  - @slonik/errors@47.2.0
  - @slonik/sql-tag@47.2.0
  - @slonik/types@47.2.0
  - @slonik/utilities@47.2.0

## 47.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@47.1.0
  - @slonik/errors@47.1.0
  - @slonik/sql-tag@47.1.0
  - @slonik/types@47.1.0
  - @slonik/utilities@47.1.0

## 47.0.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@47.0.1
  - @slonik/errors@47.0.1
  - @slonik/sql-tag@47.0.1
  - @slonik/types@47.0.1
  - @slonik/utilities@47.0.1

## 47.0.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@47.0.0
  - @slonik/errors@47.0.0
  - @slonik/sql-tag@47.0.0
  - @slonik/types@47.0.0
  - @slonik/utilities@47.0.0

## 46.8.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@46.8.0
  - @slonik/errors@46.8.0
  - @slonik/sql-tag@46.8.0
  - @slonik/types@46.8.0
  - @slonik/utilities@46.8.0

## 46.7.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@46.7.0
  - @slonik/errors@46.7.0
  - @slonik/sql-tag@46.7.0
  - @slonik/types@46.7.0
  - @slonik/utilities@46.7.0

## 46.6.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@46.6.1
  - @slonik/errors@46.6.1
  - @slonik/sql-tag@46.6.1
  - @slonik/types@46.6.1
  - @slonik/utilities@46.6.1

## 46.6.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@46.6.0
  - @slonik/errors@46.6.0
  - @slonik/sql-tag@46.6.0
  - @slonik/types@46.6.0
  - @slonik/utilities@46.6.0

## 46.5.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@46.5.0
  - @slonik/errors@46.5.0
  - @slonik/sql-tag@46.5.0
  - @slonik/types@46.5.0
  - @slonik/utilities@46.5.0

## 46.4.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@46.4.0
  - @slonik/errors@46.4.0
  - @slonik/sql-tag@46.4.0
  - @slonik/types@46.4.0
  - @slonik/utilities@46.4.0

## 46.3.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@46.3.0
  - @slonik/errors@46.3.0
  - @slonik/sql-tag@46.3.0
  - @slonik/types@46.3.0
  - @slonik/utilities@46.3.0

## 46.2.0

### Minor Changes

- [`6aa21ad`](https://github.com/gajus/slonik/commit/6aa21ad31300ba904d26853e0c78b70f21393bf7) Thanks [@gajus](https://github.com/gajus)! - expose DatabaseError

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@46.2.0
  - @slonik/errors@46.2.0
  - @slonik/sql-tag@46.2.0
  - @slonik/types@46.2.0
  - @slonik/utilities@46.2.0

## 46.1.0

### Patch Changes

- Updated dependencies [[`97924d6`](https://github.com/gajus/slonik/commit/97924d663c8f948c70dc3f3a3248000e298627d7)]:
  - @slonik/driver@46.1.0
  - @slonik/errors@46.1.0
  - @slonik/sql-tag@46.1.0
  - @slonik/types@46.1.0
  - @slonik/utilities@46.1.0

## 46.0.1

### Patch Changes

- [`a478df5`](https://github.com/gajus/slonik/commit/a478df56482e9f9ee6adc6489d101259c91fa89d) Thanks [@gajus](https://github.com/gajus)! - update lock file

- Updated dependencies [[`a478df5`](https://github.com/gajus/slonik/commit/a478df56482e9f9ee6adc6489d101259c91fa89d)]:
  - @slonik/driver@46.0.1
  - @slonik/errors@46.0.1
  - @slonik/sql-tag@46.0.1
  - @slonik/types@46.0.1
  - @slonik/utilities@46.0.1

## 46.0.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@46.0.0
  - @slonik/errors@46.0.0
  - @slonik/sql-tag@46.0.0
  - @slonik/types@46.0.0
  - @slonik/utilities@46.0.0

## 45.6.0

### Minor Changes

- [#617](https://github.com/gajus/slonik/pull/617) [`2968b32`](https://github.com/gajus/slonik/commit/2968b32bec2e9bd8f2f757dd830a730824bf0e47) Thanks [@gajus](https://github.com/gajus)! - utilize extended query mode

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@45.6.0
  - @slonik/errors@45.6.0
  - @slonik/sql-tag@45.6.0
  - @slonik/types@45.6.0
  - @slonik/utilities@45.6.0

## 45.5.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@45.5.0
  - @slonik/errors@45.5.0
  - @slonik/sql-tag@45.5.0
  - @slonik/types@45.5.0
  - @slonik/utilities@45.5.0

## 45.4.1

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@45.4.1
  - @slonik/errors@45.4.1
  - @slonik/sql-tag@45.4.1
  - @slonik/types@45.4.1
  - @slonik/utilities@45.4.1

## 45.4.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@45.4.0
  - @slonik/errors@45.4.0
  - @slonik/sql-tag@45.4.0
  - @slonik/types@45.4.0
  - @slonik/utilities@45.4.0

## 45.3.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@45.3.0
  - @slonik/errors@45.3.0
  - @slonik/sql-tag@45.3.0
  - @slonik/types@45.3.0
  - @slonik/utilities@45.3.0

## 45.2.1

### Patch Changes

- Updated dependencies [[`0378001`](https://github.com/gajus/slonik/commit/0378001b3de22b749348ce40cdea1ce75c423b30)]:
  - @slonik/sql-tag@45.2.1
  - @slonik/driver@45.2.1
  - @slonik/errors@45.2.1
  - @slonik/types@45.2.1
  - @slonik/utilities@45.2.1

## 45.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@45.2.0
  - @slonik/errors@45.2.0
  - @slonik/sql-tag@45.2.0
  - @slonik/types@45.2.0
  - @slonik/utilities@45.2.0

## 45.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@45.1.0
  - @slonik/errors@45.1.0
  - @slonik/sql-tag@45.1.0
  - @slonik/types@45.1.0
  - @slonik/utilities@45.1.0

## 45.0.0

### Patch Changes

- Updated dependencies []:
  - @slonik/driver@45.0.0
  - @slonik/errors@45.0.0
  - @slonik/sql-tag@45.0.0
  - @slonik/types@45.0.0
  - @slonik/utilities@45.0.0

## 44.0.0

### Patch Changes

- Updated dependencies [[`96db9f0`](https://github.com/gajus/slonik/commit/96db9f08faefb0e7da0cc0d817d9e8fae361e590)]:
  - @slonik/sql-tag@44.0.0
  - @slonik/driver@44.0.0
  - @slonik/errors@44.0.0
  - @slonik/types@44.0.0
  - @slonik/utilities@44.0.0

## 43.0.8

### Patch Changes

- [`30f1dc4`](https://github.com/gajus/slonik/commit/30f1dc4469fe6065f90651c2e1c501d5374358c7) Thanks [@gajus](https://github.com/gajus)! - remove exports

- Updated dependencies [[`30f1dc4`](https://github.com/gajus/slonik/commit/30f1dc4469fe6065f90651c2e1c501d5374358c7)]:
  - @slonik/driver@43.0.8
  - @slonik/errors@43.0.8
  - @slonik/sql-tag@43.0.8
  - @slonik/types@43.0.8
  - @slonik/utilities@43.0.8

## 43.0.7

### Patch Changes

- [`dba5be1`](https://github.com/gajus/slonik/commit/dba5be1b34868059c3f64a8dc44e48703625a3b9) Thanks [@gajus](https://github.com/gajus)! - corrects exports; adds more logging about pool state

- Updated dependencies [[`dba5be1`](https://github.com/gajus/slonik/commit/dba5be1b34868059c3f64a8dc44e48703625a3b9)]:
  - @slonik/driver@43.0.7
  - @slonik/errors@43.0.7
  - @slonik/sql-tag@43.0.7
  - @slonik/types@43.0.7
  - @slonik/utilities@43.0.7

## 43.0.6

### Patch Changes

- [#591](https://github.com/gajus/slonik/pull/591) [`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8) Thanks [@gajus](https://github.com/gajus)! - split driver into a separate package

- [#591](https://github.com/gajus/slonik/pull/591) [`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8) Thanks [@gajus](https://github.com/gajus)! - add slonik-interceptor-query-cache to monorepo

- Updated dependencies [[`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8), [`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8)]:
  - @slonik/utilities@43.0.6
  - @slonik/sql-tag@43.0.6
  - @slonik/driver@43.0.6
  - @slonik/types@43.0.6
  - @slonik/errors@43.0.6
