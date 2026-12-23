---
"@slonik/pg-driver": patch
"slonik": patch
---

fix: queries created using `sql.prepared` no longer fail with `prepared statement "…" does not exist` (or `Prepared statements must be unique`) when they use a connection that was returned to the pool. Releasing a connection runs `DISCARD ALL`, which deallocates its prepared statements, but the driver assumed that they still exist. Now the driver prepares them again. This also applies to `DEALLOCATE ALL`.
