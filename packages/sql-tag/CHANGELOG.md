# @slonik/sql-tag

## 49.19.2

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.19.2
  - @slonik/types@49.19.2

## 49.19.1

### Patch Changes

- [#860](https://github.com/gajus/slonik/pull/860) [`986d9fe`](https://github.com/gajus/slonik/commit/986d9fe93b53531c6adeb490800681a4d137b422) Thanks [@BackendCat](https://github.com/BackendCat)! - fix: `sql.interval` no longer drops the milliseconds, microseconds and nanoseconds of a `Temporal.Duration`. `Temporal.Duration.from("PT0.25S")` was sent as an interval of zero seconds.

- Updated dependencies []:
  - @slonik/errors@49.19.1
  - @slonik/types@49.19.1

## 49.19.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.19.0
  - @slonik/types@49.19.0

## 49.18.3

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.18.3
  - @slonik/types@49.18.3

## 49.18.2

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.18.2
  - @slonik/types@49.18.2

## 49.18.1

### Patch Changes

- [#850](https://github.com/gajus/slonik/pull/850) [`f6dc4fb`](https://github.com/gajus/slonik/commit/f6dc4fb31e005f9ab31930b9f66f990c27661ccb) Thanks [@Sprayer115](https://github.com/Sprayer115)! - fix: interpolate bound values and offset placeholders in `sql.join` glue fragments.

- Updated dependencies []:
  - @slonik/errors@49.18.1
  - @slonik/types@49.18.1

## 49.18.0

### Patch Changes

- [`8c649de`](https://github.com/gajus/slonik/commit/8c649de150afbc8b1b8932be267a11be60c005c8) Thanks [@gajus](https://github.com/gajus)! - describe the API in the editor: the query methods (what they return, and which errors they throw), the interceptor methods, the `sql` helpers and the errors now have a description, which editors show when you hover over them and in the autocomplete list.

- Updated dependencies [[`8c649de`](https://github.com/gajus/slonik/commit/8c649de150afbc8b1b8932be267a11be60c005c8), [`bd55710`](https://github.com/gajus/slonik/commit/bd5571059544f7851cc1be2b13b3c11b6138ca0e)]:
  - @slonik/errors@49.18.0
  - @slonik/types@49.18.0

## 49.17.2

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.17.2
  - @slonik/types@49.17.2

## 49.17.1

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.17.1
  - @slonik/types@49.17.1

## 49.17.0

### Patch Changes

- Updated dependencies [[`77ea114`](https://github.com/gajus/slonik/commit/77ea114b7b8c08f62cc9b88371c152632bd2b374), [`5904c7a`](https://github.com/gajus/slonik/commit/5904c7a9a2cd26ed53675d63c0e04dc51c4b7442)]:
  - @slonik/errors@49.17.0
  - @slonik/types@49.17.0

## 49.16.1

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.16.1
  - @slonik/types@49.16.1

## 49.16.0

### Minor Changes

- [`6f41667`](https://github.com/gajus/slonik/commit/6f416673a8d6351a8d95e5752d36b5861defd062) Thanks [@gajus](https://github.com/gajus)! - fix: `sql.and` and `sql.or` no longer accept numbers and strings as members. A condition such as `age && sql.fragment…` evaluates to `0` when `age` is `0`, and `0` was bound as a value (`WHERE $1`), so the query silently returned no rows. The types now reject such members, and they throw `InvalidInputError` at runtime. Compare the value explicitly instead, e.g. `age !== undefined && sql.fragment…`. Code that passes members typed as `ValueExpression` no longer compiles; type them as `SqlToken` instead.

### Patch Changes

- Updated dependencies [[`579beb0`](https://github.com/gajus/slonik/commit/579beb0b85b81c9c5e9a749f80c721c77bada41e)]:
  - @slonik/errors@49.16.0
  - @slonik/types@49.16.0

## 49.15.0

### Patch Changes

- Updated dependencies [[`e905699`](https://github.com/gajus/slonik/commit/e905699d5a5546bf6b622141f92be85c967b5ec2)]:
  - @slonik/errors@49.15.0
  - @slonik/types@49.15.0

## 49.14.0

### Minor Changes

- [`625c3e7`](https://github.com/gajus/slonik/commit/625c3e74de2a67bb2343171b002eb4d0fe3cdced) Thanks [@gajus](https://github.com/gajus)! - fix: the types no longer accept arrays and buffers as values interpolated in a query, or as members of `sql.join`, `sql.list`, `sql.and` and `sql.or`. They passed type-checking, but always threw at runtime (e.g. "Unexpected value expression."). Bind arrays using `sql.array` and buffers using `sql.binary`. Code that interpolates a value typed as `PrimitiveValueExpression` (which includes arrays and buffers) no longer compiles; type the value as `ValueExpression` instead.

### Patch Changes

- Updated dependencies [[`6090a3c`](https://github.com/gajus/slonik/commit/6090a3c6e001062a5f8dd81292e17c6db88734fd)]:
  - @slonik/errors@49.14.0
  - @slonik/types@49.14.0

## 49.13.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.13.0
  - @slonik/types@49.13.0

## 49.12.0

### Minor Changes

- [#824](https://github.com/gajus/slonik/pull/824) [`3fb9109`](https://github.com/gajus/slonik/commit/3fb9109ae59f8d3d9cebc8ae833145d47392b437) Thanks [@gajus](https://github.com/gajus)! - add `typeParsers` option to `createSqlTag`: queries created by the tag override the pool's type parsers for the types they name, e.g. `createSqlTag({ typeParsers: [{ name: "numeric", parse: (value) => value }] })`. `slonik-interceptor-query-cache` does not cache queries that override type parsers.

### Patch Changes

- Updated dependencies [[`3fb9109`](https://github.com/gajus/slonik/commit/3fb9109ae59f8d3d9cebc8ae833145d47392b437)]:
  - @slonik/types@49.12.0
  - @slonik/errors@49.12.0

## 49.11.0

### Minor Changes

- [`48fcccd`](https://github.com/gajus/slonik/commit/48fcccd931e7974909118e467759aa0f27983fad) Thanks [@gajus](https://github.com/gajus)! - fix: `sql.and` and `sql.or` wrap each member and the combined expression in parentheses so that nested and embedded conditions keep their meaning, e.g. `sql.and([sql.or([a, b]), c])` now produces `(((a) OR (b)) AND (c))` instead of `a OR b AND c`. This changes the SQL generated by every `sql.and` / `sql.or` call.

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.11.0
  - @slonik/types@49.11.0

## 49.10.10

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.10.10
  - @slonik/types@49.10.10

## 49.10.9

### Patch Changes

- [`de20433`](https://github.com/gajus/slonik/commit/de20433bc2b21a8f3a0320408ac1e80f7be29a12) Thanks [@gajus](https://github.com/gajus)! - Update `roarr` to `^7.21.7`

- Updated dependencies []:
  - @slonik/errors@49.10.9
  - @slonik/types@49.10.9

## 49.10.8

### Patch Changes

- [`8a9878a`](https://github.com/gajus/slonik/commit/8a9878a95ee47ec1e17afed826ea88d6182fcd08) Thanks [@gajus](https://github.com/gajus)! - Reuse a single parser instance for `sql.unsafe`

  `sql.unsafe` constructed a fresh `z.unknown()` schema on every tagged-template evaluation, i.e. once per query for the most commonly used tag. Zod schema construction is not cheap: in a CPU profile of a steady-state query loop it accounted for roughly 10% of active CPU, spread across `init`, `defineLazy` and schema-class construction, and it was a significant contributor to garbage collection.

  The schema carries no per-query state and zod schemas are immutable, so a single module-level instance now serves every token. `parser` is only ever read — it is surfaced to interceptors as `resultParser` — so sharing the instance is not observable.

  Measured against PostgreSQL 17 over 60,000 queries at a pool size of 10: CPU per query fell from ~48.6 µs to ~39.1 µs (about 20%), and the garbage-collection share of active CPU fell from 5.8% to 1.2%.

- Updated dependencies []:
  - @slonik/errors@49.10.8
  - @slonik/types@49.10.8

## 49.10.7

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.10.7
  - @slonik/types@49.10.7

## 49.10.6

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.10.6
  - @slonik/types@49.10.6

## 49.10.5

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.10.5
  - @slonik/types@49.10.5

## 49.10.4

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.10.4
  - @slonik/types@49.10.4

## 49.10.3

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.10.3
  - @slonik/types@49.10.3

## 49.10.2

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.10.2
  - @slonik/types@49.10.2

## 49.10.1

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.10.1
  - @slonik/types@49.10.1

## 49.10.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.10.0
  - @slonik/types@49.10.0

## 49.9.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.9.0
  - @slonik/types@49.9.0

## 49.8.0

### Patch Changes

- Updated dependencies [[`73b5dab`](https://github.com/gajus/slonik/commit/73b5dabf2b29f7314c08154a11500b02f56f6ab4)]:
  - @slonik/errors@49.8.0
  - @slonik/types@49.8.0

## 49.7.0

### Minor Changes

- [`4a18a70`](https://github.com/gajus/slonik/commit/4a18a70934bc4b328d7a2e321397b13f098fd5e3) Thanks [@gajus](https://github.com/gajus)! - feat: widen `SerializableValue` to `object` and drop `undefined`

  `SerializableValue` is now `boolean | null | number | object | string`.

  - The previous `{ [key: string]: unknown }` and `unknown[]` branches required
    TypeScript to see an explicit string index signature, so values typed as
    `object` or as interfaces with named properties (e.g.
    `{ name: string; payload: Record<string, unknown> }`) still failed to
    type-check. Using `object` accepts both.
  - `undefined` is removed from the union. It was always rejected at runtime
    with `JSON payload must not be undefined.`; the type now matches.

### Patch Changes

- Updated dependencies [[`4a18a70`](https://github.com/gajus/slonik/commit/4a18a70934bc4b328d7a2e321397b13f098fd5e3)]:
  - @slonik/types@49.7.0
  - @slonik/errors@49.7.0

## 49.6.0

### Minor Changes

- [#803](https://github.com/gajus/slonik/pull/803) [`7bb0a65`](https://github.com/gajus/slonik/commit/7bb0a655eec886c4463cbe20bc4d922b80651292) Thanks [@gajus](https://github.com/gajus)! - feat: relax `SerializableValue` and validate `sql.jsonb` / `sql.json` payloads

  - `SerializableValue` now accepts `Record<string, unknown>` and `unknown[]` for its
    recursive branches, so payloads from `JSON.parse`, external APIs, or generic
    event types no longer require a cast when passed to `sql.jsonb` / `sql.json`.
  - Payloads are now walked for characters PostgreSQL rejects in `jsonb`/`json`
    values (null byte U+0000 and unpaired UTF-16 surrogates). A
    descriptive `InvalidInputError` is thrown with the JSON path of the
    offending value (e.g. `$.foo.bar[1]`) instead of letting PostgreSQL fail
    the query with a generic error.
  - When `JSON.stringify` of a payload fails (e.g. `BigInt`), the resulting
    `InvalidInputError` now attaches the original error as `cause` so the
    underlying reason is recoverable without losing the static message.

### Patch Changes

- Updated dependencies [[`7bb0a65`](https://github.com/gajus/slonik/commit/7bb0a655eec886c4463cbe20bc4d922b80651292)]:
  - @slonik/types@49.6.0
  - @slonik/errors@49.6.0

## 49.5.0

### Minor Changes

- [`6e07e1e`](https://github.com/gajus/slonik/commit/6e07e1e22d5e3b176577c33e28e084ab5df832f8) Thanks [@gajus](https://github.com/gajus)! - feat: add `sql.list` convenience method for joining SQL expressions with `, `

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.5.0
  - @slonik/types@49.5.0

## 49.4.0

### Minor Changes

- [`4cca58c`](https://github.com/gajus/slonik/commit/4cca58c605c9702948798ae55ad09d64672c9e65) Thanks [@gajus](https://github.com/gajus)! - feat: `sql.and` and `sql.or` filter out `false`, `null`, and `undefined` members, and produce `TRUE` / `FALSE` when all members are filtered out

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.4.0
  - @slonik/types@49.4.0

## 49.3.0

### Minor Changes

- [`dce1bb5`](https://github.com/gajus/slonik/commit/dce1bb544572743157bb51a3419d8a10938631bb) Thanks [@gajus](https://github.com/gajus)! - feat: add `sql.and` and `sql.or` convenience methods for joining SQL expressions with `AND` / `OR`

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.3.0
  - @slonik/types@49.3.0

## 49.2.1

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.2.1
  - @slonik/types@49.2.1

## 49.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.2.0
  - @slonik/types@49.2.0

## 49.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.1.0
  - @slonik/types@49.1.0

## 49.0.1

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.0.1
  - @slonik/types@49.0.1

## 49.0.0

### Major Changes

- [#791](https://github.com/gajus/slonik/pull/791) [`b55f021`](https://github.com/gajus/slonik/commit/b55f02195e233459853c011738cbadf00def997f) Thanks [@gajus](https://github.com/gajus)! - Replaced `any` with `unknown` for `sql.unsafe` query results. `sql.unsafe` now uses `z.unknown()` instead of `z.any()`, and the default `QuerySqlToken` generic is `StandardSchemaV1<unknown, unknown>`. This forces consumers to narrow the type before use, aligning with Slonik's philosophy of enforcing runtime type validation.

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@49.0.0
  - @slonik/types@49.0.0

## 48.19.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.19.0
  - @slonik/types@48.19.0

## 48.18.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.18.0
  - @slonik/types@48.18.0

## 48.17.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.17.0
  - @slonik/types@48.17.0

## 48.16.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.16.0
  - @slonik/types@48.16.0

## 48.15.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.15.0
  - @slonik/types@48.15.0

## 48.14.4

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.14.4
  - @slonik/types@48.14.4

## 48.14.3

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.14.3
  - @slonik/types@48.14.3

## 48.14.2

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.14.2
  - @slonik/types@48.14.2

## 48.14.1

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.14.1
  - @slonik/types@48.14.1

## 48.14.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.14.0
  - @slonik/types@48.14.0

## 48.13.2

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.13.2
  - @slonik/types@48.13.2

## 48.13.1

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.13.1
  - @slonik/types@48.13.1

## 48.13.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.13.0
  - @slonik/types@48.13.0

## 48.12.3

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.12.3
  - @slonik/types@48.12.3

## 48.12.2

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.12.2
  - @slonik/types@48.12.2

## 48.12.1

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.12.1
  - @slonik/types@48.12.1

## 48.12.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.12.0
  - @slonik/types@48.12.0

## 48.11.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.11.0
  - @slonik/types@48.11.0

## 48.10.3

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.10.3
  - @slonik/types@48.10.3

## 48.10.2

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.10.2
  - @slonik/types@48.10.2

## 48.10.1

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.10.1
  - @slonik/types@48.10.1

## 48.10.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.10.0
  - @slonik/types@48.10.0

## 48.9.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.9.0
  - @slonik/types@48.9.0

## 48.8.12

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.8.12
  - @slonik/types@48.8.12

## 48.8.11

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.8.11
  - @slonik/types@48.8.11

## 48.8.10

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.8.10
  - @slonik/types@48.8.10

## 48.8.9

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.8.9
  - @slonik/types@48.8.9

## 48.8.8

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.8.8
  - @slonik/types@48.8.8

## 48.8.7

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.8.7
  - @slonik/types@48.8.7

## 48.8.6

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.8.6
  - @slonik/types@48.8.6

## 48.8.5

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.8.5
  - @slonik/types@48.8.5

## 48.8.4

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.8.4
  - @slonik/types@48.8.4

## 48.8.3

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.8.3
  - @slonik/types@48.8.3

## 48.8.2

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.8.2
  - @slonik/types@48.8.2

## 48.8.1

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.8.1
  - @slonik/types@48.8.1

## 48.8.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.8.0
  - @slonik/types@48.8.0

## 48.7.1

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.7.1
  - @slonik/types@48.7.1

## 48.7.0

### Minor Changes

- [`3e66d88`](https://github.com/gajus/slonik/commit/3e66d881b6b5785396a59883f3368fde29a19726) Thanks [@gajus](https://github.com/gajus)! - first attempt JSON.stringify

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.7.0
  - @slonik/types@48.7.0

## 48.6.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.6.0
  - @slonik/types@48.6.0

## 48.5.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.5.0
  - @slonik/types@48.5.0

## 48.4.2

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.4.2
  - @slonik/types@48.4.2

## 48.4.1

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.4.1
  - @slonik/types@48.4.1

## 48.4.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.4.0
  - @slonik/types@48.4.0

## 48.3.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.3.0
  - @slonik/types@48.3.0

## 48.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.2.0
  - @slonik/types@48.2.0

## 48.1.2

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.1.2
  - @slonik/types@48.1.2

## 48.1.1

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.1.1
  - @slonik/types@48.1.1

## 48.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@48.1.0
  - @slonik/types@48.1.0

## 48.0.0

### Major Changes

- [#692](https://github.com/gajus/slonik/pull/692) [`31db3aa`](https://github.com/gajus/slonik/commit/31db3aa0f0f64cd2fadfc854815d2c0e346b75be) Thanks [@gajus](https://github.com/gajus)! - migrate to esm

### Patch Changes

- Updated dependencies [[`31db3aa`](https://github.com/gajus/slonik/commit/31db3aa0f0f64cd2fadfc854815d2c0e346b75be)]:
  - @slonik/errors@48.0.0
  - @slonik/types@48.0.0

## 47.3.2

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@47.3.2
  - @slonik/types@47.3.2

## 47.3.1

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@47.3.1
  - @slonik/types@47.3.1

## 47.3.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@47.3.0
  - @slonik/types@47.3.0

## 47.2.1

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@47.2.1
  - @slonik/types@47.2.1

## 47.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@47.2.0
  - @slonik/types@47.2.0

## 47.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@47.1.0
  - @slonik/types@47.1.0

## 47.0.1

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@47.0.1
  - @slonik/types@47.0.1

## 47.0.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@47.0.0
  - @slonik/types@47.0.0

## 46.8.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@46.8.0
  - @slonik/types@46.8.0

## 46.7.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@46.7.0
  - @slonik/types@46.7.0

## 46.6.1

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@46.6.1
  - @slonik/types@46.6.1

## 46.6.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@46.6.0
  - @slonik/types@46.6.0

## 46.5.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@46.5.0
  - @slonik/types@46.5.0

## 46.4.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@46.4.0
  - @slonik/types@46.4.0

## 46.3.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@46.3.0
  - @slonik/types@46.3.0

## 46.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@46.2.0
  - @slonik/types@46.2.0

## 46.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@46.1.0
  - @slonik/types@46.1.0

## 46.0.1

### Patch Changes

- [`a478df5`](https://github.com/gajus/slonik/commit/a478df56482e9f9ee6adc6489d101259c91fa89d) Thanks [@gajus](https://github.com/gajus)! - update lock file

- Updated dependencies [[`a478df5`](https://github.com/gajus/slonik/commit/a478df56482e9f9ee6adc6489d101259c91fa89d)]:
  - @slonik/errors@46.0.1
  - @slonik/types@46.0.1

## 46.0.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@46.0.0
  - @slonik/types@46.0.0

## 45.6.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@45.6.0
  - @slonik/types@45.6.0

## 45.5.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@45.5.0
  - @slonik/types@45.5.0

## 45.4.1

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@45.4.1
  - @slonik/types@45.4.1

## 45.4.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@45.4.0
  - @slonik/types@45.4.0

## 45.3.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@45.3.0
  - @slonik/types@45.3.0

## 45.2.1

### Patch Changes

- [`0378001`](https://github.com/gajus/slonik/commit/0378001b3de22b749348ce40cdea1ce75c423b30) Thanks [@gajus](https://github.com/gajus)! - is\* method must not throw

- Updated dependencies []:
  - @slonik/errors@45.2.1
  - @slonik/types@45.2.1

## 45.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@45.2.0
  - @slonik/types@45.2.0

## 45.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@45.1.0
  - @slonik/types@45.1.0

## 45.0.0

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@45.0.0
  - @slonik/types@45.0.0

## 44.0.0

### Major Changes

- [`96db9f0`](https://github.com/gajus/slonik/commit/96db9f08faefb0e7da0cc0d817d9e8fae361e590) Thanks [@gajus](https://github.com/gajus)! - Convert token types to symbols to ensures that SQL tokens cannot be injected from outside of the codebase, e.g. through JSON.

  Thanks to @alxndrsn for reporting the issue and suggesting patch (https://github.com/gajus/slonik/pull/595).

  Thanks to @danielrearden for suggesting a viable patch.

### Patch Changes

- Updated dependencies []:
  - @slonik/errors@44.0.0
  - @slonik/types@44.0.0

## 43.0.8

### Patch Changes

- [`30f1dc4`](https://github.com/gajus/slonik/commit/30f1dc4469fe6065f90651c2e1c501d5374358c7) Thanks [@gajus](https://github.com/gajus)! - remove exports

- Updated dependencies [[`30f1dc4`](https://github.com/gajus/slonik/commit/30f1dc4469fe6065f90651c2e1c501d5374358c7)]:
  - @slonik/errors@43.0.8
  - @slonik/types@43.0.8

## 43.0.7

### Patch Changes

- [`dba5be1`](https://github.com/gajus/slonik/commit/dba5be1b34868059c3f64a8dc44e48703625a3b9) Thanks [@gajus](https://github.com/gajus)! - corrects exports; adds more logging about pool state

- Updated dependencies [[`dba5be1`](https://github.com/gajus/slonik/commit/dba5be1b34868059c3f64a8dc44e48703625a3b9)]:
  - @slonik/errors@43.0.7
  - @slonik/types@43.0.7

## 43.0.6

### Patch Changes

- [#591](https://github.com/gajus/slonik/pull/591) [`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8) Thanks [@gajus](https://github.com/gajus)! - split driver into a separate package

- [#591](https://github.com/gajus/slonik/pull/591) [`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8) Thanks [@gajus](https://github.com/gajus)! - add slonik-interceptor-query-cache to monorepo

- Updated dependencies [[`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8), [`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8)]:
  - @slonik/types@43.0.6
  - @slonik/errors@43.0.6

## 43.0.5

### Patch Changes

- [`d1958fd`](https://github.com/gajus/slonik/commit/d1958fd6acfcd48cc4148811106b63daf28b52a8) Thanks [@gajus](https://github.com/gajus)! - log how long it took to acquire a connection

- Updated dependencies [[`d1958fd`](https://github.com/gajus/slonik/commit/d1958fd6acfcd48cc4148811106b63daf28b52a8)]:
  - @slonik/errors@43.0.5
  - @slonik/types@43.0.5

## 43.0.4

### Patch Changes

- [`d0d9a82`](https://github.com/gajus/slonik/commit/d0d9a82dee0980c4768d74e90e20491ada126816) Thanks [@gajus](https://github.com/gajus)! - use $slonik\_ bindings

- Updated dependencies [[`d0d9a82`](https://github.com/gajus/slonik/commit/d0d9a82dee0980c4768d74e90e20491ada126816)]:
  - @slonik/errors@43.0.4
  - @slonik/types@43.0.4

## 43.0.3

### Patch Changes

- [`0f072df`](https://github.com/gajus/slonik/commit/0f072df5f3796fc2571c0e5e81405a36000ab9ec) Thanks [@gajus](https://github.com/gajus)! - drop ambiguous SqlFragment member

- Updated dependencies []:
  - @slonik/errors@43.0.3
  - @slonik/types@43.0.3

## 43.0.2

### Patch Changes

- [`a28e8ac`](https://github.com/gajus/slonik/commit/a28e8ac7325e24b2c27c05f22b597dbd1898049b) Thanks [@gajus](https://github.com/gajus)! - avoid duplicate type declaration

- Updated dependencies []:
  - @slonik/errors@43.0.2
  - @slonik/types@43.0.2

## 43.0.1

### Patch Changes

- [`146a301`](https://github.com/gajus/slonik/commit/146a3011b6b9cbd1a3a5dbc7ce3a13d9cc6bb2ae) Thanks [@gajus](https://github.com/gajus)! - add missing type exports

- Updated dependencies [[`146a301`](https://github.com/gajus/slonik/commit/146a3011b6b9cbd1a3a5dbc7ce3a13d9cc6bb2ae)]:
  - @slonik/errors@43.0.1
  - @slonik/types@43.0.1

## 43.0.0

### Minor Changes

- [`8c58884`](https://github.com/gajus/slonik/commit/8c588849338dbc626d661a04af9f162a791f3e31) Thanks [@gajus](https://github.com/gajus)! - force version bump

### Patch Changes

- [`cb257c5`](https://github.com/gajus/slonik/commit/cb257c55a72ce82364ce1e3bf787e4cc2a517989) Thanks [@gajus](https://github.com/gajus)! - correct createSqlTokenSqlFragment export

- Updated dependencies [[`cb257c5`](https://github.com/gajus/slonik/commit/cb257c55a72ce82364ce1e3bf787e4cc2a517989), [`8c58884`](https://github.com/gajus/slonik/commit/8c588849338dbc626d661a04af9f162a791f3e31)]:
  - @slonik/errors@43.0.0
  - @slonik/types@43.0.0

## 41.3.0

### Minor Changes

- [`fb83bd9`](https://github.com/gajus/slonik/commit/fb83bd900b85b5e672db49694a8171b9296c252c) Thanks [@gajus](https://github.com/gajus)! - force update version

### Patch Changes

- Updated dependencies [[`fb83bd9`](https://github.com/gajus/slonik/commit/fb83bd900b85b5e672db49694a8171b9296c252c)]:
  - @slonik/errors@41.3.0
  - @slonik/types@41.3.0

## 40.2.5

### Patch Changes

- [`ef802a9`](https://github.com/gajus/slonik/commit/ef802a91be2bc6e69b077c544cc7f9e5a2687433) Thanks [@gajus](https://github.com/gajus)! - force patch bump

- Updated dependencies [[`ef802a9`](https://github.com/gajus/slonik/commit/ef802a91be2bc6e69b077c544cc7f9e5a2687433)]:
  - @slonik/errors@40.2.5
  - @slonik/types@40.2.5

## 40.2.4

### Patch Changes

- [`c1064fc`](https://github.com/gajus/slonik/commit/c1064fc3f21f839effc1687737942332a7c05b0d) Thanks [@gajus](https://github.com/gajus)! - update access

- Updated dependencies [[`c1064fc`](https://github.com/gajus/slonik/commit/c1064fc3f21f839effc1687737942332a7c05b0d)]:
  - @slonik/errors@40.2.4
  - @slonik/types@40.2.4

## 40.2.3

### Patch Changes

- [#577](https://github.com/gajus/slonik/pull/577) [`4007ab7`](https://github.com/gajus/slonik/commit/4007ab7e07d5b71e8f41e145584979fa36885275) Thanks [@gajus](https://github.com/gajus)! - abstract packages using internal modules

- [#579](https://github.com/gajus/slonik/pull/579) [`2779fd1`](https://github.com/gajus/slonik/commit/2779fd15ddae35b9830f4c156648e444cd793f13) Thanks [@gajus](https://github.com/gajus)! - add slonik-sql-tag-raw

- Updated dependencies [[`4007ab7`](https://github.com/gajus/slonik/commit/4007ab7e07d5b71e8f41e145584979fa36885275), [`2779fd1`](https://github.com/gajus/slonik/commit/2779fd15ddae35b9830f4c156648e444cd793f13)]:
  - @slonik/errors@40.2.3
  - @slonik/types@40.2.3
