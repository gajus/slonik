---
"@slonik/pg-driver": patch
---

fix: a type parser that throws no longer crashes the process when it parses the rows of a stream. The stream fails with the error, as other queries do.
