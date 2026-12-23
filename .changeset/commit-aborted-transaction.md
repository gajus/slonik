---
"slonik": patch
---

fix: a transaction is rejected if PostgreSQL rolled it back instead of committing it. If a query fails, then PostgreSQL aborts the entire transaction and answers `COMMIT` with `ROLLBACK`, which is not an error. If the handler of the transaction caught the error of the query and returned, then the transaction was resolved and emitted the `commit` event, even though none of its changes were saved. It is now rejected with `UnexpectedStateError`, whose `cause` is the error of the query, and it is retried if that error can be retried. To recover from a failed query, run it in a nested transaction and catch the error of the nested transaction.
