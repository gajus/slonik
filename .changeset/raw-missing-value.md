---
"slonik-sql-tag-raw": patch
---

fix: `raw` always throws when a value of a positional parameter is missing. The parameter positions were compared as strings, so if a query had ten or more parameters (e.g. `$1` to `$10` with nine values), then the missing value could be sent to PostgreSQL as `NULL` instead.
