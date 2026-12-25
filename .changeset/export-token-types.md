---
"slonik": minor
---

export the `DateSqlToken`, `IntervalSqlToken` and `TimestampSqlToken` types. Without them, TypeScript could not generate the declaration of a function that returns the result of `sql.date`, `sql.interval` or `sql.timestamp`, e.g. `export const daysAgo = (days: number) => sql.interval({ days })` failed with "The inferred type of 'daysAgo' cannot be named without a reference to …" (TS2742) if the packages were installed using pnpm.
