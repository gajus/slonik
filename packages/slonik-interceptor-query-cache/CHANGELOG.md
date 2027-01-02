# slonik-interceptor-query-cache

## 49.19.2

### Patch Changes

- [#859](https://github.com/gajus/slonik/pull/859) [`3381951`](https://github.com/gajus/slonik/commit/338195188a5befff190f85096780467ae3883162) Thanks [@Ibrahem-al](https://github.com/Ibrahem-al)! - fix: do not throw "Do not know how to serialize a BigInt" when a cached query binds an array of `bigint` values (or more than 16 values including a `bigint`), or when the `where` or `orderBy` expression of a connection loader binds a `bigint` value.

## 49.19.1

## 49.19.0

## 49.18.3

## 49.18.2

## 49.18.1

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

### Minor Changes

- [#824](https://github.com/gajus/slonik/pull/824) [`3fb9109`](https://github.com/gajus/slonik/commit/3fb9109ae59f8d3d9cebc8ae833145d47392b437) Thanks [@gajus](https://github.com/gajus)! - add `typeParsers` option to `createSqlTag`: queries created by the tag override the pool's type parsers for the types they name, e.g. `createSqlTag({ typeParsers: [{ name: "numeric", parse: (value) => value }] })`. `slonik-interceptor-query-cache` does not cache queries that override type parsers.

## 49.11.0

## 49.10.10

## 49.10.9

### Patch Changes

- [`de20433`](https://github.com/gajus/slonik/commit/de20433bc2b21a8f3a0320408ac1e80f7be29a12) Thanks [@gajus](https://github.com/gajus)! - Update `roarr` to `^7.21.7`

## 49.10.8

## 49.10.7

## 49.10.6

## 49.10.5

## 49.10.4

## 49.10.3

## 49.10.2

## 49.10.1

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

### Minor Changes

- [`ec194cc`](https://github.com/gajus/slonik/commit/ec194cc5e397b50e1de40dd7117b76991387595a) Thanks [@gajus](https://github.com/gajus)! - optimize cache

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

### Major Changes

- [`cdd1d9a`](https://github.com/gajus/slonik/commit/cdd1d9a2c8d9b30ac21297ff71c45f52bb0f922c) Thanks [@gajus](https://github.com/gajus)! - separate transformRow and transformRowAsync

## 46.8.0

## 46.7.0

## 46.6.1

## 46.6.0

## 46.5.0

### Minor Changes

- [`8a31366`](https://github.com/gajus/slonik/commit/8a31366b29474224a3bde6119f5261c63a09836d) Thanks [@gajus](https://github.com/gajus)! - improved implementation performance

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

## 45.4.1

## 45.4.0

## 45.3.0

## 45.2.1

## 45.2.0

## 45.1.0

## 45.0.0

### Patch Changes

- Updated dependencies [[`5525659`](https://github.com/gajus/slonik/commit/552565961fa65e9951e363a2388538713388c5b5)]:
  - slonik@45.0.0

## 44.0.0

### Patch Changes

- Updated dependencies [[`96db9f0`](https://github.com/gajus/slonik/commit/96db9f08faefb0e7da0cc0d817d9e8fae361e590)]:
  - slonik@44.0.0

## 43.0.8

### Patch Changes

- [`30f1dc4`](https://github.com/gajus/slonik/commit/30f1dc4469fe6065f90651c2e1c501d5374358c7) Thanks [@gajus](https://github.com/gajus)! - remove exports

- Updated dependencies [[`30f1dc4`](https://github.com/gajus/slonik/commit/30f1dc4469fe6065f90651c2e1c501d5374358c7)]:
  - slonik@43.0.8

## 43.0.7

### Patch Changes

- [`dba5be1`](https://github.com/gajus/slonik/commit/dba5be1b34868059c3f64a8dc44e48703625a3b9) Thanks [@gajus](https://github.com/gajus)! - corrects exports; adds more logging about pool state

- Updated dependencies [[`dba5be1`](https://github.com/gajus/slonik/commit/dba5be1b34868059c3f64a8dc44e48703625a3b9)]:
  - slonik@43.0.7

## 43.0.6

### Patch Changes

- [#591](https://github.com/gajus/slonik/pull/591) [`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8) Thanks [@gajus](https://github.com/gajus)! - add slonik-interceptor-query-cache to monorepo

- Updated dependencies [[`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8), [`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8)]:
  - slonik@43.0.6
