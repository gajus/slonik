# slonik-sql-tag-raw

## 49.19.2

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.19.2

## 49.19.1

### Patch Changes

- Updated dependencies [[`986d9fe`](https://github.com/gajus/slonik/commit/986d9fe93b53531c6adeb490800681a4d137b422)]:
  - @slonik/sql-tag@49.19.1

## 49.19.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.19.0

## 49.18.3

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.18.3

## 49.18.2

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.18.2

## 49.18.1

### Patch Changes

- Updated dependencies [[`f6dc4fb`](https://github.com/gajus/slonik/commit/f6dc4fb31e005f9ab31930b9f66f990c27661ccb)]:
  - @slonik/sql-tag@49.18.1

## 49.18.0

### Minor Changes

- [`0a7e5f1`](https://github.com/gajus/slonik/commit/0a7e5f139951cbe7eda62dc23e8c11f57fceecca) Thanks [@gajus](https://github.com/gajus)! - allow upper-case letters and digits in the names of `raw` parameters, e.g. `raw("SELECT :userId, :address1", { address1, userId })`. Previously, only the part of the name that consists of lower-case letters and underscores was matched, e.g. `:userId` failed with "Named parameter reference does not have a matching value." or, if there was a value named `user`, produced `$1Id`.

### Patch Changes

- Updated dependencies [[`8c649de`](https://github.com/gajus/slonik/commit/8c649de150afbc8b1b8932be267a11be60c005c8)]:
  - @slonik/sql-tag@49.18.0

## 49.17.2

### Patch Changes

- [`ff2a6f7`](https://github.com/gajus/slonik/commit/ff2a6f7f2f1997e9e3d755ebbf0a80d1b2887504) Thanks [@gajus](https://github.com/gajus)! - fix: `raw` always throws when a value of a positional parameter is missing. The parameter positions were compared as strings, so if a query had ten or more parameters (e.g. `$1` to `$10` with nine values), then the missing value could be sent to PostgreSQL as `NULL` instead.

- Updated dependencies []:
  - @slonik/sql-tag@49.17.2

## 49.17.1

### Patch Changes

- [#840](https://github.com/gajus/slonik/pull/840) [`6b3b3e1`](https://github.com/gajus/slonik/commit/6b3b3e18eb5e7e07be5ffa601341d239df197a39) Thanks [@imeerkhurram](https://github.com/imeerkhurram)! - fix: `raw` no longer throws when the query starts with a named parameter, e.g. `raw(":foo, :bar", { bar: "BAR", foo: "FOO" })`.

- Updated dependencies []:
  - @slonik/sql-tag@49.17.1

## 49.17.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.17.0

## 49.16.1

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.16.1

## 49.16.0

### Patch Changes

- Updated dependencies [[`6f41667`](https://github.com/gajus/slonik/commit/6f416673a8d6351a8d95e5752d36b5861defd062)]:
  - @slonik/sql-tag@49.16.0

## 49.15.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.15.0

## 49.14.0

### Patch Changes

- Updated dependencies [[`625c3e7`](https://github.com/gajus/slonik/commit/625c3e74de2a67bb2343171b002eb4d0fe3cdced)]:
  - @slonik/sql-tag@49.14.0

## 49.13.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.13.0

## 49.12.0

### Patch Changes

- Updated dependencies [[`3fb9109`](https://github.com/gajus/slonik/commit/3fb9109ae59f8d3d9cebc8ae833145d47392b437)]:
  - @slonik/sql-tag@49.12.0

## 49.11.0

### Patch Changes

- Updated dependencies [[`48fcccd`](https://github.com/gajus/slonik/commit/48fcccd931e7974909118e467759aa0f27983fad)]:
  - @slonik/sql-tag@49.11.0

## 49.10.10

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.10.10

## 49.10.9

### Patch Changes

- [`5c4e88c`](https://github.com/gajus/slonik/commit/5c4e88c616a492e8f7ca11c6b5b80c11b645871b) Thanks [@gajus](https://github.com/gajus)! - Declare `@types/node` where Node globals are used

  `roarr@7.21.7` dropped the `/// <reference types="node" />` directive from its type declarations. These packages use `process` and `Buffer` but never declared `@types/node` themselves — they were picking up the Node globals transitively through `roarr`, so removing the directive broke their builds. Each now declares `@types/node` directly.

- [`de20433`](https://github.com/gajus/slonik/commit/de20433bc2b21a8f3a0320408ac1e80f7be29a12) Thanks [@gajus](https://github.com/gajus)! - Update `roarr` to `^7.21.7`

- Updated dependencies [[`de20433`](https://github.com/gajus/slonik/commit/de20433bc2b21a8f3a0320408ac1e80f7be29a12)]:
  - @slonik/sql-tag@49.10.9

## 49.10.8

### Patch Changes

- Updated dependencies [[`8a9878a`](https://github.com/gajus/slonik/commit/8a9878a95ee47ec1e17afed826ea88d6182fcd08)]:
  - @slonik/sql-tag@49.10.8

## 49.10.7

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.10.7

## 49.10.6

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.10.6

## 49.10.5

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.10.5

## 49.10.4

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.10.4

## 49.10.3

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.10.3

## 49.10.2

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.10.2

## 49.10.1

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.10.1

## 49.10.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.10.0

## 49.9.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.9.0

## 49.8.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.8.0

## 49.7.0

### Patch Changes

- Updated dependencies [[`4a18a70`](https://github.com/gajus/slonik/commit/4a18a70934bc4b328d7a2e321397b13f098fd5e3)]:
  - @slonik/sql-tag@49.7.0

## 49.6.0

### Patch Changes

- Updated dependencies [[`7bb0a65`](https://github.com/gajus/slonik/commit/7bb0a655eec886c4463cbe20bc4d922b80651292)]:
  - @slonik/sql-tag@49.6.0

## 49.5.0

### Patch Changes

- Updated dependencies [[`6e07e1e`](https://github.com/gajus/slonik/commit/6e07e1e22d5e3b176577c33e28e084ab5df832f8)]:
  - @slonik/sql-tag@49.5.0

## 49.4.0

### Patch Changes

- Updated dependencies [[`4cca58c`](https://github.com/gajus/slonik/commit/4cca58c605c9702948798ae55ad09d64672c9e65)]:
  - @slonik/sql-tag@49.4.0

## 49.3.0

### Patch Changes

- Updated dependencies [[`dce1bb5`](https://github.com/gajus/slonik/commit/dce1bb544572743157bb51a3419d8a10938631bb)]:
  - @slonik/sql-tag@49.3.0

## 49.2.1

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.2.1

## 49.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.2.0

## 49.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.1.0

## 49.0.1

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@49.0.1

## 49.0.0

### Patch Changes

- Updated dependencies [[`b55f021`](https://github.com/gajus/slonik/commit/b55f02195e233459853c011738cbadf00def997f)]:
  - @slonik/sql-tag@49.0.0

## 48.19.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.19.0

## 48.18.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.18.0

## 48.17.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.17.0

## 48.16.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.16.0

## 48.15.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.15.0

## 48.14.4

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.14.4

## 48.14.3

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.14.3

## 48.14.2

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.14.2

## 48.14.1

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.14.1

## 48.14.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.14.0

## 48.13.2

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.13.2

## 48.13.1

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.13.1

## 48.13.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.13.0

## 48.12.3

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.12.3

## 48.12.2

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.12.2

## 48.12.1

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.12.1

## 48.12.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.12.0

## 48.11.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.11.0

## 48.10.3

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.10.3

## 48.10.2

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.10.2

## 48.10.1

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.10.1

## 48.10.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.10.0

## 48.9.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.9.0

## 48.8.12

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.8.12

## 48.8.11

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.8.11

## 48.8.10

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.8.10

## 48.8.9

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.8.9

## 48.8.8

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.8.8

## 48.8.7

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.8.7

## 48.8.6

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.8.6

## 48.8.5

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.8.5

## 48.8.4

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.8.4

## 48.8.3

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.8.3

## 48.8.2

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.8.2

## 48.8.1

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.8.1

## 48.8.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.8.0

## 48.7.1

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.7.1

## 48.7.0

### Patch Changes

- Updated dependencies [[`3e66d88`](https://github.com/gajus/slonik/commit/3e66d881b6b5785396a59883f3368fde29a19726)]:
  - @slonik/sql-tag@48.7.0

## 48.6.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.6.0

## 48.5.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.5.0

## 48.4.2

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.4.2

## 48.4.1

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.4.1

## 48.4.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.4.0

## 48.3.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.3.0

## 48.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.2.0

## 48.1.2

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.1.2

## 48.1.1

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.1.1

## 48.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@48.1.0

## 48.0.0

### Major Changes

- [#692](https://github.com/gajus/slonik/pull/692) [`31db3aa`](https://github.com/gajus/slonik/commit/31db3aa0f0f64cd2fadfc854815d2c0e346b75be) Thanks [@gajus](https://github.com/gajus)! - migrate to esm

### Patch Changes

- Updated dependencies [[`31db3aa`](https://github.com/gajus/slonik/commit/31db3aa0f0f64cd2fadfc854815d2c0e346b75be)]:
  - @slonik/sql-tag@48.0.0

## 47.3.2

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@47.3.2

## 47.3.1

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@47.3.1

## 47.3.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@47.3.0

## 47.2.1

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@47.2.1

## 47.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@47.2.0

## 47.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@47.1.0

## 47.0.1

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@47.0.1

## 47.0.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@47.0.0

## 46.8.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@46.8.0

## 46.7.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@46.7.0

## 46.6.1

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@46.6.1

## 46.6.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@46.6.0

## 46.5.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@46.5.0

## 46.4.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@46.4.0

## 46.3.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@46.3.0

## 46.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@46.2.0

## 46.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@46.1.0

## 46.0.1

### Patch Changes

- [`a478df5`](https://github.com/gajus/slonik/commit/a478df56482e9f9ee6adc6489d101259c91fa89d) Thanks [@gajus](https://github.com/gajus)! - update lock file

- Updated dependencies [[`a478df5`](https://github.com/gajus/slonik/commit/a478df56482e9f9ee6adc6489d101259c91fa89d)]:
  - @slonik/sql-tag@46.0.1

## 46.0.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@46.0.0

## 45.6.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@45.6.0

## 45.5.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@45.5.0

## 45.4.1

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@45.4.1

## 45.4.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@45.4.0

## 45.3.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@45.3.0

## 45.2.1

### Patch Changes

- Updated dependencies [[`0378001`](https://github.com/gajus/slonik/commit/0378001b3de22b749348ce40cdea1ce75c423b30)]:
  - @slonik/sql-tag@45.2.1

## 45.2.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@45.2.0

## 45.1.0

### Patch Changes

- Updated dependencies []:
  - @slonik/sql-tag@45.1.0

## 45.0.0

### Patch Changes

- Updated dependencies [[`5525659`](https://github.com/gajus/slonik/commit/552565961fa65e9951e363a2388538713388c5b5)]:
  - slonik@45.0.0
  - @slonik/sql-tag@45.0.0

## 44.0.0

### Major Changes

- [`96db9f0`](https://github.com/gajus/slonik/commit/96db9f08faefb0e7da0cc0d817d9e8fae361e590) Thanks [@gajus](https://github.com/gajus)! - Convert token types to symbols to ensures that SQL tokens cannot be injected from outside of the codebase, e.g. through JSON.

  Thanks to @alxndrsn for reporting the issue and suggesting patch (https://github.com/gajus/slonik/pull/595).

  Thanks to @danielrearden for suggesting a viable patch.

### Patch Changes

- [`8f05f8c`](https://github.com/gajus/slonik/commit/8f05f8cf2b03935e9f7fcac3a95a41eaddfb1758) Thanks [@gajus](https://github.com/gajus)! - correctly handle value binders

- Updated dependencies [[`96db9f0`](https://github.com/gajus/slonik/commit/96db9f08faefb0e7da0cc0d817d9e8fae361e590)]:
  - @slonik/sql-tag@44.0.0
  - slonik@44.0.0

## 43.0.8

### Patch Changes

- [`30f1dc4`](https://github.com/gajus/slonik/commit/30f1dc4469fe6065f90651c2e1c501d5374358c7) Thanks [@gajus](https://github.com/gajus)! - remove exports

- Updated dependencies [[`30f1dc4`](https://github.com/gajus/slonik/commit/30f1dc4469fe6065f90651c2e1c501d5374358c7)]:
  - slonik@43.0.8
  - @slonik/sql-tag@43.0.8

## 43.0.7

### Patch Changes

- [`dba5be1`](https://github.com/gajus/slonik/commit/dba5be1b34868059c3f64a8dc44e48703625a3b9) Thanks [@gajus](https://github.com/gajus)! - corrects exports; adds more logging about pool state

- Updated dependencies [[`dba5be1`](https://github.com/gajus/slonik/commit/dba5be1b34868059c3f64a8dc44e48703625a3b9)]:
  - slonik@43.0.7
  - @slonik/sql-tag@43.0.7

## 43.0.6

### Patch Changes

- [#591](https://github.com/gajus/slonik/pull/591) [`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8) Thanks [@gajus](https://github.com/gajus)! - split driver into a separate package

- [#591](https://github.com/gajus/slonik/pull/591) [`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8) Thanks [@gajus](https://github.com/gajus)! - add slonik-interceptor-query-cache to monorepo

- Updated dependencies [[`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8), [`30e89a6`](https://github.com/gajus/slonik/commit/30e89a6f2ab1fc8f9d010bb0157ce41aa4da80e8)]:
  - @slonik/sql-tag@43.0.6
  - slonik@43.0.6

## 43.0.5

### Patch Changes

- [`d1958fd`](https://github.com/gajus/slonik/commit/d1958fd6acfcd48cc4148811106b63daf28b52a8) Thanks [@gajus](https://github.com/gajus)! - log how long it took to acquire a connection

- Updated dependencies [[`d1958fd`](https://github.com/gajus/slonik/commit/d1958fd6acfcd48cc4148811106b63daf28b52a8)]:
  - slonik@43.0.5
  - @slonik/sql-tag@43.0.5

## 43.0.4

### Patch Changes

- [`d0d9a82`](https://github.com/gajus/slonik/commit/d0d9a82dee0980c4768d74e90e20491ada126816) Thanks [@gajus](https://github.com/gajus)! - use $slonik\_ bindings

- Updated dependencies [[`d0d9a82`](https://github.com/gajus/slonik/commit/d0d9a82dee0980c4768d74e90e20491ada126816)]:
  - slonik@43.0.4
  - @slonik/sql-tag@43.0.4

## 43.0.3

### Patch Changes

- Updated dependencies [[`c9e261d`](https://github.com/gajus/slonik/commit/c9e261d8af6490ad84b450b6e4b598f662d92203), [`0f072df`](https://github.com/gajus/slonik/commit/0f072df5f3796fc2571c0e5e81405a36000ab9ec)]:
  - slonik@43.0.3
  - @slonik/sql-tag@43.0.3

## 43.0.2

### Patch Changes

- Updated dependencies [[`a28e8ac`](https://github.com/gajus/slonik/commit/a28e8ac7325e24b2c27c05f22b597dbd1898049b)]:
  - @slonik/sql-tag@43.0.2
  - slonik@43.0.2

## 43.0.1

### Patch Changes

- [`146a301`](https://github.com/gajus/slonik/commit/146a3011b6b9cbd1a3a5dbc7ce3a13d9cc6bb2ae) Thanks [@gajus](https://github.com/gajus)! - add missing type exports

- Updated dependencies [[`146a301`](https://github.com/gajus/slonik/commit/146a3011b6b9cbd1a3a5dbc7ce3a13d9cc6bb2ae)]:
  - slonik@43.0.1
  - @slonik/sql-tag@43.0.1

## 43.0.0

### Minor Changes

- [`8c58884`](https://github.com/gajus/slonik/commit/8c588849338dbc626d661a04af9f162a791f3e31) Thanks [@gajus](https://github.com/gajus)! - force version bump

### Patch Changes

- [`cb257c5`](https://github.com/gajus/slonik/commit/cb257c55a72ce82364ce1e3bf787e4cc2a517989) Thanks [@gajus](https://github.com/gajus)! - correct createSqlTokenSqlFragment export

- Updated dependencies [[`cb257c5`](https://github.com/gajus/slonik/commit/cb257c55a72ce82364ce1e3bf787e4cc2a517989), [`8c58884`](https://github.com/gajus/slonik/commit/8c588849338dbc626d661a04af9f162a791f3e31)]:
  - slonik@43.0.0
  - @slonik/sql-tag@43.0.0

## 42.0.0

### Minor Changes

- [`fb83bd9`](https://github.com/gajus/slonik/commit/fb83bd900b85b5e672db49694a8171b9296c252c) Thanks [@gajus](https://github.com/gajus)! - force update version

### Patch Changes

- Updated dependencies [[`fb83bd9`](https://github.com/gajus/slonik/commit/fb83bd900b85b5e672db49694a8171b9296c252c)]:
  - @slonik/sql-tag@41.3.0
  - slonik@42.0.0

## 40.2.5

### Patch Changes

- [`ef802a9`](https://github.com/gajus/slonik/commit/ef802a91be2bc6e69b077c544cc7f9e5a2687433) Thanks [@gajus](https://github.com/gajus)! - force patch bump

- Updated dependencies [[`ef802a9`](https://github.com/gajus/slonik/commit/ef802a91be2bc6e69b077c544cc7f9e5a2687433)]:
  - slonik@40.2.5
  - @slonik/sql-tag@40.2.5

## 40.2.4

### Patch Changes

- [`c1064fc`](https://github.com/gajus/slonik/commit/c1064fc3f21f839effc1687737942332a7c05b0d) Thanks [@gajus](https://github.com/gajus)! - update access

- Updated dependencies [[`c1064fc`](https://github.com/gajus/slonik/commit/c1064fc3f21f839effc1687737942332a7c05b0d)]:
  - slonik@40.2.4
  - @slonik/sql-tag@40.2.4

## 40.2.3

### Patch Changes

- [#579](https://github.com/gajus/slonik/pull/579) [`2779fd1`](https://github.com/gajus/slonik/commit/2779fd15ddae35b9830f4c156648e444cd793f13) Thanks [@gajus](https://github.com/gajus)! - add slonik-sql-tag-raw

- Updated dependencies [[`4007ab7`](https://github.com/gajus/slonik/commit/4007ab7e07d5b71e8f41e145584979fa36885275), [`2779fd1`](https://github.com/gajus/slonik/commit/2779fd15ddae35b9830f4c156648e444cd793f13)]:
  - @slonik/sql-tag@40.2.3
  - slonik@40.2.3
