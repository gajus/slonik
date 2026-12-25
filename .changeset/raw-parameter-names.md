---
"slonik-sql-tag-raw": minor
---

allow upper-case letters and digits in the names of `raw` parameters, e.g. `raw("SELECT :userId, :address1", { address1, userId })`. Previously, only the part of the name that consists of lower-case letters and underscores was matched, e.g. `:userId` failed with "Named parameter reference does not have a matching value." or, if there was a value named `user`, produced `$1Id`.
