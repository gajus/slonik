---
"@slonik/sql-tag": patch
---

fix: `sql.interval` no longer drops the milliseconds, microseconds and nanoseconds of a `Temporal.Duration`. `Temporal.Duration.from("PT0.25S")` was sent as an interval of zero seconds.
