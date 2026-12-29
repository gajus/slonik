---
"slonik": patch
---

fix: `queryRetryLimit` no longer applies to streams. Retrying a stream could send the same rows to the handler twice. Retrying a transaction can still call the stream handler again.
