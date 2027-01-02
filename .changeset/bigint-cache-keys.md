---
"slonik-interceptor-query-cache": patch
"@slonik/dataloaders": patch
---

fix: do not throw "Do not know how to serialize a BigInt" when a cached query binds an array of `bigint` values (or more than 16 values including a `bigint`), or when the `where` or `orderBy` expression of a connection loader binds a `bigint` value.
