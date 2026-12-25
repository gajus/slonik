---
"@slonik/pg-driver": minor
"@slonik/types": minor
"@slonik/utilities": minor
"slonik": minor
---

accept `sslmode=verify-full` in the connection URI, e.g. `postgres://user@db.example.com/app?sslmode=verify-full`. It is equivalent to `sslmode=require`, which already verifies the certificate of the server, including its host name. Previously, a connection URI with this mode was rejected with a `ZodError`.
