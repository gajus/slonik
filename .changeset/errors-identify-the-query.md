---
"@slonik/errors": minor
"@slonik/pg-driver": minor
"slonik": minor
---

fix: errors identify the query that failed and the code that ran it. Every `SlonikError` now has the `name` of its class, the `sql` of the query (without the bound values) and the PostgreSQL error `code`, and its `stack` includes the code that ran the query, which Slonik's own functions used to push out of the stack trace. The same applies to the stack traces captured by `captureStackTrace`. PostgreSQL errors that do not have a dedicated class (e.g. a column that does not exist, or `RAISE EXCEPTION`) are now thrown as `DatabaseError` instead of the error of `pg`, i.e. they are also emitted by the `error` event of the pool; properties that are specific to `pg` are available under `cause`. A query that is in progress when the connection is reset now always fails with `BackendTerminatedUnexpectedlyError`; queries without values used to fail with `read ECONNRESET`. Transactions that fail with `TupleMovedToAnotherPartitionError` are now retried, as documented.
