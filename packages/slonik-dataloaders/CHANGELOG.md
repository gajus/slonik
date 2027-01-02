# @slonik/dataloaders

## 49.19.2

### Patch Changes

- [#859](https://github.com/gajus/slonik/pull/859) [`3381951`](https://github.com/gajus/slonik/commit/338195188a5befff190f85096780467ae3883162) Thanks [@Ibrahem-al](https://github.com/Ibrahem-al)! - fix: do not throw "Do not know how to serialize a BigInt" when a cached query binds an array of `bigint` values (or more than 16 values including a `bigint`), or when the `where` or `orderBy` expression of a connection loader binds a `bigint` value.

## 49.19.1

## 49.19.0

## 49.18.3

## 49.18.2

## 49.18.1

### Patch Changes

- [#847](https://github.com/gajus/slonik/pull/847) [`740ecb0`](https://github.com/gajus/slonik/commit/740ecb0b23c9cf97114703470f1b0d338c76f2da) Thanks [@Shubham0523](https://github.com/Shubham0523)! - fix: the connection loader no longer skips rows when a sort value is `NULL`. Rows with a `NULL` sort value were missing from every page after the first, and a cursor that pointed at such a row returned no rows. The schema of the query must allow `NULL` for the columns that can be `NULL`, e.g. `z.string().nullable()`. Existing cursors stay valid.

## 49.18.0

## 49.17.2

## 49.17.1

## 49.17.0

## 49.16.1

## 49.16.0

## 49.15.0

## 49.14.0

## 49.13.0

## 49.12.0

## 49.11.0

## 49.10.10

### Patch Changes

- [`91e658e`](https://github.com/gajus/slonik/commit/91e658e141da22badf2901ebd1e05dde36f5a8cf) Thanks [@gajus](https://github.com/gajus)! - support graphql v17 in addition to v16

## 49.10.9

### Patch Changes

- [`5c4e88c`](https://github.com/gajus/slonik/commit/5c4e88c616a492e8f7ca11c6b5b80c11b645871b) Thanks [@gajus](https://github.com/gajus)! - Declare `@types/node` where Node globals are used

  `roarr@7.21.7` dropped the `/// <reference types="node" />` directive from its type declarations. These packages use `process` and `Buffer` but never declared `@types/node` themselves — they were picking up the Node globals transitively through `roarr`, so removing the directive broke their builds. Each now declares `@types/node` directly.

## 49.10.8

## 49.10.7

## 49.10.6

## 49.10.5

## 49.10.4

## 49.10.3

## 49.10.2

## 49.10.1

### Patch Changes

- [#810](https://github.com/gajus/slonik/pull/810) [`cf370a9`](https://github.com/gajus/slonik/commit/cf370a938981a53190fbedd6c77a7b787267da93) Thanks [@mikeroelens](https://github.com/mikeroelens)! - Fix O(n²) record matching in `createNodeByIdLoaderClass`

  The node-by-id DataLoader batches all keys into a single query, but then
  matched the returned rows back to the requested keys using
  `Array.prototype.find` inside a `map`, making the in-memory join O(n²) in the
  batch size. For large batches this added significant synchronous, event-loop
  blocking CPU time after the query had already returned (e.g. ~800ms for a
  10,000-key batch).

  The rows are now indexed into a `Map` once and looked up in O(1) per key —
  mirroring the grouping approach already used in `batchQueries`. Behaviour is
  unchanged, including first-match-wins semantics for duplicate key values.

## 49.10.0

## 49.9.0

## 49.8.0

## 49.7.0

## 49.6.0

## 49.5.0

## 49.4.0

## 49.3.0

## 49.2.1

## 49.2.0

## 49.1.0

## 49.0.1

## 49.0.0

## 48.19.0

## 48.18.0

## 48.17.0

## 48.16.0

## 48.15.0

## 48.14.4

## 48.14.3

## 48.14.2

## 48.14.1

## 48.14.0

## 48.13.2

## 48.13.1

## 48.13.0

## 48.12.3

## 48.12.2

## 48.12.1

## 48.12.0

## 48.11.0

## 48.10.3

## 48.10.2

## 48.10.1

## 48.10.0

## 48.9.0

## 48.8.12

## 48.8.11

## 48.8.10

## 48.8.9

## 48.8.8

## 48.8.7

## 48.8.6

## 48.8.5

## 48.8.4

## 48.8.3

## 48.8.2

## 48.8.1

## 48.8.0

## 48.7.1

## 48.7.0

## 48.6.0

## 48.5.0

## 48.4.2

## 48.4.1

## 48.4.0

## 48.3.0

## 48.2.0

## 48.1.2

## 48.1.1

## 48.1.0

## 48.0.0

### Major Changes

- [#692](https://github.com/gajus/slonik/pull/692) [`31db3aa`](https://github.com/gajus/slonik/commit/31db3aa0f0f64cd2fadfc854815d2c0e346b75be) Thanks [@gajus](https://github.com/gajus)! - migrate to esm

## 47.3.2

## 47.3.1

## 47.3.0

## 47.2.1

## 47.2.0

## 47.1.0

## 47.0.1

## 47.0.0

## 46.8.0

## 46.7.0

## 46.6.1

## 46.6.0

## 46.5.0

## 46.4.0

## 46.3.0

## 46.2.0

## 46.1.0

## 46.0.1

### Patch Changes

- [`a478df5`](https://github.com/gajus/slonik/commit/a478df56482e9f9ee6adc6489d101259c91fa89d) Thanks [@gajus](https://github.com/gajus)! - update lock file

## 46.0.0

## 45.6.0

## 45.5.0

### Minor Changes

- [#614](https://github.com/gajus/slonik/pull/614) [`ce9b19c`](https://github.com/gajus/slonik/commit/ce9b19cdcf23ec2651a1455321d7535c4ef86534) Thanks [@mikeroelens](https://github.com/mikeroelens)! - feat: make fields configurable for determining whether or not to fetch edges

## 45.4.1

### Patch Changes

- [`9bdba03`](https://github.com/gajus/slonik/commit/9bdba030355566d4db7171f495ac9bf05e688870) Thanks [@gajus](https://github.com/gajus)! - handle sql tokens without parser

## 45.4.0

### Minor Changes

- [`8a120a5`](https://github.com/gajus/slonik/commit/8a120a5d7be8895762c2421f040e51b512150ccd) Thanks [@gajus](https://github.com/gajus)! - omit internal slonikqueryindex

## 45.3.0

### Minor Changes

- [`b0fbee6`](https://github.com/gajus/slonik/commit/b0fbee640ca8fea0bcf93eafd2d541fd56341b03) Thanks [@gajus](https://github.com/gajus)! - use UNION to batch queries

## 45.2.1

## 45.2.0

### Minor Changes

- [`0ec3afc`](https://github.com/gajus/slonik/commit/0ec3afcf8ac2d7444cc0844a4347ca110159e958) Thanks [@gajus](https://github.com/gajus)! - export public types

## 45.1.0

### Minor Changes

- [#606](https://github.com/gajus/slonik/pull/606) [`6dc4524`](https://github.com/gajus/slonik/commit/6dc45241dfe1678e79e1db68ef8cf449034d296f) Thanks [@gajus](https://github.com/gajus)! - Porting @danielrearden's [slonik-dataloaders](https://github.com/danielrearden/slonik-dataloaders) to Slonik monorepo as @slonik/dataloaders.
