---
"slonik-sql-tag-raw": patch
---

fix: `raw` no longer throws when the query starts with a named parameter, e.g. `raw(":foo, :bar", { bar: "BAR", foo: "FOO" })`.
