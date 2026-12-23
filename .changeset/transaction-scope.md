---
"@slonik/driver": patch
"slonik": patch
---

fix: a query that uses the connection of a transaction either runs inside of the transaction or does not run at all. Queries of a connection wait for each other, but the statements that start and end a transaction did not wait for them, e.g. if one of the queries in `Promise.all` failed, then the queries that followed it could run after `ROLLBACK`, i.e. they were saved even though the transaction was rolled back. The same applied to nested transactions and to transactions that are retried. The queries that have not started when a transaction ends are now rejected with `UnexpectedStateError`. If the handler of a transaction returns before its queries end (e.g. because of a missing `await`), then the transaction now waits for them, and it is rolled back if any of them fails; it used to fail with "Expected `activeQueryPromise` to be set.", or to save only some of the queries.
