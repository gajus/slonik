---
"@slonik/dataloaders": patch
---

fix: the connection loader no longer skips rows when a sort value is `NULL`. Rows with a `NULL` sort value were missing from every page after the first, and a cursor that pointed at such a row returned no rows. The schema of the query must allow `NULL` for the columns that can be `NULL`, e.g. `z.string().nullable()`. Existing cursors stay valid.
