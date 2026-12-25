---
"slonik": patch
---

perf: reduce the overhead of `transformRowAsync` (e.g. of a result parser) for results with many rows

If a transformation rejects, Slonik skips the remaining rows, waits for those in progress, and rejects with the first reason, even if it is `undefined`.
