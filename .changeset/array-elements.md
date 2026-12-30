---
"@slonik/pg-driver": patch
---

fix: type parsers no longer receive the `NULL` elements and the nested arrays of an array. `ARRAY[1.5, NULL]::numeric[]` is `[1.5, null]` instead of `[1.5, NaN]`, and multidimensional arrays keep their dimensions.
