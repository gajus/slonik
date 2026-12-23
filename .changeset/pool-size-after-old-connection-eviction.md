---
"slonik": patch
---

fix: the pool no longer exceeds `maxPoolSize` when `acquire` evicts idle connections that are older than `maximumConnectionAge` and `minPoolSize` makes the pool replace them.
