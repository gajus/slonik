---
"@slonik/errors": minor
"slonik": minor
---

fix: `StatementTimeoutError` extends `StatementCancelledError` again, as documented. It stopped extending it in v35, so code that handles `StatementCancelledError` did not handle statement timeouts. If you handle the two errors differently, check for `StatementTimeoutError` first.
