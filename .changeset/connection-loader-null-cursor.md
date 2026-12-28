---
"@slonik/dataloaders": patch
---

fix: the connection loader no longer skips rows when a sort value is NULL. The condition for the next page compared every ORDER BY expression with `>`, `<` and `=`, which is never true for NULL, so rows with a NULL sort value were missing from every page after the first, and a cursor that pointed at such a row returned no rows. The condition now puts NULLs where the ORDER BY clause does: last for ASC and first for DESC. Existing cursors stay valid.
