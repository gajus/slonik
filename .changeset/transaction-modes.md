---
"slonik": minor
---

add `isolationLevel` and `readOnly` options to the `transaction` method of pools and connections, e.g. `pool.transaction(handler, { isolationLevel: "SERIALIZABLE", readOnly: true })`. The modes are a part of the statement that starts the transaction, i.e. they also apply to every attempt when the transaction is retried. Nested transactions do not accept them, because they use the modes of their parent transaction: a function that uses the options must accept `DatabasePool` or `DatabasePoolConnection` instead of `CommonQueryMethods`.
