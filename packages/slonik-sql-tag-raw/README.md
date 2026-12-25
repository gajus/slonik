# slonik-sql-tag-raw

[![NPM version](http://img.shields.io/npm/v/slonik-sql-tag-raw.svg?style=flat-square)](https://www.npmjs.org/package/slonik-sql-tag-raw)
[![Canonical Code Style](https://img.shields.io/badge/code%20style-canonical-blue.svg?style=flat-square)](https://github.com/gajus/canonical)
[![Twitter Follow](https://img.shields.io/twitter/follow/kuizinas.svg?style=social&label=Follow)](https://twitter.com/kuizinas)

[Slonik](https://github.com/gajus/slonik) SQL tag for constructing dynamic queries.

## Warning

There are no known use cases for generating queries using `raw` that aren't covered by nesting bound `sql` expressions or by one of the other existing [query building methods](https://github.com/gajus/slonik#query-building). `raw` exists only as a mechanism to execute externally stored _static_ queries (e.g. queries stored in files).

## Usage

```ts
import { raw } from "slonik-sql-tag-raw";
```

### `raw`

```ts
(sql: string, values?: Record<string, ValueExpression> | readonly ValueExpression[]) =>
  FragmentSqlToken;
```

Raw/ dynamic SQL can be inlined using `raw`, e.g.

```ts
sql.unsafe`
  SELECT 1
  FROM ${raw('"bar"')}
`;
```

Produces:

```ts
{
  sql: 'SELECT 1 FROM "bar"',
  values: []
}
```

The second parameter of the `raw` can be used to bind [positional parameter](https://www.postgresql.org/docs/current/sql-expressions.html#SQL-EXPRESSIONS-PARAMETERS-POSITIONAL) values, e.g.

```ts
sql.unsafe`
  SELECT ${raw("$1", [1])}
`;
```

Produces:

```ts
{
  sql: 'SELECT $1',
  values: [
    1
  ]
}
```

#### Named parameters

`raw` supports named parameters, e.g.

```ts
sql.unsafe`
  SELECT ${raw(":foo, :bar", { bar: "BAR", foo: "FOO" })}
`;
```

Produces:

```ts
{
  sql: 'SELECT $1, $2',
  values: [
    'FOO',
    'BAR'
  ]
}
```

The name of a parameter starts with a lower-case letter or an underscore, and can contain letters, digits and underscores, e.g. `:userId`, `:user_id` and `:address1`. A reference is recognised only at the start of the query, or after a white space, a comma or an opening parenthesis (the regex is `/(?:^|[\s(,]):([_a-z]\w*)/g`).
