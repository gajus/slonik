---
"@slonik/driver": minor
"@slonik/errors": minor
"@slonik/pg-driver": minor
"slonik": minor
---

add `signal` and `statementTimeout` options to every query method, e.g. `pool.any(query, { signal: request.signal, statementTimeout: 600_000 })`. `statementTimeout` overrides the timeout of the pool for that query, and `socketTimeout` allows for it. `signal` cancels the query when it is aborted: a query that waits for a connection is not sent to the database, and the server is asked to cancel a query that is running. The query fails with `StatementCancelledError`, whose `code` is now `57014` even if it was not raised by the database, and its connection remains usable.
