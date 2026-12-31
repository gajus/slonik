---
"slonik": patch
---

fix: a stream handler that throws synchronously no longer leaves the cursor open. The next query on the same connection waited for the cursor to close, e.g. in `pool.connect` or in a transaction.
