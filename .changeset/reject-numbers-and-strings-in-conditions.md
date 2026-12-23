---
"@slonik/sql-tag": minor
"slonik": minor
---

fix: `sql.and` and `sql.or` no longer accept numbers and strings as members. A condition such as `age && sql.fragment…` evaluates to `0` when `age` is `0`, and `0` was bound as a value (`WHERE $1`), so the query silently returned no rows. The types now reject such members, and they throw `InvalidInputError` at runtime. Compare the value explicitly instead, e.g. `age !== undefined && sql.fragment…`. Code that passes members typed as `ValueExpression` no longer compiles; type them as `SqlToken` instead.
