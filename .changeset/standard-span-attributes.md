---
"slonik": minor
---

describe queries using the [standard OpenTelemetry attributes](https://opentelemetry.io/docs/specs/semconv/db/postgresql/) if `tracing` is enabled, i.e. observability tools recognise the `slonik.executeQuery` spans as database queries: `db.system.name`, `db.namespace`, `db.query.text`, `server.address` and `server.port`, and `db.response.status_code` and `error.type` if the query failed. The kind of these spans is now `CLIENT` instead of `INTERNAL`. The `sql` attribute is unchanged.
