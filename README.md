# Slonik

[![NPM version](http://img.shields.io/npm/v/slonik.svg?style=flat-square)](https://www.npmjs.org/package/slonik)
[![Canonical Code Style](https://img.shields.io/badge/code%20style-canonical-blue.svg?style=flat-square)](https://github.com/gajus/canonical)
[![Twitter Follow](https://img.shields.io/twitter/follow/kuizinas.svg?style=social&label=Follow)](https://twitter.com/kuizinas)

A [battle-tested](#battle-tested) Node.js PostgreSQL client with strict types, detailed logging and assertions.

![Tailing Slonik logs](./.README/slonik-log-tailing.gif)

## Principles

- Promotes writing raw SQL.
- Discourages ad-hoc dynamic generation of SQL.

Read: [Stop using Knex.js](https://medium.com/@gajus/bf410349856c)

## Features

- [Runtime validation](#runtime-validation).
- [Assertions and type safety](#repeating-code-patterns-and-type-safety).
- [Safe connection handling](#protecting-against-unsafe-connection-handling).
- [Safe transaction handling](#protecting-against-unsafe-transaction-handling).
- [Safe value interpolation](#protecting-against-unsafe-value-interpolation).
- [Transaction modes](#transaction-modes).
- [Transaction nesting](#transaction-nesting).
- [Transaction events](#transaction-events).
- [Transaction retrying](#transaction-retrying).
- [Query retrying](#query-retrying).
- [Query cancellation](#cancelling-a-query).
- Detailed [logging](#debugging).
- [Asynchronous stack trace resolution](#capture-stack-trace).
- [Middlewares](#interceptors).
- [Mapped errors](#error-handling).
- [ESLint plugin](https://github.com/gajus/eslint-plugin-sql).

## Contents

- [Slonik](#slonik)
  - [Principles](#principles)
  - [Features](#features)
  - [Contents](#contents)
  - [About Slonik](#about-slonik)
    - [Battle-Tested](#battle-tested)
    - [Origin of the name](#origin-of-the-name)
    - [Repeating code patterns and type safety](#repeating-code-patterns-and-type-safety)
    - [Protecting against unsafe connection handling](#protecting-against-unsafe-connection-handling)
    - [Protecting against unsafe transaction handling](#protecting-against-unsafe-transaction-handling)
    - [Protecting against unsafe value interpolation](#protecting-against-unsafe-value-interpolation)
  - [Usage](#usage)
    - [Connection URI](#connection-uri)
    - [Create connection](#create-connection)
    - [End connection pool](#end-connection-pool)
    - [Describing the current state of the connection pool](#describing-the-current-state-of-the-connection-pool)
    - [API](#api)
    - [Default configuration](#default-configuration)
    - [Checking out a client from the connection pool](#checking-out-a-client-from-the-connection-pool)
    - [Events](#events)
  - [How are they different?](#how-are-they-different)
    - [`pg` vs `slonik`](#pg-vs-slonik)
    - [`pg-promise` vs `slonik`](#pg-promise-vs-slonik)
    - [`postgres` vs `slonik`](#postgres-vs-slonik)
  - [Type parsers](#type-parsers)
    - [Built-in type parsers](#built-in-type-parsers)
    - [Big integers inside JSON values](#big-integers-inside-json-values)
    - [Overriding type parsers for a `sql` tag](#overriding-type-parsers-for-a-sql-tag)
  - [Interceptors](#interceptors)
    - [Interceptor methods](#interceptor-methods)
    - [Community interceptors](#community-interceptors)
  - [Recipes](#recipes)
    - [Inserting large number of rows](#inserting-large-number-of-rows)
    - [Routing queries to different connections](#routing-queries-to-different-connections)
    - [Building Utility Statements](#building-utility-statements)
    - [Inserting vector data](#inserting-vector-data)
  - [Runtime validation](#runtime-validation)
    - [Motivation](#motivation)
    - [Result parser interceptor](#result-parser-interceptor)
    - [Example use of `sql.type`](#example-use-of-sqltype)
    - [Performance penalty](#performance-penalty)
    - [Unknown keys](#unknown-keys)
    - [Handling schema validation errors](#handling-schema-validation-errors)
    - [Inferring types](#inferring-types)
    - [Transforming results](#transforming-results)
  - [`sql` tag](#sql-tag)
    - [Type aliases](#type-aliases)
    - [Typing `sql` tag](#typing-sql-tag)
  - [Value placeholders](#value-placeholders)
    - [Tagged template literals](#tagged-template-literals)
    - [Manually constructing the query](#manually-constructing-the-query)
    - [Nesting `sql`](#nesting-sql)
  - [Query building](#query-building)
    - [`sql.and`](#sqland)
    - [`sql.array`](#sqlarray)
    - [`sql.binary`](#sqlbinary)
    - [`sql.date`](#sqldate)
    - [`sql.fragment`](#sqlfragment)
    - [`sql.identifier`](#sqlidentifier)
    - [`sql.interval`](#sqlinterval)
    - [`sql.join`](#sqljoin)
    - [`sql.json`](#sqljson)
    - [`sql.jsonb`](#sqljsonb)
    - [`sql.list`](#sqllist)
    - [`sql.or`](#sqlor)
    - [`sql.literalValue`](#sqlliteralvalue)
    - [`sql.timestamp`](#sqltimestamp)
    - [`sql.unnest`](#sqlunnest)
    - [`sql.unsafe`](#sqlunsafe)
    - [`sql.uuid`](#sqluuid)
    - [`sql.prepared`](#sqlprepared)
  - [Tips](#tips)
    - [Prefer `sql.and`, `sql.or`, and `sql.list` over `sql.join`](#prefer-sqland-sqlor-and-sqllist-over-sqljoin)
    - [Compile Zod schemas at build time](#compile-zod-schemas-at-build-time)
    - [Hoist Zod schemas with `babel-plugin-zod-hoist`](#hoist-zod-schemas-with-babel-plugin-zod-hoist)
    - [Validate SQL queries with `eslint-plugin-slonik`](#validate-sql-queries-with-eslint-plugin-slonik)
  - [Query methods](#query-methods)
    - [Query options](#query-options)
    - [`any`](#any)
    - [`anyFirst`](#anyfirst)
    - [`exists`](#exists)
    - [`many`](#many)
    - [`manyFirst`](#manyfirst)
    - [`maybeOne`](#maybeone)
    - [`maybeOneFirst`](#maybeonefirst)
    - [`one`](#one)
    - [`oneFirst`](#onefirst)
    - [`query`](#query)
    - [`record`](#record)
    - [`stream`](#stream)
    - [`transaction`](#transaction)
  - [Utilities](#utilities)
    - [`parseDsn`](#parsedsn)
    - [`stringifyDsn`](#stringifydsn)
  - [Error handling](#error-handling)
    - [Identifying the query that failed](#identifying-the-query-that-failed)
    - [Original `node-postgres` error](#original-node-postgres-error)
    - [Handling `BackendTerminatedError`](#handling-backendterminatederror)
    - [Handling `CheckIntegrityConstraintViolationError`](#handling-checkintegrityconstraintviolationerror)
    - [Handling `ConnectionError`](#handling-connectionerror)
    - [Handling `DatabaseError`](#handling-databaseerror)
    - [Handling `DataIntegrityError`](#handling-dataintegrityerror)
    - [Handling `ForeignKeyIntegrityConstraintViolationError`](#handling-foreignkeyintegrityconstraintviolationerror)
    - [Handling `IntegrityConstraintViolationError`](#handling-integrityconstraintviolationerror)
    - [Handling `NotFoundError`](#handling-notfounderror)
    - [Handling `NotNullIntegrityConstraintViolationError`](#handling-notnullintegrityconstraintviolationerror)
    - [Handling `QueueTimeoutError`](#handling-queuetimeouterror)
    - [Handling `SocketTimeoutError`](#handling-sockettimeouterror)
    - [Handling `StatementCancelledError`](#handling-statementcancellederror)
    - [Handling `StatementTimeoutError`](#handling-statementtimeouterror)
    - [Handling `UniqueIntegrityConstraintViolationError`](#handling-uniqueintegrityconstraintviolationerror)
    - [Handling `TupleMovedToAnotherPartitionError`](#handling-tuplemovedtoanotherpartitionerror)
  - [Migrations](#migrations)
  - [Types](#types)
  - [Debugging](#debugging)
    - [Logging](#logging)
    - [Capture stack trace](#capture-stack-trace)
    - [Tracing](#tracing)
  - [Syntax Highlighting](#syntax-highlighting)
    - [VS Code Syntax Highlighting Extension](#vs-code-syntax-highlighting-extension)

## About Slonik

### Battle-Tested

Slonik began as a collection of utilities designed for working with [`node-postgres`](https://github.com/brianc/node-postgres). It continues to use `node-postgres` driver as it provides a robust foundation for interacting with PostgreSQL. However, what once was a collection of utilities has since grown into a framework that abstracts repeating code patterns, protects against unsafe connection handling and value interpolation, and provides a rich debugging experience.

Slonik has been [battle-tested](https://medium.com/@gajus/lessons-learned-scaling-postgresql-database-to-1-2bn-records-month-edc5449b3067) with large data volumes and queries ranging from simple CRUD operations to data-warehousing needs.

### Origin of the name

![Slonik](./.README/postgresql-elephant.png)

**"Słonik"** is a Polish diminutive of **"słoń,"** meaning “little elephant” or “baby elephant.” The word **"słoń"** itself comes from Proto-Slavic \*_slonъ_, which was likely borrowed from a Germanic language and may ultimately trace back to Latin.

### Repeating code patterns and type safety

Among the primary reasons for developing Slonik, was the motivation to reduce the repeating code patterns and add a level of type safety. This is primarily achieved through the methods such as `one`, `many`, etc. But what is the issue? It is best illustrated with an example.

Suppose the requirement is to write a method that retrieves a resource ID given values defining (what we assume to be) a unique constraint. If we did not have the aforementioned helper methods available, then it would need to be written as:

```ts
import { type DatabaseConnection } from "slonik";

type DatabaseRecordIdType = number;

const getFooIdByBar = async (
  connection: DatabaseConnection,
  bar: string,
): Promise<DatabaseRecordIdType> => {
  const fooResult = await connection.query(sql.typeAlias("id")`
    SELECT id
    FROM foo
    WHERE bar = ${bar}
  `);

  if (fooResult.rowCount === 0) {
    throw new Error("Resource not found.");
  }

  if (fooResult.rowCount > 1) {
    throw new Error("Data integrity constraint violation.");
  }

  return fooResult.rows[0].id;
};
```

`oneFirst` method abstracts all of the above logic into:

```ts
import { type DatabaseConnection } from "slonik";

const getFooIdByBar = (
  connection: DatabaseConnection,
  bar: string,
): Promise<DatabaseRecordIdType> => {
  return connection.oneFirst(sql.typeAlias("id")`
    SELECT id
    FROM foo
    WHERE bar = ${bar}
  `);
};
```

`oneFirst` throws:

- `NotFoundError` if query returns no rows
- `DataIntegrityError` if query returns multiple rows
- `DataIntegrityError` if query returns multiple columns

In the absence of helper methods, the overhead of repeating code becomes particularly visible when writing routines where multiple queries depend on the proceeding query results. Using methods with inbuilt assertions ensures that in case of an error, the error points to the source of the problem. In contrast, unless assertions for all possible outcomes are typed out as in the previous example, the unexpected result of the query will be fed to the next operation. If you are lucky, the next operation will simply break; if you are unlucky, you are risking data corruption and hard-to-locate bugs.

Furthermore, using methods that guarantee the shape of the results allows us to leverage static type checking and catch some of the errors even before executing the code, e.g.

```ts
// This is not valid, because `fooId` is an array

const fooId = await connection.many(sql.typeAlias("id")`
  SELECT id
  FROM foo
  WHERE bar = ${bar}
`);

await connection.query(sql.typeAlias("void")`
  DELETE FROM baz
  WHERE foo_id = ${fooId}
`);
```

Static type check of the above example will produce an error as the `fooId` is guaranteed to be an array and binding of the last query is expecting a primitive value.

### Protecting against unsafe connection handling

Slonik only allows to check out a connection for the duration of the promise routine supplied to the `pool#connect()` method.

The primary reason for implementing _only_ this connection pooling method is because the alternative is inherently unsafe, e.g.

```ts
// This is not valid Slonik API

const main = async () => {
  const connection = await pool.connect();

  await connection.query(sql.typeAlias("foo")`SELECT foo()`);

  await connection.release();
};
```

In this example, if `SELECT foo()` produces an error, then connection is never released, i.e. the connection hangs indefinitely.

A fix to the above is to ensure that `connection#release()` is always called, i.e.

```ts
// This is not valid Slonik API

const main = async () => {
  const connection = await pool.connect();

  let lastExecutionResult;

  try {
    lastExecutionResult = await connection.query(sql.typeAlias("foo")`SELECT foo()`);
  } finally {
    await connection.release();
  }

  return lastExecutionResult;
};
```

Slonik abstracts the latter pattern into `pool#connect()` method.

```ts
const main = () => {
  return pool.connect((connection) => {
    return connection.query(sql.typeAlias("foo")`SELECT foo()`);
  });
};
```

Using this pattern, we guarantee that connection is always released as soon as the `connect()` routine resolves or is rejected.

#### Resetting connection state

After the connection is released, Slonik resets the connection state. This is to prevent connection state from leaking between queries.

The default behaviour is to execute `DISCARD ALL` command. This behaviour can be adjusted by configuring `resetConnection` routine, e.g.

```ts
import { createPool, sql } from "slonik";
import { createPgDriverFactory } from "@slonik/pg-driver";

const pool = await createPool("postgres://", {
  driverFactory: createPgDriverFactory(),
  resetConnection: async (connection) => {
    await connection.query("DISCARD ALL");
  },
});
```

> [!NOTE]
> Resetting a connection is a heavy operation. Depending on the application requirements, it may make sense to disable connection reset, e.g.
>
> ```ts
> import { createPool } from "slonik";
> import { createPgDriverFactory } from "@slonik/pg-driver";
>
> const pool = await createPool("postgres://", {
>   driverFactory: createPgDriverFactory(),
>   resetConnection: async () => {},
> });
> ```

### Protecting against unsafe transaction handling

Just like in the [unsafe connection handling](#protecting-against-unsafe-connection-handling) example, Slonik only allows to create a transaction for the duration of the promise routine supplied to the `connection#transaction()` method.

```ts
connection.transaction(async (transactionConnection) => {
  await transactionConnection.query(sql.typeAlias("void")`INSERT INTO foo (bar) VALUES ('baz')`);
  await transactionConnection.query(sql.typeAlias("void")`INSERT INTO qux (quux) VALUES ('quuz')`);
});
```

This pattern ensures that the transaction is either committed or aborted the moment the promise is either resolved or rejected.

A query that uses `transactionConnection` either runs inside of the transaction or does not run at all:

- If the promise is rejected while other queries of the transaction are waiting (e.g. because one of the queries in `Promise.all` failed), then the queries that have not started are rejected with `UnexpectedStateError`.
- If the promise is resolved while queries of the transaction are in progress (e.g. because of a missing `await`), then the transaction waits for them before it is committed. If any of them fails, then the transaction is aborted.

If a query fails, then PostgreSQL aborts the entire transaction, even if the promise is resolved, e.g. because the error was caught. The transaction is then rejected with `UnexpectedStateError` (the `cause` is the error of the query), because none of its changes were saved. To recover from a failed query, run it in a [nested transaction](#transaction-nesting) and catch the error of the nested transaction:

```ts
import { UniqueIntegrityConstraintViolationError } from "slonik";

await connection.transaction(async (transactionConnection) => {
  await transactionConnection.query(sql.typeAlias("void")`INSERT INTO foo (bar) VALUES ('baz')`);

  try {
    await transactionConnection.transaction(async (nestedTransactionConnection) => {
      await nestedTransactionConnection.query(
        sql.typeAlias("void")`INSERT INTO qux (quux) VALUES ('quuz')`,
      );
    });
  } catch (error) {
    if (!(error instanceof UniqueIntegrityConstraintViolationError)) {
      throw error;
    }
  }
});
```

> [!NOTE]
> If you receive an error `UnexpectedForeignConnectionError`, then you are trying to execute a query using a connection that is not associated with the transaction. This error is thrown to prevent accidental unsafe transaction handling, e.g.
>
> ```ts
> pool.transaction(async (transactionConnection) => {
>   await pool.query(sql.typeAlias("void")`INSERT INTO foo (bar) VALUES ('baz')`);
> });
> ```
>
> In this example, the query is executed using the `connection` that is not associated with the transaction. This is unsafe because the query is not part of the transaction and will not be rolled back if the transaction is aborted.
>
> The check applies only while the transaction is open. Async work that is started inside of the transaction but runs after the transaction has been committed or rolled back (e.g. a deferred side effect or a [`commit` event](#transaction-events) listener) can use any connection.
>
> If a query is meant to run outside of the transaction (e.g. an audit log entry that must persist even if the transaction is rolled back), wrap it in `runOutsideTransaction`:
>
> ```ts
> import { runOutsideTransaction } from "slonik";
>
> pool.transaction(async (transactionConnection) => {
>   await runOutsideTransaction(async () => {
>     await pool.query(sql.typeAlias("void")`INSERT INTO audit_log (event) VALUES ('baz')`);
>   });
> });
> ```
>
> The check can be disabled for all queries by setting `foreignConnections` to `"allow"` in the `ClientConfiguration`.

### Protecting against unsafe value interpolation

[SQL injections](https://en.wikipedia.org/wiki/SQL_injection) are one of the most well known attack vectors. Some of the [biggest data leaks](https://en.wikipedia.org/wiki/SQL_injection#Examples) were the consequence of improper user-input handling. In general, SQL injections are easily preventable by using parameterization and by restricting database permissions, e.g.

```ts
// This is not valid Slonik API

connection.query("SELECT $1", [userInput]);
```

In this example, the query text (`SELECT $1`) and parameters (`userInput`) are passed separately to the PostgreSQL server where the parameters are safely substituted into the query. This is a safe way to execute a query using user-input.

The vulnerabilities appear when developers cut corners or when they do not know about parameterization, i.e. there is a risk that someone will instead write:

```ts
// This is not valid Slonik API

connection.query("SELECT '" + userInput + "'");
```

As evident by the history of the data leaks, this happens more often than anyone would like to admit. This security vulnerability is especially a significant risk in Node.js community, where a predominant number of developers are coming from frontend and have not had training working with RDBMSes. Therefore, one of the key selling points of Slonik is that it adds multiple layers of protection to prevent unsafe handling of user input.

To begin with, Slonik does not allow running plain-text queries.

```ts
// This is not valid Slonik API

connection.query("SELECT 1");
```

Query methods only accept queries constructed using the `sql` tagged template literal, so TypeScript rejects the above invocation.

This means that the only way to run a query is by constructing it using [`sql` tagged template literal](#tagged-template-literals), e.g.

```ts
connection.query(sql.unsafe`SELECT 1`);
```

To add a parameter to the query, user must use [template literal placeholders](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Template_literals#Description), e.g.

```ts
connection.query(sql.unsafe`SELECT ${userInput}`);
```

Slonik takes over from here and constructs a query with value bindings, and sends the resulting query text and parameters to PostgreSQL. There is no other way of passing parameters to the query – this adds a strong layer of protection against accidental unsafe user input handling due to limited knowledge of the SQL client API.

As Slonik restricts user's ability to generate and execute dynamic SQL, it provides helper functions used to generate fragments of the query and the corresponding value bindings, e.g. [`sql.identifier`](#sqlidentifier), [`sql.join`](#sqljoin) and [`sql.unnest`](#sqlunnest). These methods generate tokens that the query executor interprets to construct a safe query, e.g.

```ts
connection.query(sql.unsafe`
  SELECT ${sql.identifier(["foo", "a"])}
  FROM (
    VALUES
    (
      ${sql.join(
        [
          sql.join(["a1", "b1", "c1"], sql.fragment`, `),
          sql.join(["a2", "b2", "c2"], sql.fragment`, `),
        ],
        sql.fragment`), (`,
      )}
    )
  ) foo(a, b, c)
  WHERE foo.b IN (${sql.join(["c1", "a2"], sql.fragment`, `)})
`);
```

This (contrived) example generates a query equivalent to:

```sql
SELECT "foo"."a"
FROM (
  VALUES
    ($1, $2, $3),
    ($4, $5, $6)
) foo(a, b, c)
WHERE foo.b IN ($7, $8)
```

This query is executed with the parameters provided by the user.

To sum up, Slonik is designed to prevent accidental creation of queries vulnerable to SQL injections.

## Usage

### Connection URI

Slonik client is configured using a custom connection URI (DSN).

```json
{
  "context": {
    "package": "slonik",
    "poolId": "1",
    "connectionId": "3",
    "queryId": "4",
    "sql": "SELECT cinema_id \"cinemaId\", target_data \"targetData\" FROM cinema_data_task WHERE id = $1",
    "stackTrace": [
      "node:internal/process/task_queues:104:5",
      "file:///src/bin/commands/do-cinema-data-tasks.js:603:26"
    ],
    "values": [17953947],
    "logLevel": 20
  },
  "message": "executing query",
  "sequence": "0",
  "time": 1798179301029,
  "version": "2.0.0"
}
```

Supported parameters:

| Name               | Meaning                                                                                                                                                       | Default   |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| `application_name` | [`application_name`](https://www.postgresql.org/docs/current/libpq-connect.html#LIBPQ-CONNECT-APPLICATION-NAME)                                               |           |
| `options`          | [`options`](https://www.postgresql.org/docs/current/libpq-connect.html#LIBPQ-CONNECT-OPTIONS)                                                                 |           |
| `sslcert`          | The location of the [certificate](https://www.postgresql.org/docs/current/libpq-ssl.html#LIBPQ-SSL-CLIENTCERT).                                               | -         |
| `sslkey`           | The location of the private key of the [certificate](https://www.postgresql.org/docs/current/libpq-ssl.html#LIBPQ-SSL-CLIENTCERT).                            | -         |
| `sslmode`          | [`sslmode`](https://www.postgresql.org/docs/current/libpq-ssl.html#LIBPQ-SSL-PROTECTION) (supported values: `disable`, `no-verify`, `require`, `verify-full`) | `disable` |
| `sslrootcert`      | The location of the [root certificate](https://www.postgresql.org/docs/current/libpq-ssl.html#LIBPQ-SSL-CERTIFICATES) file.                                   |           |

> [!NOTE]
> Unless listed above, other [libpq parameters](https://www.postgresql.org/docs/current/libpq-connect.html#LIBPQ-PARAMKEYWORDS) are not supported.

> [!NOTE]
> `sslmode=require` is equivalent to `sslmode=verify-full`, i.e. unlike `libpq`, Slonik verifies the certificate of the server, including its host name. Use `sslmode=no-verify` to encrypt the connection without verifying the certificate.

Examples of valid DSNs:

```text
postgresql://
postgresql://localhost
postgresql://localhost:5432
postgresql://localhost/foo
postgresql://foo@localhost
postgresql://foo:bar@localhost
postgresql://foo@localhost/bar?application_name=baz
```

Unix-domain socket connection is chosen if the host looks like an absolute path name.

```text
postgresql:///dbname?host=/var/lib/postgresql
postgresql://%2Fvar%2Flib%2Fpostgresql/dbname
```

If the host is not specified, then the `PGHOST` environment variable is used (or `localhost`, if it is not defined).

Other configurations are available through the [`clientConfiguration` parameter](https://github.com/gajus/slonik#api).

#### Dynamic passwords

The `password` configuration option supports async callbacks, enabling IAM-based database authentication (AWS RDS IAM, GCP Cloud SQL IAM, Azure AD tokens) where credentials expire and must be refreshed per connection.

```ts
import { createPool } from "slonik";
import { createPgDriverFactory } from "@slonik/pg-driver";
import { generateRdsAuthToken } from "./iam.js";

const pool = await createPool(
  "postgres://iam_user@mydb.us-east-1.rds.amazonaws.com:5432/mydb?sslmode=require",
  {
    driverFactory: createPgDriverFactory(),
    password: async () => generateRdsAuthToken(),
  },
);
```

When provided, the `password` option overrides any password in the connection URI. It accepts a static string or a callback returning a string (sync or async). The callback is invoked by the underlying `pg` driver each time a new connection is established.

### Create connection

Use `createPool` to create a connection pool, e.g.

```ts
import { createPool } from "slonik";
import { createPgDriverFactory } from "@slonik/pg-driver";

const pool = await createPool("postgres://", {
  driverFactory: createPgDriverFactory(),
});
```

> [!NOTE]
> If you are new to Slonik, then you should read [Integrating Slonik with Express.js](https://dev.to/gajus/integrating-slonik-with-expressjs-33kn).

Instance of Slonik connection pool can be then used to create a new connection, e.g.

```ts
pool.connect(async (connection) => {
  await connection.query(sql.typeAlias("id")`SELECT 1 AS id`);
});
```

The connection will be kept alive until the promise resolves (the result of the method supplied to `connect()`).

Refer to [query method](#query-methods) documentation to learn about the connection methods.

If you do not require having a persistent connection to the same backend, then you can directly use `pool` to run queries, e.g.

```ts
pool.query(sql.typeAlias("id")`SELECT 1 AS id`);
```

Beware that in the latter example, the connection picked to execute the query is a random connection from the connection pool, i.e. using the latter method (without explicit `connect()`) does not guarantee that multiple queries will refer to the same backend.

### End connection pool

Use `pool.end()` to close all connections and prevent creation of new connections.

The result of `pool.end()` is a promise that is resolved when all connections are closed. The queries that are in progress have `gracefulTerminationTimeout` to complete.

```ts
import { createPool, sql } from "slonik";
import { createPgDriverFactory } from "@slonik/pg-driver";

const pool = await createPool("postgres://", {
  driverFactory: createPgDriverFactory(),
});

const main = async () => {
  await pool.query(sql.unsafe`
    SELECT 1 AS id
  `);

  await pool.end();
};

main();
```

> [!IMPORTANT]
> `pool.end()` does not wait for active transactions and `pool.connect()` routines. The queries that they execute after the pool is ended fail. Wait for them before calling `pool.end()`.

If the pool is used only in one scope (e.g. in a script or in a test), declare it using [`await using`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/await_using). The pool is then ended when the scope exits, including when it exits because of an error, e.g.

```ts
import { createPool, sql } from "slonik";

const main = async () => {
  await using pool = await createPool("postgres://");

  await pool.query(sql.unsafe`SELECT 1`);
};

await main();
```

### Describing the current state of the connection pool

Use `pool.state()` to find out if pool is alive and how many connections are active and idle, and how many clients are waiting for a connection.

```ts
import { createPool } from "slonik";
import { createPgDriverFactory } from "@slonik/pg-driver";

const pool = await createPool("postgres://", {
  driverFactory: createPgDriverFactory(),
});

const main = async () => {
  pool.state();

  // {
  //   acquiredConnections: 0,
  //   idleConnections: 0,
  //   pendingConnections: 0,
  //   pendingDestroyConnections: 0,
  //   pendingReleaseConnections: 0,
  //   state: 'ACTIVE',
  //   waitingClients: 0,
  // }

  await pool.connect(async () => {
    pool.state();

    // {
    //   acquiredConnections: 1,
    //   idleConnections: 0,
    //   pendingConnections: 0,
    //   pendingDestroyConnections: 0,
    //   pendingReleaseConnections: 0,
    //   state: 'ACTIVE',
    //   waitingClients: 0,
    // }
  });

  // The connection is being reset. It becomes idle once this is done.
  pool.state();

  // {
  //   acquiredConnections: 0,
  //   idleConnections: 0,
  //   pendingConnections: 0,
  //   pendingDestroyConnections: 0,
  //   pendingReleaseConnections: 1,
  //   state: 'ACTIVE',
  //   waitingClients: 0,
  // }

  await pool.end();

  pool.state();

  // {
  //   acquiredConnections: 0,
  //   idleConnections: 0,
  //   pendingConnections: 0,
  //   pendingDestroyConnections: 0,
  //   pendingReleaseConnections: 0,
  //   state: 'ENDED',
  //   waitingClients: 0,
  // }
};

main();
```

### API

```ts
/**
 * @param connectionUri PostgreSQL [Connection URI](https://www.postgresql.org/docs/current/libpq-connect.html#LIBPQ-CONNSTRING).
 */
declare function createPool(
  connectionUri: string,
  clientConfiguration?: ClientConfigurationInput,
): Promise<DatabasePool>;

/**
 * @property captureStackTrace Dictates whether to capture stack trace before executing query. Middlewares access stack trace through query execution context. (Default: false)
 * @property connectionRetryLimit Number of times to retry establishing a new connection. (Default: 3)
 * @property connectionTimeout Timeout (in milliseconds) after which an error is raised if connection cannot be established. (Default: 5000)
 * @property dangerouslyAllowForeignConnections (Deprecated: use foreignConnections: "allow") Allow using connections that are not associated with the transaction. (Default: false)
 * @property driverFactory Overrides the default DriverFactory. (Default: "pg" driver factory)
 * @property foreignConnections What to do when a query that runs while a transaction is open uses a connection that is not associated with the transaction: "reject" throws `UnexpectedForeignConnectionError`, "allow" runs the query outside of the transaction. See [Protecting against unsafe transaction handling](#protecting-against-unsafe-transaction-handling). (Default: "reject")
 * @property gracefulTerminationTimeout Timeout (in milliseconds) that kicks in after a connection with an active query is requested to end, or an active query is [cancelled](#cancelling-a-query). This is the amount of time that is allowed for query to complete before terminating it. (Default: 5000)
 * @property idleInTransactionSessionTimeout Timeout (in milliseconds) after which the database closes a connection that is idle inside of an open transaction. The transaction then fails with `IdleTransactionTimeoutError`. Use 'DISABLE_TIMEOUT' constant to disable the timeout. (Default: 60000)
 * @property idleTimeout Timeout (in milliseconds) after which idle clients are closed. The pool keeps `minPoolSize` clients open. Use 'DISABLE_TIMEOUT' constant to disable the timeout. (Default: 5000)
 * @property interceptors An array of [Slonik interceptors](https://github.com/gajus/slonik#interceptors).
 * @property maximumConnectionAge The maximum age of a connection allowed in the pool. After this age, the connection will be destroyed. Use 'DISABLE_TIMEOUT' constant to disable the timeout. (Default: 30 minutes)
 * @property maximumPoolSize (Deprecated: use maxPoolSize) Do not allow more than this many connections. (Default: 10)
 * @property maxPoolSize Do not allow more than this many connections. (Default: 10)
 * @property minimumPoolSize (Deprecated: use minPoolSize) Ensure that at least this many connections are available in the pool. (Default: 0)
 * @property minPoolSize Ensure that at least this many connections are available in the pool. (Default: 0)
 * @property password Overrides the password in the connection URI. Accepts a string, or a callback (sync or async) that is invoked for every new connection. See [Dynamic passwords](#dynamic-passwords).
 * @property poolName Human-readable identifier for distinguishing multiple pools within the same application, e.g. "read", "write", "replica-us-east-1".
 * @property queryRetryLimit Number of times to retry a query outside a transaction after a Transaction Rollback class error. (Default: 5) This option does not apply to streams. Retrying a transaction can still call the stream handler again.
 * @property queueTimeout Timeout (in milliseconds) after which an error ([`QueueTimeoutError`](#handling-queuetimeouterror)) is raised if the pool is full and no connection becomes available. The error is not retried (`connectionRetryLimit` applies to establishing a connection). Use 'DISABLE_TIMEOUT' constant to disable the timeout. (Default: 'DISABLE_TIMEOUT')
 * @property resetConnection Routine that is invoked to reset the connection after it is released. (Default: executes `DISCARD ALL`) See [Resetting connection state](#resetting-connection-state).
 * @property socketTimeout Timeout (in milliseconds) after which the connection is closed if the server does not send any data while a query is in progress, e.g. because a proxy stopped forwarding traffic without closing the connection. The query fails with [`SocketTimeoutError`](#handling-sockettimeouterror). See [Closing stalled connections](#closing-stalled-connections). Use 'DISABLE_TIMEOUT' constant to disable the timeout. (Default: 'DISABLE_TIMEOUT')
 * @property ssl [tls.connect options](https://nodejs.org/api/tls.html#tlsconnectoptions-callback)
 * @property statementTimeout Timeout (in milliseconds) after which database is instructed to abort the query. Can be overridden [for a query](#query-options). Use 'DISABLE_TIMEOUT' constant to disable the timeout. (Default: 60000)
 * @property tracing Controls whether Slonik creates OpenTelemetry spans. See [Tracing](#tracing). (Default: false)
 * @property transactionRetryLimit Number of times a transaction failing with Transaction Rollback class error is retried. (Default: 5)
 * @property typeParsers An array of [Slonik type parsers](https://github.com/gajus/slonik#type-parsers).
 */
type ClientConfigurationInput = {
  captureStackTrace?: boolean;
  connectionRetryLimit?: number;
  connectionTimeout?: number | "DISABLE_TIMEOUT";
  dangerouslyAllowForeignConnections?: boolean; // deprecated, use foreignConnections: 'allow'
  driverFactory?: DriverFactory;
  foreignConnections?: "allow" | "reject";
  gracefulTerminationTimeout?: number;
  idleInTransactionSessionTimeout?: number | "DISABLE_TIMEOUT";
  idleTimeout?: number | "DISABLE_TIMEOUT";
  interceptors?: readonly Interceptor[];
  maximumConnectionAge?: number | "DISABLE_TIMEOUT";
  maximumPoolSize?: number; // deprecated, use maxPoolSize
  maxPoolSize?: number;
  minimumPoolSize?: number; // deprecated, use minPoolSize
  minPoolSize?: number;
  password?: string | (() => Promise<string> | string);
  poolName?: string;
  queryRetryLimit?: number;
  queueTimeout?: number | "DISABLE_TIMEOUT";
  resetConnection?: (basicConnection: BasicConnection) => Promise<void>;
  socketTimeout?: number | "DISABLE_TIMEOUT";
  ssl?: tls.ConnectionOptions;
  statementTimeout?: number | "DISABLE_TIMEOUT";
  tracing?: boolean;
  transactionRetryLimit?: number;
  typeParsers?: readonly DriverTypeParser[];
};

type BasicConnection = {
  readonly query: (query: string) => Promise<void>;
};
```

Example:

```ts
import { createPool } from "slonik";
import { createPgDriverFactory } from "@slonik/pg-driver";

const pool = await createPool("postgres://", {
  driverFactory: createPgDriverFactory(),
});

await pool.query(sql.typeAlias("id")`SELECT 1 AS id`);
```

### Default configuration

#### Default interceptors

None.

Read: [Community interceptors](#community-interceptors).

#### Default type parsers

These type parsers are enabled by default:

| Type name     | Implementation                                            |
| ------------- | --------------------------------------------------------- |
| `date`        | Produces a literal date as a string (format: YYYY-MM-DD). |
| `int8`        | Produces a `bigint`.                                      |
| `interval`    | Produces interval in seconds.                             |
| `numeric`     | Produces a float.                                         |
| `timestamp`   | Produces a unix timestamp (in milliseconds).              |
| `timestamptz` | Produces a unix timestamp (in milliseconds).              |

To disable the default type parsers, pass an empty array, e.g.

```ts
import { createPool } from "slonik";

await createPool("postgres://", {
  typeParsers: [],
});
```

You can create default type parser collection using `createTypeParserPreset`, e.g.

```ts
import { createPool, createTypeParserPreset } from "slonik";
import { createPgDriverFactory } from "@slonik/pg-driver";

await createPool("postgres://", {
  driverFactory: createPgDriverFactory(),
  typeParsers: [...createTypeParserPreset()],
});
```

#### Default timeouts

There are 6 types of configurable timeouts:

| Configuration                     | Description                                                                                                                                                                                                                                                                                                      | Default           |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| `connectionTimeout`               | Timeout (in milliseconds) after which an error is raised if connection cannot be established.                                                                                                                                                                                                                    | 5000              |
| `idleInTransactionSessionTimeout` | Timeout (in milliseconds) after which the database closes a connection that is idle inside of an open transaction. Use 'DISABLE_TIMEOUT' constant to disable the timeout.                                                                                                                                        | 60000             |
| `idleTimeout`                     | Timeout (in milliseconds) after which idle clients are closed. The pool keeps `minPoolSize` clients open. Use 'DISABLE_TIMEOUT' constant to disable the timeout.                                                                                                                                                 | 5000              |
| `queueTimeout`                    | Timeout (in milliseconds) after which an error ([`QueueTimeoutError`](#handling-queuetimeouterror)) is raised if the pool is full and no connection becomes available. Use 'DISABLE_TIMEOUT' constant to disable the timeout.                                                                                    | `DISABLE_TIMEOUT` |
| `socketTimeout`                   | Timeout (in milliseconds) after which the connection is closed ([`SocketTimeoutError`](#handling-sockettimeouterror)) if the server does not send any data while a query is in progress. See [Closing stalled connections](#closing-stalled-connections). Use 'DISABLE_TIMEOUT' constant to disable the timeout. | `DISABLE_TIMEOUT` |
| `statementTimeout`                | Timeout (in milliseconds) after which database is instructed to abort the query. Use 'DISABLE_TIMEOUT' constant to disable the timeout.                                                                                                                                                                          | 60000             |

Slonik sets aggressive timeouts by default. These timeouts are designed to provide safe interface to the database. These timeouts might not work for all programs. If your program has long running statements, consider adjusting timeouts just for those statements instead of changing the defaults, e.g.

```ts
await pool.query(sql.typeAlias("void")`REFRESH MATERIALIZED VIEW report`, {
  statementTimeout: 600_000,
});
```

Read: [Query options](#query-options).

#### Closing stalled connections

A connection can stop answering without being closed, e.g. when a proxy, a connector or a network device stops forwarding traffic. `statementTimeout` does not help, because the server may never receive the query, and neither does TCP keepalive when the connection goes through a proxy or a Unix socket. A query on such a connection waits forever, and so does every query that waits for its connection, unless `queueTimeout` is set.

`socketTimeout` closes the connection if the server does not send any data for that long while a query is in progress or a stream fetches rows. The query fails with [`SocketTimeoutError`](#handling-sockettimeouterror), and the pool replaces the connection.

```ts
import { createPool } from "slonik";

const pool = await createPool("postgres://", {
  // Longer than the longest time a query runs without returning any rows.
  socketTimeout: 90_000,
  statementTimeout: 60_000,
});
```

The timeout measures silence, not duration: it restarts whenever data arrives, so a query that keeps returning rows, or a stream that keeps fetching them, is not closed however long it runs. It does not apply while a connection is idle (in the pool, or held between queries, e.g. while a transaction runs application code), or while a stream waits for its consumer. Set it higher than the longest time a query runs without returning any data, e.g. higher than `statementTimeout`, so that the server cancels long queries first. A query that has its own [`statementTimeout`](#query-options) does not require a higher `socketTimeout`: the server has to send data within the sum of the two.

#### Known limitations of using pg-native with Slonik

`pg-native` is not officially supported by Slonik.

### Checking out a client from the connection pool

Slonik only allows to check out a connection for the duration of the promise routine supplied to the `pool#connect()` method.

```ts
import { createPool } from "slonik";
import { createPgDriverFactory } from "@slonik/pg-driver";

const pool = await createPool("postgres://localhost", {
  driverFactory: createPgDriverFactory(),
});

const result = await pool.connect(async (connection) => {
  await connection.query(sql.typeAlias("id")`SELECT 1 AS id`);
  await connection.query(sql.typeAlias("id")`SELECT 2 AS id`);

  return "foo";
});

result;
// 'foo'
```

Connection is released back to the pool after the promise produced by the function supplied to `connect()` method is resolved. If the promise is rejected, then the connection is closed, because the function can leave it in any state.

Read: [Protecting against unsafe connection handling](#protecting-against-unsafe-connection-handling).

### Events

The `DatabasePool` extends `DatabasePoolEventEmitter` and exposes the following events:

- `error`: `(error: SlonikError) => void` – emitted when a query (including `stream`) fails with a [`SlonikError`](#error-handling). Errors thrown by your own code (e.g. a type parser, an interceptor or a stream handler) are not emitted.

```ts
import { createPool } from "slonik";
import { createPgDriverFactory } from "@slonik/pg-driver";

const pool = await createPool("postgres://localhost", {
  driverFactory: createPgDriverFactory(),
});

pool.on("error", (error) => {
  console.error(error);
});
```

## How are they different?

### <code>pg</code> vs <code>slonik</code>

[`pg`](https://github.com/brianc/node-postgres) is built intentionally to provide unopinionated, minimal abstraction and encourages use of other modules to implement convenience methods.

Slonik is built on top of `pg` and it provides convenience methods for [building queries](#value-placeholders) and [querying data](#query-methods).

Work on `pg` began on [Tue Sep 28 22:09:21 2010](https://github.com/brianc/node-postgres/commit/cf637b08b79ef93d9a8b9dd2d25858aa7e9f9bdc). It is authored by [Brian Carlson](https://github.com/brianc).

### <code>pg-promise</code> vs <code>slonik</code>

As the name suggests, [`pg-promise`](https://github.com/vitaly-t/pg-promise) was originally built to enable use of `pg` module with promises (at the time, `pg` only supported Continuation Passing Style (CPS), i.e. callbacks). Since then `pg-promise` added features for connection/ transaction handling, a powerful query-formatting engine and a declarative approach to handling query results.

The primary difference between Slonik and `pg-promise`:

- Slonik does not allow to execute raw text queries. Slonik queries can only be constructed using [`sql` tagged template literals](#tagged-template-literals). This design [protects against unsafe value interpolation](#protecting-against-unsafe-value-interpolation).
- Slonik implements [interceptor API](#interceptors) (middleware). Middlewares allow to modify connection handling, override queries and modify the query results. Example Slonik interceptors include [field name transformation](./packages/slonik-interceptor-field-name-transformation), [query cache](./packages/slonik-interceptor-query-cache) and [query logging](./packages/slonik-interceptor-query-logging).

> [!NOTE]
> Author of `pg-promise` has [objected to the above claims](https://github.com/gajus/slonik/issues/122). I have removed a difference that was clearly wrong. I maintain that the above two differences remain valid differences: even though `pg-promise` might have substitute functionality for variable interpolation and interceptors, it implements them in a way that does not provide the same benefits that Slonik provides, namely: guaranteed security and support for extending library functionality using multiple plugins.

Other differences are primarily in how the equivalent features are implemented, e.g.

| `pg-promise`                                                                             | Slonik                                                                                                                                                                           |
| ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Custom type formatting](https://github.com/vitaly-t/pg-promise#custom-type-formatting). | Not available in Slonik. The current proposal is to create an interceptor that would have access to the [query fragment constructor](https://github.com/gajus/slonik/issues/21). |
| [formatting filters](https://github.com/vitaly-t/pg-promise#nested-named-parameters)     | Slonik tagged template [value expressions](https://github.com/gajus/slonik#value-placeholders) to construct query fragments and bind parameter values.                           |
| [Query files](https://github.com/vitaly-t/pg-promise#query-files).                       | Use [`slonik-sql-tag-raw`](./packages/slonik-sql-tag-raw).                                                                                                                       |
| [Tasks](https://github.com/vitaly-t/pg-promise#tasks).                                   | Use [`pool.connect`](https://github.com/gajus/slonik#create-connection).                                                                                                         |
| Configurable transactions.                                                               | Use the [options of `transaction`](https://github.com/gajus/slonik#transaction-modes).                                                                                           |
| Events.                                                                                  | Use [interceptors](https://github.com/gajus/slonik#interceptors).                                                                                                                |

When weighting which abstraction to use, it would be unfair not to consider that `pg-promise` is a mature project with dozens of contributors. Meanwhile, Slonik is a young project (started in March 2017) that until recently was developed without active community input. However, if you do support the unique features that Slonik adds, the opinionated API design, and are not afraid of adopting a technology in its young days, then I warmly invite you to adopt Slonik and become a contributor to what I intend to make the standard PostgreSQL client in the Node.js community.

Work on `pg-promise` began [Wed Mar 4 02:00:34 2015](https://github.com/vitaly-t/pg-promise/commit/78fb80f638e7f28b301f75576701536d6b638f31). It is authored by [Vitaly Tomilov](https://github.com/vitaly-t).

### <code>postgres</code> vs <code>slonik</code>

[`postgres`](https://github.com/porsager/postgres) recently gained in popularity due to its performance benefits when compared to `pg`. In terms of API, it has a pretty bare-bones API that heavily relies on using ES6 tagged templates and abstracts away many concepts of connection pool handling. While `postgres` API might be preferred by some, projects that already use `pg` may have difficulty migrating.

## Type parsers

Type parsers describe how to parse PostgreSQL types.

```ts
type DriverTypeParser<T = unknown> = {
  readonly name: string;
  readonly parse: (value: string) => T;
};
```

Example:

```ts
import { type DriverTypeParser } from "slonik";

const int8TypeParser: DriverTypeParser<number> = {
  name: "int8",
  parse: (value) => {
    return Number.parseInt(value, 10);
  },
};
```

> [!NOTE]
> Unlike [`pg-types`](https://github.com/brianc/node-pg-types) that uses OIDs to identify types, Slonik identifies types using their names.

Use this query to find type names:

```sql
SELECT typname
FROM pg_type
ORDER BY typname ASC
```

Type parsers are configured using [`typeParsers` client configuration](#api).

Read: [Default type parsers](#default-type-parsers).

### Built-in type parsers

| Type name     | Implementation                                            | Factory function name                   |
| ------------- | --------------------------------------------------------- | --------------------------------------- |
| `date`        | Produces a literal date as a string (format: YYYY-MM-DD). | `createDateTypeParser`                  |
| `int8`        | Produces a `bigint`.                                      | `createBigintTypeParser`                |
| `interval`    | Produces interval in seconds.                             | `createIntervalTypeParser`              |
| `numeric`     | Produces a float.                                         | `createNumericTypeParser`               |
| `timestamp`   | Produces a unix timestamp (in milliseconds).              | `createTimestampTypeParser`             |
| `timestamptz` | Produces a unix timestamp (in milliseconds).              | `createTimestampWithTimeZoneTypeParser` |

Built-in type parsers can be created using the exported factory functions, e.g.

```ts
import { createTimestampTypeParser } from "slonik";

createTimestampTypeParser();

// {
//   name: 'timestamp',
//   parse: (value) => {
//     return value === null ? value : Date.parse(value + ' UTC');
//   }
// }
```

### Big integers inside JSON values

The `int8` type parser returns a JavaScript `bigint` for a PostgreSQL `bigint` column. This type parser does not apply to values inside `json` or `jsonb` columns. With the default PostgreSQL driver, JSON numbers are parsed as JavaScript numbers and integers outside the safe integer range may lose precision.

To preserve an integer exactly inside a JSON object, cast it to `text` before constructing the JSON in the database:

```ts
const value = 9_007_199_254_740_999n;

const result = await pool.oneFirst(sql.unsafe`
  SELECT json_build_object('id', ${value}::bigint::text)
`);

// { id: '9007199254740999' }
```

The JSON field is now a string and can be converted to `BigInt` explicitly by the consumer if needed. The same approach works with `jsonb_build_object`.

### Overriding type parsers for a <code>sql</code> tag

A `sql` tag created using `createSqlTag` with `typeParsers` overrides the pool's type parsers for the queries that it creates. For the types they name (and arrays of those types), these type parsers take precedence over the pool's type parsers; all other types are parsed by the pool's type parsers as usual.

```ts
import { createSqlTag } from "slonik";
import { z } from "zod";

const createTextTypeParser = (name: string) => {
  return {
    name,
    parse: (value: string) => {
      return value;
    },
  };
};

// "numeric" and "timestamptz" values are returned as the text that PostgreSQL sent.
const sql = createSqlTag({
  typeParsers: [createTextTypeParser("numeric"), createTextTypeParser("timestamptz")],
});

const Invoice = z.object({
  id: z.number(),
  issued_at: z.string(),
  total: z.string(),
});

const invoice = await pool.one(sql.type(Invoice)`
  SELECT id, total, issued_at
  FROM invoice
  WHERE id = ${id}
`);
```

Queries created using other `sql` tags are unaffected, even when they run on the same connection or in the same transaction. The type parsers apply to every query method (including `stream`). Interceptors can change the type parsers of a query using `transformQuery`.

Type names are resolved to OIDs the first time they are used and cached for the lifetime of the pool. Types named by the pool's type parsers are resolved when the pool is created. Resolving any other type requires a lookup query the first time it is used, which runs on the connection that executes the query.

## Interceptors

Functionality can be added to Slonik client by adding interceptors (middleware).

Interceptors are configured using [client configuration](#api), e.g.

```ts
import { createPool, type Interceptor } from "slonik";
import { createPgDriverFactory } from "@slonik/pg-driver";

const interceptors: Interceptor[] = [];

const connection = await createPool("postgres://", {
  driverFactory: createPgDriverFactory(),
  interceptors,
});
```

Interceptors are executed in the order they are added.

Read: [Default interceptors](#default-interceptors).

### Interceptor methods

Interceptor is an object that implements methods that can change the behaviour of the database client at different stages of the connection life-cycle

```ts
type Interceptor = {
  readonly afterPoolConnection?: (
    connectionContext: ConnectionContext,
    connection: DatabasePoolConnection,
  ) => MaybePromise<null>;
  readonly afterQueryExecution?: (
    queryContext: QueryContext,
    query: Query,
    result: QueryResult<QueryResultRow>,
  ) => MaybePromise<null>;
  readonly beforePoolConnection?: (
    connectionContext: PoolContext,
  ) => MaybePromise<DatabasePool | null | undefined>;
  readonly beforePoolConnectionRelease?: (
    connectionContext: ConnectionContext,
    connection: DatabasePoolConnection,
  ) => MaybePromise<null>;
  readonly beforeQueryExecution?: (
    queryContext: QueryContext,
    query: Query,
  ) => MaybePromise<null | QueryResult<QueryResultRow>>;
  readonly beforeQueryResult?: (
    queryContext: QueryContext,
    query: Query,
    result: QueryResult<QueryResultRow>,
  ) => MaybePromise<null>;
  readonly beforeTransformQuery?: (queryContext: QueryContext, query: Query) => MaybePromise<null>;
  readonly dataIntegrityError?: (
    queryContext: QueryContext,
    query: Query,
    error: DataIntegrityError,
    result: QueryResult<QueryResultRow>,
  ) => MaybePromise<null>;
  readonly name: string;
  readonly queryExecutionError?: (
    queryContext: QueryContext,
    query: Query,
    error: SlonikError,
    notices: readonly DriverNotice[],
  ) => MaybePromise<null>;
  readonly transformQuery?: (queryContext: QueryContext, query: Query) => Query;
  readonly transformRow?: (
    queryContext: QueryContext,
    query: Query,
    row: QueryResultRow,
    fields: readonly Field[],
  ) => QueryResultRow;
  readonly transformRowAsync?: (
    queryContext: QueryContext,
    query: Query,
    row: QueryResultRow,
    fields: readonly Field[],
  ) => Promise<QueryResultRow>;
};
```

> [!IMPORTANT]
> `name` is the only required property. Every interceptor must declare one – it identifies the
> interceptor in [OpenTelemetry spans](#tracing).

For a given connection attempt, Slonik reuses the same context object across
`beforePoolConnection`, `afterPoolConnection`, and `beforePoolConnectionRelease`.

#### <code>afterPoolConnection</code>

Executed after a connection is acquired from the connection pool (or a new connection is created), e.g.

```ts
import { createPool } from "slonik";

const pool = await createPool("postgres://");

// Interceptor is executed here. ↓
await pool.connect(async () => {});
```

#### <code>afterQueryExecution</code>

Executed after query has been executed and before rows were transformed using `transformRow`.

> [!NOTE]
> Not executed for queries executed using `stream`.

#### <code>beforeQueryExecution</code>

This function can optionally return a direct result of the query which will cause the actual query never to be executed.

> [!NOTE]
> Not executed for queries executed using `stream`.

#### <code>beforeQueryResult</code>

Executed just before the result is returned to the client.

Use this method to capture the result that will be returned to the client.

> [!NOTE]
> Not executed for queries executed using `stream`.

#### <code>beforeTransformQuery</code>

Executed before `transformQuery`. Use this interceptor to capture the original query (e.g. for logging purposes).

#### <code>beforePoolConnection</code>

Executed before connection is created.

This function can optionally return a pool to another database, causing a connection to be made to the new pool.

#### <code>beforePoolConnectionRelease</code>

Executed before connection is released back to the connection pool, e.g.

```ts
import { createPool } from "slonik";

const pool = await createPool("postgres://");

pool.connect(async () => {
  await 1;

  // Interceptor is executed here. ↓
});
```

#### <code>queryExecutionError</code>

Executed if query execution produces an error.

Use `queryExecutionError` to log and/ or re-throw another error.

#### <code>dataIntegrityError</code>

Executed when a data integrity validation fails (e.g., when a query returns an unexpected number of rows or columns).

Use `dataIntegrityError` to log data integrity violations, perform custom validation logic, or handle data consistency issues. This middleware is called before the `DataIntegrityError` is thrown, allowing you to inspect the query result and error details.

#### <code>transformQuery</code>

Executed before `beforeQueryExecution`.

Transforms query.

#### <code>transformRow</code>

Executed for each row.

Transforms row.

Use `transformRow` to modify the query result.

> [!NOTE]
> `transformRow` is synchronous. Use [`transformRowAsync`](#transformrowasync) if the
> transformation is asynchronous.

#### <code>transformRowAsync</code>

The asynchronous counterpart of [`transformRow`](#transformrow), executed after it.

Use `transformRowAsync` when transforming a row requires awaiting, e.g. when validating the row
against a schema without blocking the event loop. This is the method used by the
[result parser interceptor](#result-parser-interceptor).

### Community interceptors

| Name                                                                                                        | Description                                       |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| [`slonik-interceptor-field-name-transformation`](./packages/slonik-interceptor-field-name-transformation)   | Transforms Slonik query result field names.       |
| [`slonik-interceptor-query-benchmarking`](https://github.com/gajus/slonik-interceptor-query-benchmarking)   | Benchmarks Slonik queries. Written for Slonik 22. |
| [`slonik-interceptor-query-cache`](./packages/slonik-interceptor-query-cache)                               | Caches Slonik queries.                            |
| [`slonik-interceptor-query-logging`](./packages/slonik-interceptor-query-logging)                           | Logs Slonik queries.                              |
| [`slonik-interceptor-query-normalisation`](https://github.com/gajus/slonik-interceptor-query-normalisation) | Normalises Slonik queries. Written for Slonik 22. |

## Recipes

### Inserting large number of rows

Use `jsonb_to_recordset` with [`sql.jsonb`](#sqljsonb) to bulk insert rows. This approach handles nested data (e.g. arrays, JSON) natively without manual data manipulation, and has the same performance as `unnest`.

```ts
await connection.query(sql.unsafe`
  INSERT INTO foo (bar, baz, qux)
  SELECT *
  FROM jsonb_to_recordset(${sql.jsonb([
    { bar: 1, baz: 2, qux: 3 },
    { bar: 4, baz: 5, qux: 6 },
  ])}) AS t(bar int4, baz int4, qux int4)
`);
```

> [!NOTE]
> Previously this section recommended [`sql.unnest`](#sqlunnest). While `unnest` still works, `jsonb_to_recordset` is preferred because it accepts objects directly (no column-order coupling), handles array/JSON columns without manual serialization, and produces more readable queries. See [Bulk Inserting Nested Data into the Database](https://contra.com/p/P7kB2RPO-bulk-inserting-nested-data-into-the-database-part-ii) for a detailed comparison.

### Routing queries to different connections

A typical load balancing requirement is to route all "logical" read-only queries to a read-only instance. This requirement can be implemented in 2 ways:

1. Create two instances of Slonik (read-write and read-only) and pass them around the application as needed.
1. Use `beforePoolConnection` middleware to assign query to a connection pool based on the query itself.

First option is preferable as it is the most explicit. However, it also has the most overhead to implement.

On the other hand, `beforePoolConnection` makes it easy to route based on conventions, but carries a greater risk of accidentally routing queries with side-effects to a read-only instance.

The first option is self-explanatory to implement, but this recipe demonstrates my convention for using `beforePoolConnection` to route queries.

> [!NOTE]
>
> - How you determine which queries are safe to route to a read-only instance is outside of scope for this documentation.
> - `beforePoolConnection` only works for connections initiated by a query, i.e. `pool#query` and not `pool#connect()`.
> - `pool#transaction` triggers `beforePoolConnection` but has no `query`.
> - This particular implementation does not handle [`SELECT INTO`](https://www.postgresql.org/docs/current/sql-selectinto.html).

```ts
import { createPool } from "slonik";

const readOnlyPool = await createPool("postgres://read-only");

const pool = await createPool("postgres://main", {
  interceptors: [
    {
      name: "slonik-interceptor-read-only-routing",
      beforePoolConnection: (connectionContext) => {
        if (!connectionContext.query?.sql.trim().startsWith("SELECT ")) {
          // Returning null falls back to using the DatabasePool from which the query originates.
          return null;
        }

        // This is a convention for the edge-cases where a SELECT query includes a volatile function.
        // Adding a @volatile comment anywhere into the query bypasses the read-only route, e.g.
        // sql.unsafe`
        //   /* @volatile */
        //   SELECT write_log()
        // `
        if (connectionContext.query?.sql.includes("@volatile")) {
          return null;
        }

        // Returning an instance of DatabasePool will attempt to run the query using the other connection pool.
        // Note that all other interceptors of the pool that the query originated from are short-circuited.
        return readOnlyPool;
      },
    },
  ],
});

// This query will use `postgres://read-only` connection.
pool.query(sql.typeAlias("id")`SELECT 1 AS id`);

// This query will use `postgres://main` connection.
pool.query(sql.typeAlias("id")`UPDATE foo SET bar = 1 RETURNING id`);
```

### Building Utility Statements

Parameter symbols only work in optimizable SQL commands (SELECT, INSERT, UPDATE, DELETE, and certain commands containing one of these). In other statement types (generically called utility statements, e.g. ALTER, CREATE, DROP and SET), you must insert values textually even if they are just data values.

In the context of Slonik, if you are building utility statements you must use query building methods that interpolate values directly into queries:

- [`sql.identifier`](#sqlidentifier) – for identifiers.
- [`sql.literalValue`](#sqlliteralvalue) – for values.

Example:

```ts
await connection.query(sql.typeAlias("void")`
  CREATE USER ${sql.identifier(["foo"])}
  WITH PASSWORD ${sql.literalValue("bar")}
`);
```

### Inserting vector data

If you are using [`pgvector`](https://github.com/pgvector/pgvector) and need to insert vector data, you can use the following helper function:

```ts
const vector = (embeddings: number[]) => {
  return sql.fragment`${sql.array(Array.from(embeddings), sql.fragment`real[]`)}::vector`;
};
```

Now you can use the `vector` helper function to insert vector data:

```ts
await connection.query(sql.typeAlias("void")`
  INSERT INTO embeddings (id, vector)
  VALUES (1, ${vector(embedding.data)})
`);
```

You can also use the [`pgvector` NPM package](https://github.com/pgvector/pgvector-node/?tab=readme-ov-file#slonik) to achieve the same result.

## Runtime validation

Slonik integrates [zod](https://github.com/colinhacks/zod) to provide runtime query result validation and static type inference.

Validating queries requires to:

1. Add a [result parser interceptor](#result-parser-interceptor) during slonik initialization
1. For every query define a Zod [object](https://github.com/colinhacks/zod#objects) and pass it to `sql.type` tagged template ([see below](#example-use-of-sqltype))

> [!NOTE]
> The documentation uses Zod, but `sql.type` accepts any schema that implements [Standard Schema](https://standardschema.dev/), e.g. a schema created using [Valibot](https://valibot.dev/) or [ArkType](https://arktype.io/):
>
> ```ts
> import * as v from "valibot";
>
> const Person = v.object({
>   id: v.number(),
>   name: v.string(),
> });
>
> await pool.any(sql.type(Person)`SELECT id, name FROM person`);
> ```

### Motivation

Build-time type safety guarantees that your application will work as expected at the time of the build (assuming that the types are correct in the first place).

The problem is that once you deploy the application, the database schema might change independently of the codebase. This drift may result in your application behaving in unpredictable and potentially dangerous ways, e.g., imagine if table `product` changed `price` from `numeric` to `text`. Without runtime validation, this would cause a cascade of problems and potential database corruption. Even worse, without runtime checks, this could go unnoticed for a long time.

In contrast, by using runtime checks, you can ensure that the contract between your codebase and the database is always respected. If there is a breaking change, the application fails with a loud error that is easy to debug.

By using `zod`, we get the best of both worlds: type safety and runtime checks.

### Result parser interceptor

Slonik works without the interceptor, but it doesn't validate the query results. To validate results, you must implement an interceptor that parses the results.

For context, when Zod parsing was first introduced to Slonik, it was enabled for all queries by default. However, I eventually realized that the baked-in implementation is not going to suit everyone's needs. For this reason, I decided to take out the built-in interceptor in favor of providing examples for common use cases. What follows is based on the original default implementation.

```ts
import { type Interceptor, type QueryResultRow, SchemaValidationError } from "slonik";

const createResultParserInterceptor = (): Interceptor => {
  return {
    name: "slonik-interceptor-zod-validation",
    // If you are not going to transform results using Zod, then you should use `afterQueryExecution` instead.
    // Future versions of Zod will provide a more efficient parser when parsing without transformations.
    // You can even combine the two – use `afterQueryExecution` to validate results, and (conditionally)
    // transform results as needed in `transformRowAsync`.
    transformRowAsync: async (executionContext, actualQuery, row) => {
      const { resultParser } = executionContext;

      if (!resultParser) {
        return row;
      }

      // It is recommended (but not required) to parse async to avoid blocking the event loop during validation
      const validationResult = await resultParser["~standard"].validate(row);

      if (validationResult.issues) {
        throw new SchemaValidationError(actualQuery, row, validationResult.issues);
      }

      return validationResult.value as QueryResultRow;
    },
  };
};
```

To use it, simply add it as a middleware:

```ts
import { createPool } from "slonik";
import { createPgDriverFactory } from "@slonik/pg-driver";

await createPool("postgresql://", {
  driverFactory: createPgDriverFactory(),
  interceptors: [createResultParserInterceptor()],
});
```

### Example use of <code>sql.type</code>

Let's assume that you have a PostgreSQL table `person`:

```sql
CREATE TABLE "public"."person" (
  "id" integer GENERATED ALWAYS AS IDENTITY,
  "name" text NOT NULL,
  PRIMARY KEY ("id")
);
```

and you want to retrieve all persons in the database, along with their `id` and `name`:

```ts
connection.any(sql.unsafe`
  SELECT id, name
  FROM person
`);
```

With your knowledge of the database schema, define a zod object:

```ts
const personObject = z.object({
  id: z.number(),
  name: z.string(),
});
```

Update your query to use `sql.type` tag and pass `personObject`:

```ts
const personQuery = sql.type(personObject)`
  SELECT id, name
  FROM person
`;
```

Finally, query the database using typed `sql` tagged template:

```ts
const persons = await connection.any(personQuery);
```

With this information, Slonik guarantees that every member of `persons` is an object that has properties `id` and `name`, which are a non-null `number` and a non-null `string` respectively.

### Performance penalty

In the context of the network overhead, validation accounts for a tiny amount of the total execution time.

Just to give an idea, in our sample of data, it takes sub 0.1ms to validate 1 row, ~3ms to validate 1,000 and ~25ms to validate 100,000 rows.

### Unknown keys

By default Zod object schemas strip unknown keys. If you want to disallow unknown keys, you can add [`.strict()`](https://zod.dev/?id=strict) to your schema:

```ts
z.object({ foo: z.string() }).strict();
```

Using the [recommended parser pattern](#result-parser-interceptor), this will produce a `SchemaValidationError`, when a query result includes unknown keys.

Conversely you can allow unknown keys to be passed through by using [`.passthrough()`](https://zod.dev/?id=passthrough):

```ts
z.object({ foo: z.string() }).passthrough();
```

> [!NOTE]
> Using `.passthrough()` is not recommended as it reduces type safety and may lead to unexpected behaviour.

### Handling schema validation errors

If query produces a row that does not satisfy zod object, then `SchemaValidationError` error is thrown.

`SchemaValidationError` includes properties that describe the query and validation errors:

- `sql` – SQL of the query that produced unexpected row.
- `row` – row data that did not satisfy the schema.
- `issues` – array of unmet expectations.

In most cases, you shouldn't attempt to handle these errors at individual query level – allow to propagate to the top of the application and fix the issue when you become aware of it.

However, in cases such as dealing with unstructured data, it might be useful to handle these errors at a query level, e.g.

```ts
import { SchemaValidationError } from "slonik";

try {
  await pool.any(personQuery);
} catch (error) {
  if (error instanceof SchemaValidationError) {
    // Handle schema validation error.
  } else {
    throw error;
  }
}
```

### Inferring types

You can infer the TypeScript type of the query result. There are couple of ways of doing it:

```ts
import { z } from "zod";

// Infer from the schema
// https://github.com/colinhacks/zod#type-inference
type Person = z.infer<typeof personObject>;

// Infer from the `parser` property of the query
type PersonRow = z.infer<(typeof personQuery)["parser"]>;
```

### Transforming results

Using zod [transform](https://github.com/colinhacks/zod#transform) you can refine the result shape and its type (this requires the [result parser interceptor](#result-parser-interceptor)), e.g.

```ts
const coordinatesType = z.string().transform((subject) => {
  const [x, y] = subject.split(",");

  return {
    x: Number(x),
    y: Number(y),
  };
});

const zodObject = z.object({
  foo: coordinatesType,
});

const result = await pool.one(sql.type(zodObject)`SELECT '1,2' AS foo`);

// `result` type is `{ foo: { x: number; y: number } }`

result;
// { foo: { x: 1, y: 2 } }
```

## <code>sql</code> tag

`sql` tag serves two purposes:

- It is used to construct queries with bound parameter values (see [Value placeholders](#value-placeholders)).
- It is used to generate dynamic query fragments (see [Query building](#query-building)).

`sql` tag can be imported from Slonik package:

```ts
import { sql } from "slonik";
```

Sometimes it may be desirable to construct a custom instance of `sql` tag. In those cases, you can use the `createSqlTag` factory, e.g.

```ts
import { createSqlTag } from "slonik";

const sql = createSqlTag();
```

A custom `sql` tag can also [override type parsers](#overriding-type-parsers-for-a-sql-tag) for the queries that it creates.

### Type aliases

You can create a `sql` tag with a predefined set of Zod type aliases that can be later referenced when creating a query with [runtime validation](#runtime-validation).

Slonik documentation assumes that these type aliases are defined:

```ts
import { createSqlTag } from "slonik";
import { z } from "zod";

const sql = createSqlTag({
  typeAliases: {
    // `foo` is a documentation specific example
    foo: z.object({
      foo: z.string(),
    }),
    id: z.object({
      id: z.number(),
    }),
    void: z.object({}).strict(),
  },
});
```

These are documentation specific examples that you are not expected to blindly copy. However, `id` and `void` are recommended aliases as they reflect common patterns, e.g.

```ts
const personId = await pool.oneFirst(
  sql.typeAlias("id")`
    SELECT id
    FROM person
  `,
);

await pool.query(sql.typeAlias("void")`
  INSERT INTO person_view (person_id)
  VALUES (${personId})
`);
```

### Typing <code>sql</code> tag

See [runtime validation](#runtime-validation).

## Value placeholders

### Tagged template literals

Slonik query methods can only be executed using `sql` [tagged template literal](https://developer.mozilla.org/en/docs/Web/JavaScript/Reference/Template_literals#Tagged_template_literals), e.g.

```ts
connection.query(sql.typeAlias("id")`
  SELECT 1 AS id
  FROM foo
  WHERE bar = ${"baz"}
`);
```

The above is equivalent to evaluating:

```sql
SELECT 1 AS id
FROM foo
WHERE bar = $1

```

query with 'baz' value binding.

The interpolated values can be strings, numbers, booleans, bigints, `null` and SQL tokens (e.g. `sql.fragment`). Arrays and buffers must be bound using [`sql.array`](#sqlarray) and [`sql.binary`](#sqlbinary).

### Manually constructing the query

Query methods only accept queries constructed using the `sql` tagged template literal, so TypeScript rejects a manually constructed query, e.g.

```ts
// This is not valid Slonik API

const query = {
  sql: "SELECT 1 AS id FROM foo WHERE bar = $1",
  values: ["baz"],
};

connection.query(query);
```

The `sql` tag functions must be called as tagged template literals. Calling one as a regular function, e.g. `sql.unsafe("SELECT 1")`, throws `InvalidInputError` ("Function must be called as a template literal."). This prevents passing a plain string (e.g. user input) as the query text.

Furthermore, a query object constructed using `sql` tagged template literal is [frozen](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/freeze) to prevent further manipulation.

### Nesting <code>sql</code>

`sql` tagged template literals can be nested, e.g.

```ts
const query0 = sql.unsafe`SELECT ${"foo"} FROM bar`;
const query1 = sql.unsafe`SELECT ${"baz"} FROM (${query0})`;
```

Produces:

```ts
{
  sql: 'SELECT $1 FROM (SELECT $2 FROM bar)',
  values: [
    'baz',
    'foo'
  ]
}
```

## Query building

Queries are built using methods of the `sql` tagged template literal.

If this is your first time using Slonik, read [Dynamically generating SQL queries using Node.js](https://dev.to/gajus/dynamically-generating-sql-queries-using-node-js-2c1g).

> [!NOTE]
> The article was written in 2019. Some of the methods that it uses have been renamed or removed since then, e.g. `` sql`…` `` is now `` sql.fragment`…` `` (for a fragment) or `` sql.type(…)`…` `` (for a query). The methods that are described below are up to date.

### <code>sql.and</code>

```ts
(members: ReadonlyArray<boolean | null | SqlToken | undefined>) => BooleanExpressionSqlToken;
```

Concatenates SQL expressions using `AND`. Members that are `false`, `null`, or `undefined` are silently filtered out, making it easy to build conditional WHERE clauses:

```ts
await connection.query(sql.unsafe`
  SELECT *
  FROM foo
  WHERE ${sql.and([
    sql.fragment`bar = ${1}`,
    name !== undefined && sql.fragment`name = ${name}`,
    age !== undefined && sql.fragment`age > ${age}`,
  ])}
`);
```

If `name` is `undefined` and `age` is `30`, this produces:

```ts
{
  sql: 'SELECT * FROM foo WHERE ((bar = $1) AND (age > $2))',
  values: [1, 30]
}
```

> [!IMPORTANT]
> Compare the value explicitly (`age !== undefined && …`) instead of relying on its truthiness (`age && …`). If `age` is `0`, then `age && …` evaluates to `0`, and not to the condition. The same applies to empty strings. Numbers and strings are not conditions, so they are rejected by the types, and throw `InvalidInputError` at runtime.

Each member is wrapped in parentheses, and so is the combined expression. This keeps conditions intact when `sql.and` and `sql.or` are nested or embedded next to other operators. `AND` binds tighter than `OR`, so without the parentheses the following would produce `status = $1 OR status = $2 AND owner_id = $3`, which PostgreSQL evaluates as `status = $1 OR (status = $2 AND owner_id = $3)`:

```ts
sql.fragment`WHERE ${sql.and([
  sql.or([sql.fragment`status = ${"open"}`, sql.fragment`status = ${"pending"}`]),
  sql.fragment`owner_id = ${ownerId}`,
])}`;
// WHERE (((status = $1) OR (status = $2)) AND (owner_id = $3))
```

Booleans, identifiers, and nested `sql.and` / `sql.or` expressions are already a single operand, so they are not wrapped again.

If all members are filtered out (or the array is empty), `sql.and` produces `TRUE`:

```ts
sql.fragment`WHERE ${sql.and([false, null, undefined])}`;
// WHERE TRUE
```

### <code>sql.array</code>

```ts
<T extends TypeNameIdentifier>(
  values: readonly PrimitiveValueExpression[],
  memberType: FragmentSqlToken | T,
) => ArraySqlToken<T>;
```

Creates an array value binding, e.g.

```ts
await connection.query(sql.typeAlias("id")`
  SELECT (${sql.array([1, 2, 3], "int4")}) AS id
`);
```

Produces:

```ts
{
  sql: 'SELECT ($1::"int4"[]) AS id',
  values: [
    [
      1,
      2,
      3
    ]
  ]
}
```

#### <code>sql.array</code> <code>memberType</code>

If `memberType` is a string (`TypeNameIdentifier`), then it is treated as a type name identifier and will be quoted using double quotes, i.e. `sql.array([1, 2, 3], 'int4')` is equivalent to `$1::"int4"[]`. The implication is that keywords that are often used interchangeably with type names are not going to work, e.g. [`int4`](https://github.com/postgres/postgres/blob/69edf4f8802247209e77f69e089799b3d83c13a4/src/include/catalog/pg_type.dat#L74-L78) is a type name identifier and will work. However, [`int`](https://github.com/postgres/postgres/blob/69edf4f8802247209e77f69e089799b3d83c13a4/src/include/parser/kwlist.h#L213) is a keyword and will not work. You can either use type name identifiers or you can construct custom member using `sql.fragment` tag, e.g.

```ts
await connection.query(sql.typeAlias("id")`
  SELECT (${sql.array([1, 2, 3], sql.fragment`int[]`)}) AS id
`);
```

Produces:

```ts
{
  sql: 'SELECT ($1::int[]) AS id',
  values: [
    [
      1,
      2,
      3
    ]
  ]
}
```

#### <code>sql.array</code> vs <code>sql.join</code>

Unlike `sql.join`, `sql.array` generates a stable query of a predictable length, i.e. regardless of the number of values in the array, the generated query remains the same:

- Having a stable query enables [`pg_stat_statements`](https://www.postgresql.org/docs/current/pgstatstatements.html) to aggregate all query execution statistics.
- Keeping the query length short reduces query parsing time.

Example:

```ts
sql.typeAlias("id")`
  SELECT id
  FROM foo
  WHERE id IN (${sql.join([1, 2, 3], sql.fragment`, `)})
`;
sql.typeAlias("id")`
  SELECT id
  FROM foo
  WHERE id NOT IN (${sql.join([1, 2, 3], sql.fragment`, `)})
`;
```

Is equivalent to:

```ts
sql.typeAlias("id")`
  SELECT id
  FROM foo
  WHERE id = ANY(${sql.array([1, 2, 3], "int4")})
`;
sql.typeAlias("id")`
  SELECT id
  FROM foo
  WHERE id != ALL(${sql.array([1, 2, 3], "int4")})
`;
```

Furthermore, unlike `sql.join`, `sql.array` can be used with an empty array of values. In short, `sql.array` should be preferred over `sql.join` when possible.

### <code>sql.binary</code>

```ts
(data: Buffer) => BinarySqlToken;
```

Binds binary ([`bytea`](https://www.postgresql.org/docs/current/datatype-binary.html)) data, e.g.

```ts
await connection.query(sql.unsafe`
  SELECT ${sql.binary(Buffer.from("foo"))}
`);
```

Produces:

```ts
{
  sql: 'SELECT $1',
  values: [
    Buffer.from('foo')
  ]
}
```

### <code>sql.date</code>

```ts
(date: Date | Temporal.PlainDate) => DateSqlToken;
```

Inserts a date, e.g.

```ts
await connection.query(sql.unsafe`
  SELECT ${sql.date(new Date("2022-08-19T03:27:24.951Z"))}
`);
```

Produces:

```ts
{
  sql: 'SELECT $1::date',
  values: [
    '2022-08-19'
  ]
}
```

[`Temporal.PlainDate`](https://tc39.es/proposal-temporal/docs/plaindate.html) is also accepted:

```ts
await connection.query(sql.unsafe`
  SELECT ${sql.date(Temporal.PlainDate.from("2022-08-19"))}
`);
```

### <code>sql.fragment</code>

```ts
(template: TemplateStringsArray, ...values: ValueExpression[]) => FragmentSqlToken;
```

A SQL fragment, e.g.

```ts
sql.fragment`FOO`;
```

Produces:

```ts
{
  sql: 'FOO',
  values: []
}
```

SQL fragments can be used to build more complex queries, e.g.

```ts
const whereFragment = sql.fragment`
  WHERE bar = 'baz';
`;

sql.typeAlias("id")`
  SELECT id
  FROM foo
  ${whereFragment}
`;
```

#### Fragments vs Queries

There are two primary differences:

- Fragments are untyped and they cannot be used as inputs to query methods (use `sql.type` instead).
- Queries are expected to be valid SQL if executed (e.g. `SELECT * FROM foo`); fragments are expected to be valid _fragments_ of SQL (e.g. `WHERE bar = 1`).

> [!WARNING]
> Due to the way that Slonik internally represents SQL fragments, your query must not contain `$slonik_` literals.

### <code>sql.identifier</code>

```ts
(names: readonly string[]) => IdentifierSqlToken;
```

[Delimited identifiers](https://www.postgresql.org/docs/current/static/sql-syntax-lexical.html#SQL-SYNTAX-IDENTIFIERS) are created by enclosing an arbitrary sequence of characters in double-quotes ("). To create a delimited identifier, create an `sql` tag function placeholder value using `sql.identifier`, e.g.

```ts
sql.typeAlias("id")`
  SELECT 1 AS id
  FROM ${sql.identifier(["bar", "baz"])}
`;
```

Produces:

```ts
{
  sql: 'SELECT 1 AS id FROM "bar"."baz"',
  values: []
}
```

### <code>sql.interval</code>

```ts
(interval: IntervalInput | Temporal.Duration) => IntervalSqlToken;

type IntervalInput = {
  days?: number;
  hours?: number;
  minutes?: number;
  months?: number;
  seconds?: number;
  weeks?: number;
  years?: number;
};
```

Inserts an [interval](https://www.postgresql.org/docs/current/datatype-datetime.html#DATATYPE-INTERVAL-INPUT), e.g.

```ts
sql.typeAlias("id")`
  SELECT 1 AS id
  FROM ${sql.interval({ days: 3 })}
`;
```

Produces:

```ts
{
  sql: 'SELECT 1 AS id FROM make_interval(days => $1)',
  values: [
    3
  ]
}
```

[`Temporal.Duration`](https://tc39.es/proposal-temporal/docs/duration.html) is also accepted (zero-valued fields are omitted):

```ts
sql.typeAlias("id")`
  SELECT 1 AS id
  FROM ${sql.interval(Temporal.Duration.from({ days: 3 }))}
`;
```

You can use `sql.interval` exactly how you would use PostgreSQL [`make_interval` function](https://www.postgresql.org/docs/current/functions-datetime.html). However, notice that Slonik does not use abbreviations, i.e. "secs" is seconds and "mins" is minutes.

| `make_interval`                            | `sql.interval`                      | Interval output  |
| ------------------------------------------ | ----------------------------------- | ---------------- |
| `make_interval("days" => 1, "hours" => 2)` | `sql.interval({days: 1, hours: 2})` | `1 day 02:00:00` |
| `make_interval("mins" => 1)`               | `sql.interval({minutes: 1})`        | `00:01:00`       |
| `make_interval("secs" => 120)`             | `sql.interval({seconds: 120})`      | `00:02:00`       |
| `make_interval("secs" => 0.001)`           | `sql.interval({seconds: 0.001})`    | `00:00:00.001`   |

#### Dynamic intervals without <code>sql.interval</code>

If you need a dynamic interval (e.g. X days), you can achieve this using multiplication, e.g.

```ts
sql.unsafe`
  SELECT ${2} * interval '1 day'
`;
```

The above is equivalent to `interval '2 days'`.

You could also use `make_interval()` directly, e.g.

```ts
sql.unsafe`
  SELECT make_interval("days" => ${2})
`;
```

`sql.interval` was added mostly as a type-safe alternative.

### <code>sql.join</code>

> [!CAUTION]
> In most cases, prefer [`sql.array`](#sqlarray) for value lists, [`sql.and`](#sqland) for `AND`-separated conditions, or [`sql.or`](#sqlor) for `OR`-separated conditions. `sql.join` is useful in a narrow set of scenarios where a custom glue is needed, such as `ORDER BY` clauses, `UNION` construction, or comma-separated fragment lists.

```ts
(members: readonly ValueExpression[], glue: FragmentSqlToken) => ListSqlToken;
```

Concatenates SQL expressions using `glue` separator. Use `sql.join` when you need a custom glue that isn't covered by [`sql.and`](#sqland), [`sql.or`](#sqlor), or [`sql.array`](#sqlarray).

Dynamic ORDER BY:

```ts
const orderClauses = [sql.fragment`created_at DESC`, sql.fragment`id ASC`];

sql.unsafe`
  SELECT * FROM foo
  ORDER BY ${sql.join(orderClauses, sql.fragment`, `)}
`;

// SELECT * FROM foo ORDER BY created_at DESC, id ASC
```

UNION:

```ts
sql.unsafe`
  ${sql.join(
    [sql.fragment`SELECT * FROM foo`, sql.fragment`SELECT * FROM bar`],
    sql.fragment` UNION ALL `,
  )}
`;

// SELECT * FROM foo UNION ALL SELECT * FROM bar
```

Dynamic SELECT columns:

```ts
const columns = [sql.fragment`foo.name`, sql.fragment`bar.created_at`];

sql.unsafe`
  SELECT ${sql.join(columns, sql.fragment`, `)}
  FROM foo
  JOIN bar ON bar.foo_id = foo.id
`;

// SELECT foo.name, bar.created_at FROM foo JOIN bar ON bar.foo_id = foo.id
```

### <code>sql.json</code>

```ts
(value: SerializableValue) => JsonSqlToken;
```

Serializes value and binds it as a JSON string literal, e.g.

```ts
await connection.query(sql.unsafe`
  SELECT (${sql.json([1, 2, 3])})
`);
```

Produces:

```ts
{
  sql: 'SELECT ($1::json)',
  values: [
    '[1,2,3]'
  ]
}
```

#### Payload handling

`sql.json` and `sql.jsonb` accept `Record<string, unknown>` and `unknown[]` payloads directly (e.g. values from `JSON.parse` or generic event payloads), so no cast is required.

Before serializing, the payload is walked for characters that PostgreSQL rejects in JSON values — null bytes (`U+0000`) and unpaired UTF-16 surrogates. Either causes an `InvalidInputError` with a JSON path (e.g. `$.foo.bar[1]`) pointing at the offending value. This surfaces the bug at the call site rather than letting PostgreSQL fail the query with a generic error.

If your input is untrusted or may contain JS values that don't survive `JSON.stringify` cleanly (e.g. `Error`, `Map`, `Set`, `BigInt`, `Date` with custom shape requirements, circular references), pre-sanitize before passing it in:

```ts
const safeJson = (value: unknown) => sql.json(sanitizeJsonPayload(value));

await connection.query(sql.unsafe`
  INSERT INTO event (payload) VALUES (${safeJson(eventPayload)})
`);
```

Slonik does not bundle a sanitizer because the right policy (how to serialize `Error`, whether to strip or throw on null bytes, how to represent `BigInt`, etc.) is application-specific.

### <code>sql.jsonb</code>

> [!NOTE]
> See [Payload handling](#payload-handling) for notes on accepted payload types, payload validation, and the recommended sanitizer pattern. They apply equally to `sql.jsonb`.

```ts
(value: SerializableValue) => JsonBinarySqlToken;
```

Serializes value and binds it as a JSON binary, e.g.

```ts
await connection.query(sql.unsafe`
  SELECT (${sql.jsonb([1, 2, 3])})
`);
```

Produces:

```ts
{
  sql: 'SELECT ($1::jsonb)',
  values: [
    '[1,2,3]'
  ]
}
```

### <code>sql.list</code>

```ts
(members: readonly ValueExpression[]) => ListSqlToken;
```

Concatenates SQL expressions using `, `. Use for SELECT columns, ORDER BY clauses, tuple construction, and other comma-separated lists:

```ts
const columns = [sql.fragment`name`, sql.fragment`created_at`];

await connection.query(sql.unsafe`
  SELECT ${sql.list(columns)}
  FROM foo
`);
```

Produces:

```ts
{
  sql: 'SELECT name, created_at FROM foo',
  values: []
}
```

This is equivalent to `sql.join(members, sql.fragment`, `)`.

### <code>sql.or</code>

```ts
(members: ReadonlyArray<boolean | null | SqlToken | undefined>) => BooleanExpressionSqlToken;
```

Concatenates SQL expressions using `OR`. Like [`sql.and`](#sqland), members that are `false`, `null`, or `undefined` are silently filtered out:

```ts
await connection.query(sql.unsafe`
  SELECT *
  FROM foo
  WHERE ${sql.or([
    name !== undefined && sql.fragment`name = ${name}`,
    email !== undefined && sql.fragment`email = ${email}`,
  ])}
`);
```

Like `sql.and`, `sql.or` wraps each member and the combined expression in parentheses, so the result can be embedded next to other operators without changing its meaning:

```ts
sql.fragment`WHERE tenant_id = ${tenantId} AND ${sql.or([
  sql.fragment`name = ${name}`,
  sql.fragment`email = ${email}`,
])}`;
// WHERE tenant_id = $1 AND ((name = $2) OR (email = $3))
```

If all members are filtered out (or the array is empty), `sql.or` produces `FALSE`:

```ts
sql.fragment`WHERE ${sql.or([false, null, undefined])}`;
// WHERE FALSE
```

### <code>sql.literalValue</code>

> [!WARNING]
> Do not use. This method interpolates values as literals and it must be used only for [building utility statements](#building-utility-statements). You are most likely looking for [value placeholders](#value-placeholders).

```ts
(value: string) => FragmentSqlToken;
```

Escapes and interpolates a literal value into a query.

```ts
await connection.query(sql.unsafe`
  CREATE USER "foo" WITH PASSWORD ${sql.literalValue("bar")}
`);
```

Produces:

```ts
{
  sql: `CREATE USER "foo" WITH PASSWORD 'bar'`,
  values: []
}
```

### <code>sql.timestamp</code>

```ts
(date: Date | Temporal.Instant | Temporal.ZonedDateTime) => TimestampSqlToken;
```

Inserts a timestamp, e.g.

```ts
await connection.query(sql.unsafe`
  SELECT ${sql.timestamp(new Date("2022-08-19T03:27:24.951Z"))}
`);
```

Produces:

```ts
{
  sql: 'SELECT to_timestamp($1)',
  values: [
    '1660879644.951'
  ]
}
```

[`Temporal.Instant`](https://tc39.es/proposal-temporal/docs/instant.html) and [`Temporal.ZonedDateTime`](https://tc39.es/proposal-temporal/docs/zoneddatetime.html) are also accepted (any object with an `epochMilliseconds` property):

```ts
await connection.query(sql.unsafe`
  SELECT ${sql.timestamp(Temporal.Now.instant())}
`);
```

### <code>sql.unnest</code>

> [!NOTE]
> For bulk inserts, prefer using `jsonb_to_recordset` with [`sql.jsonb`](#sqljsonb) instead. It offers the same performance with better ergonomics for complex data. See [Inserting large number of rows](#inserting-large-number-of-rows).

```ts
(
  tuples: ReadonlyArray<readonly any[]>,
  columnTypes:
    | Array<[...string[], TypeNameIdentifier]>
    | Array<FragmentSqlToken | TypeNameIdentifier>,
) => UnnestSqlToken;
```

Creates an `unnest` expressions, e.g.

```ts
await connection.query(sql.unsafe`
  SELECT bar, baz
  FROM ${sql.unnest(
    [
      [1, "foo"],
      [2, "bar"],
    ],
    ["int4", "text"],
  )} AS foo(bar, baz)
`);
```

Produces:

```ts
{
  sql: 'SELECT bar, baz FROM unnest($1::"int4"[], $2::"text"[]) AS foo(bar, baz)',
  values: [
    [
      1,
      2
    ],
    [
      'foo',
      'bar'
    ]
  ]
}
```

If `columnType` array member type is `string`, it will treat it as a type name identifier (and quote with double quotes; illustrated in the example above).

If `columnType` array member type is `SqlToken`, it will inline type name without quotes, e.g.

```ts
await connection.query(sql.unsafe`
  SELECT bar, baz
  FROM ${sql.unnest(
    [
      [1, "foo"],
      [2, "bar"],
    ],
    [sql.fragment`integer`, sql.fragment`text`],
  )} AS foo(bar, baz)
`);
```

Produces:

```ts
{
  sql: 'SELECT bar, baz FROM unnest($1::integer[], $2::text[]) AS foo(bar, baz)',
  values: [
    [
      1,
      2
    ],
    [
      'foo',
      'bar'
    ]
  ]
}
```

If `columnType` array member type is `[...string[], TypeNameIdentifier]`, it will act as [`sql.identifier`](#sqlidentifier), e.g.

```ts
await connection.query(sql.unsafe`
  SELECT bar, baz
  FROM ${sql.unnest(
    [
      [1, 3],
      [2, 4],
    ],
    [
      ["foo", "int4"],
      ["foo", "int4"],
    ],
  )} AS foo(bar, baz)
`);
```

Produces:

```ts
{
  sql: 'SELECT bar, baz FROM unnest($1::"foo"."int4"[], $2::"foo"."int4"[]) AS foo(bar, baz)',
  values: [
    [
      1,
      2
    ],
    [
      3,
      4
    ]
  ]
}
```

### <code>sql.unsafe</code>

```ts
(template: TemplateStringsArray, ...values: ValueExpression[]) => QuerySqlToken;
```

Creates a query with Zod `unknown` type. The result of such a query has TypeScript type `unknown`.

```ts
const result = await connection.one(sql.unsafe`
  SELECT foo
  FROM bar
`);

// `result` type is `unknown`
```

`sql.unsafe` is effectively a shortcut to `sql.type(z.unknown())`.

`sql.unsafe` is a convenience method for development. Your production code must not use `sql.unsafe`. Instead,

- Use `sql.type` to type the query result
- Use `sql.typeAlias` to alias an existing type
- Use `sql.fragment` if you are writing a fragment of a query

### <code>sql.uuid</code>

```ts
(uuid: string) => UuidSqlToken;
```

Inserts a UUID, e.g.

```ts
await connection.query(sql.unsafe`
  SELECT ${sql.uuid("00000000-0000-0000-0000-000000000000")}
`);
```

Produces:

```ts
{
  sql: 'SELECT $1::uuid',
  values: [
    '00000000-0000-0000-0000-000000000000'
  ]
}
```

### <code>sql.prepared</code>

```ts
<Y extends StandardSchemaV1>(statementName: string, parser: Y) =>
  (template: TemplateStringsArray, ...values: ValueExpression[]) =>
    QuerySqlToken<Y>;
```

Creates a [named prepared statement](https://www.postgresql.org/docs/current/sql-prepare.html). Named prepared statements allow PostgreSQL to parse and plan a query once, then execute it multiple times with different parameter values. This can significantly improve performance for frequently executed queries.

```ts
import { z } from "zod";

const PersonSchema = z.object({
  id: z.number(),
  name: z.string(),
});

// Create a named prepared statement
const getPersonQuery = sql.prepared("get_person", PersonSchema)`
  SELECT id, name
  FROM person
  WHERE id = ${1}
`;

// Execute within a connection session
await pool.connect(async (connection) => {
  // First execution parses and plans the statement
  const person1 = await connection.one(
    sql.prepared("get_person", PersonSchema)`
      SELECT id, name
      FROM person
      WHERE id = ${1}
    `,
  );

  // Subsequent executions reuse the prepared statement
  const person2 = await connection.one(
    sql.prepared("get_person", PersonSchema)`
      SELECT id, name
      FROM person
      WHERE id = ${2}
    `,
  );
});
```

> [!IMPORTANT]
> Named prepared statements are connection-specific in PostgreSQL. They are deallocated when:
>
> - The connection is closed
> - `DISCARD ALL` is executed (which is the default `resetConnection` behavior)
> - The statement is explicitly deallocated with `DEALLOCATE`
>
> For this reason, named prepared statements should be used within a single connection session (using `pool.connect()`) or within a transaction. If you use named prepared statements without `pool.connect()`, the connection is reset after every query, so the statement is prepared again each time it is used and there is no benefit over an unnamed statement.

#### When to use named prepared statements

Named prepared statements are beneficial when:

- You execute the same query many times within a single connection session
- The query is complex and has a significant parsing/planning cost
- You want to reduce the overhead of query preparation

For most use cases, the default extended query protocol (which uses unnamed prepared statements) is sufficient and you don't need to use `sql.prepared`.

## Tips

### Prefer <code>sql.and</code>, <code>sql.or</code>, and <code>sql.list</code> over <code>sql.join</code>

When building dynamic SQL, prefer the semantic helpers over `sql.join` with an explicit glue fragment:

```ts
// Hard to scan — the intent is buried in the glue argument
sql.join([sql.fragment`bar = ${1}`, sql.fragment`baz = ${2}`], sql.fragment` AND `);

// Clear at a glance
sql.and([sql.fragment`bar = ${1}`, sql.fragment`baz = ${2}`]);
```

With `sql.join`, you only learn what the expression does when you reach the glue argument at the end. With `sql.and`, `sql.or`, and `sql.list`, the intent is immediately obvious from the method name. This matters most in code review and when scanning unfamiliar code.

`sql.and` and `sql.or` also filter out `false`, `null`, and `undefined` members, which makes conditional WHERE clauses concise:

```ts
sql.and([
  sql.fragment`status = ${status}`,
  name !== undefined && sql.fragment`name = ${name}`,
  minAge !== undefined && sql.fragment`age >= ${minAge}`,
]);
```

They also parenthesize each member and the combined expression, so conditions compose safely. `sql.join` does not:

```ts
sql.join([sql.fragment`a OR b`, sql.fragment`c`], sql.fragment` AND `);
// a OR b AND c, which PostgreSQL evaluates as a OR (b AND c)

sql.and([sql.fragment`a OR b`, sql.fragment`c`]);
// ((a OR b) AND (c))
```

Reserve `sql.join` for cases where you need a custom glue that isn't `AND`, `OR`, or `, ` — such as `UNION ALL` or `INTERSECT`.

### Compile Zod schemas at build time

Use [zod-compiler](https://github.com/gajus/zod-compiler) to compile Zod schemas at build time. Get 2-74x faster validation.

### Hoist Zod schemas with <code>babel-plugin-zod-hoist</code>

> [!NOTE]
> Prefer `zod-compiler` over `babel-plugin-zod-hoist`.

Every Slonik query requires a result schema (via `sql.type` or `sql.typeAlias`). When schemas are defined inline, they are re-initialized on every function call:

```ts
const getUser = (id: number) => {
  // A new Zod object is allocated every time getUser is called
  return pool.one(
    sql.type(
      z.object({
        id: z.number(),
        name: z.string(),
      }),
    )`SELECT id, name FROM users WHERE id = ${id}`,
  );
};
```

[`babel-plugin-zod-hoist`](https://github.com/gajus/babel-plugin-zod-hoist) automatically lifts Zod schemas to module scope at build time, so the schema is allocated once and reused:

```ts
// After babel-plugin-zod-hoist transforms the code:
const _schema = z.object({
  id: z.number(),
  name: z.string(),
});

const getUser = (id: number) => {
  return pool.one(sql.type(_schema)`SELECT id, name FROM users WHERE id = ${id}`);
};
```

This eliminates repeated allocations without requiring you to manually extract schemas.

### Validate SQL queries with <code>eslint-plugin-slonik</code>

[`eslint-plugin-slonik`](https://github.com/gajus/eslint-plugin-slonik) validates SQL queries written with Slonik against your database schema at lint time. It catches references to non-existent tables and columns, type mismatches between query results and Zod schemas, and other common mistakes before they reach runtime.

## Query methods

### Query options

Every query method accepts options that apply only to that query:

- `settings` – [settings of the database](#changing-the-settings-of-a-query) that apply to the query, e.g. `{ work_mem: "256MB" }`.
- `signal` – an [`AbortSignal`](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal) that [cancels the query](#cancelling-a-query).
- `statementTimeout` – timeout (in milliseconds) after which database is instructed to abort the query. Overrides [`statementTimeout`](#default-timeouts) of the pool. Use `'DISABLE_TIMEOUT'` constant to disable the timeout.

```ts
const rows = await pool.any(sql.unsafe`SELECT * FROM generate_report()`, {
  signal: request.signal,
  statementTimeout: 600_000,
});
```

#### Changing the timeout of a query

Slonik changes the `statement_timeout` setting before the query, and restores it before the next query that uses the same connection. Each takes a round trip to the database. The query does not have to be a part of a transaction, i.e. the option can be used with statements such as `VACUUM` and `CREATE INDEX CONCURRENTLY`.

> [!WARNING]
> If you connect to the database through a pooler that assigns connections to transactions (e.g. PgBouncer with `pool_mode = transaction`), then use `statementTimeout` only for queries that are a part of a transaction. Otherwise, the query and the setting can end up using different connections, and the timeout can apply to queries of other clients.

#### Changing the settings of a query

Use `settings` to change how much memory a query can use, or how the database plans it, without changing the settings of the whole pool, e.g.

```ts
await pool.any(sql.unsafe`SELECT * FROM generate_report()`, {
  settings: {
    jit: false,
    work_mem: "256MB",
  },
});

await pool.query(sql.unsafe`CREATE INDEX CONCURRENTLY ON person (name)`, {
  settings: {
    maintenance_work_mem: "1GB",
  },
});
```

| Setting                                                                                                                                       | Example   |
| --------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| [`hash_mem_multiplier`](https://www.postgresql.org/docs/current/runtime-config-resource.html#GUC-HASH-MEM-MULTIPLIER)                         | `2`       |
| [`jit`](https://www.postgresql.org/docs/current/runtime-config-query.html#GUC-JIT)                                                            | `false`   |
| [`maintenance_work_mem`](https://www.postgresql.org/docs/current/runtime-config-resource.html#GUC-MAINTENANCE-WORK-MEM)                       | `"1GB"`   |
| [`max_parallel_workers_per_gather`](https://www.postgresql.org/docs/current/runtime-config-resource.html#GUC-MAX-PARALLEL-WORKERS-PER-GATHER) | `0`       |
| [`random_page_cost`](https://www.postgresql.org/docs/current/runtime-config-query.html#GUC-RANDOM-PAGE-COST)                                  | `1.1`     |
| [`work_mem`](https://www.postgresql.org/docs/current/runtime-config-resource.html#GUC-WORK-MEM)                                               | `"256MB"` |

Slonik throws `InvalidInputError` if you use any other setting. Memory that is specified as a number is in kilobytes. `work_mem` limits each sort and hash operation, i.e. a single query can use a multiple of it.

Settings are changed and restored the same way as the [timeout of a query](#changing-the-timeout-of-a-query), i.e. they take the same round trips (one to change all of them, and one to restore them), and the same warning applies to connection poolers.

#### Cancelling a query

When the signal is aborted, the query fails with [`StatementCancelledError`](#handling-statementcancellederror):

- If the query is waiting for a connection, or for another query of the same connection, then it is never sent to the database.
- If the query is already running, then Slonik asks the server to cancel it. The query may still complete before the server receives the request, in which case its result is returned. If the server does not respond within `gracefulTerminationTimeout`, then Slonik closes the connection.

This makes it possible to stop queries whose result is no longer needed (e.g. because the user closed the page), and to limit the total time that a query takes. `statementTimeout` does not include the time that the query waits for a connection. `AbortSignal.timeout()` does, e.g.

```ts
await pool.any(sql.unsafe`SELECT * FROM search_products(${term})`, {
  signal: AbortSignal.any([request.signal, AbortSignal.timeout(5_000)]),
});
```

Cancelling a query that is a part of a transaction fails the transaction, like any other error. Run the query in a [nested transaction](#transaction-nesting) to continue the transaction without it.

### <code>any</code>

Returns result rows.

Example:

```ts
const rows = await connection.any(sql.typeAlias("foo")`SELECT foo`);
```

`#any` is similar to `#query` except that it returns rows without fields information.

### <code>anyFirst</code>

Returns value of the first column of every row in the result set.

- Throws `DataIntegrityError` if query returns multiple columns.

Example:

```ts
const fooValues = await connection.anyFirst(sql.typeAlias("foo")`SELECT foo`);
```

### <code>exists</code>

Returns a boolean value indicating whether query produces results.

The query that is passed to this function is wrapped in `SELECT exists()` prior to it getting executed, i.e.

```ts
pool.exists(sql.typeAlias("void")`
  SELECT
  LIMIT 1
`);
```

is equivalent to:

```ts
pool.oneFirst(sql.unsafe`
  SELECT exists(
    SELECT
    LIMIT 1
  )
`);
```

### <code>many</code>

Returns result rows.

- Throws `NotFoundError` if query returns no rows.

Example:

```ts
const rows = await connection.many(sql.typeAlias("foo")`SELECT foo`);
```

### <code>manyFirst</code>

Returns value of the first column of every row in the result set.

- Throws `NotFoundError` if query returns no rows.
- Throws `DataIntegrityError` if query returns multiple columns.

Example:

```ts
const fooValues = await connection.manyFirst(sql.typeAlias("foo")`SELECT foo`);
```

### <code>maybeOne</code>

Selects the first row from the result.

- Returns `null` if row is not found.
- Throws `DataIntegrityError` if query returns multiple rows.

Example:

```ts
const row = await connection.maybeOne(sql.typeAlias("foo")`SELECT foo`);

// row.foo is the result of the `foo` column value of the first row.
```

### <code>maybeOneFirst</code>

Returns value of the first column from the first row.

- Returns `null` if row is not found.
- Throws `DataIntegrityError` if query returns multiple rows.
- Throws `DataIntegrityError` if query returns multiple columns.

Example:

```ts
const foo = await connection.maybeOneFirst(sql.typeAlias("foo")`SELECT foo`);

// foo is the result of the `foo` column value of the first row.
```

### <code>one</code>

Selects the first row from the result.

- Throws `NotFoundError` if query returns no rows.
- Throws `DataIntegrityError` if query returns multiple rows.

Example:

```ts
const row = await connection.one(sql.typeAlias("foo")`SELECT foo`);

// row.foo is the result of the `foo` column value of the first row.
```

> [!NOTE]
> I've been asked "What makes this different from [knex.js](http://knexjs.org/) `knex('foo').limit(1)`?".
> `knex('foo').limit(1)` simply generates "SELECT \* FROM foo LIMIT 1" query.
> `knex` is a query builder; it does not assert the value of the result.
> Slonik `#one` adds assertions about the result of the query.

### <code>oneFirst</code>

Returns value of the first column from the first row.

- Throws `NotFoundError` if query returns no rows.
- Throws `DataIntegrityError` if query returns multiple rows.
- Throws `DataIntegrityError` if query returns multiple columns.

Example:

```ts
const foo = await connection.oneFirst(sql.typeAlias("foo")`SELECT foo`);

// foo is the result of the `foo` column value of the first row.
```

### <code>query</code>

Returns the result of the query, i.e. the rows and what the database reports about them, e.g. `rowCount`.

Example:

```ts
await connection.query(sql.typeAlias("foo")`SELECT foo`);

// {
//   command: 'SELECT',
//   fields: [
//     {
//       dataTypeId: 25,
//       name: 'foo'
//     }
//   ],
//   notices: [],
//   rowCount: 1,
//   rows: [
//     {
//       foo: 'bar'
//     }
//   ],
//   type: 'QueryResult'
// }
```

### <code>record</code>

Returns the result rows as a `key` → `value` record (a plain object).

The query must return exactly two columns, named `"key"` and `"value"`. The record key type must be a `string` or a `number`, which is enforced by requiring that the query is typed using `sql.type` (or `sql.typeAlias`).

- Throws `DataIntegrityError` if query returns rows with columns other than `key` and `value`.
- Throws `DataIntegrityError` if query returns duplicate keys.

Example:

```ts
const memberCounts = await connection.record(sql.type(
  z.object({
    key: z.number(),
    value: z.number(),
  }),
)`
  SELECT
    team_id AS "key",
    count(*)::int AS "value"
  FROM team_member
  GROUP BY team_id
`);

// memberCounts is Record<number, number>, e.g. { 1: 2, 2: 5 }
```

Returns an empty object if query returns no rows.

> [!NOTE]
> `record` is not just a convenience method – it asserts the integrity of the result.
> Building the record manually (e.g. using `Object.fromEntries`) silently drops rows
> that share the same key, e.g. as a result of an incorrect `GROUP BY` clause.
> `record` makes that a `DataIntegrityError`.

### <code>stream</code>

Streams query results.

Example:

```ts
await connection.stream(sql.typeAlias("foo")`SELECT foo`, (stream) => {
  stream.on("data", (row) => {
    row;
    // {
    //   data: {
    //     foo: 'bar'
    //   },
    //   fields: [
    //     {
    //       name: 'foo',
    //       dataTypeId: 25,
    //     }
    //   ]
    // }
  });
});
```

You can also use the [AsyncIterable](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/AsyncIterator) interface:

```ts
await connection.stream(sql.typeAlias("foo")`SELECT foo`, async (stream) => {
  for await (const row of stream) {
    row;
    // {
    //   data: {
    //     foo: 'bar'
    //   },
    //   fields: [
    //     {
    //       name: 'foo',
    //       dataTypeId: 25,
    //     }
    //   ]
    // }
  }
});
```

If the function passed to `stream` returns a promise (e.g. it is an `async` function), `stream` waits for the promise. If the stream fails (e.g. because an interceptor fails to transform a row), `stream` rejects with the error.

[Query options](#query-options) are the third argument. `statementTimeout` includes the time that it takes to process the rows, i.e. processing a lot of rows can require a longer timeout even if the query is fast, e.g.

```ts
await connection.stream(
  sql.typeAlias("foo")`SELECT foo`,
  async (stream) => {
    for await (const row of stream) {
      await processRow(row);
    }
  },
  {
    statementTimeout: "DISABLE_TIMEOUT",
  },
);
```

### <code>transaction</code>

`transaction` method is used to wrap execution of queries in `START TRANSACTION` and `COMMIT` or `ROLLBACK`. `COMMIT` is called if the transaction handler returns a promise that resolves; `ROLLBACK` is called otherwise.

`transaction` method can be used together with `createPool` method. When used to create a transaction from an instance of a pool, a new connection is allocated for the duration of the transaction.

```ts
const result = await connection.transaction(async (transactionConnection) => {
  await transactionConnection.query(sql.unsafe`INSERT INTO foo (bar) VALUES ('baz')`);
  await transactionConnection.query(sql.unsafe`INSERT INTO qux (quux) VALUES ('corge')`);

  return "FOO";
});

result === "FOO";
```

#### Transaction modes

Use the `isolationLevel` and `readOnly` options to set the [modes](https://www.postgresql.org/docs/current/sql-set-transaction.html) of a transaction, e.g.

```ts
const report = await pool.transaction(
  async (transactionConnection) => {
    return {
      invoices: await transactionConnection.any(sql.unsafe`SELECT id, amount FROM invoice`),
      total: await transactionConnection.oneFirst(sql.unsafe`SELECT sum(amount) FROM invoice`),
    };
  },
  {
    isolationLevel: "REPEATABLE READ",
    readOnly: true,
  },
);
```

- `isolationLevel` is `"READ COMMITTED"`, `"READ UNCOMMITTED"`, `"REPEATABLE READ"` or `"SERIALIZABLE"`. PostgreSQL can abort a `REPEATABLE READ` or `SERIALIZABLE` transaction that conflicts with another transaction. Slonik [retries](#transaction-retrying) such a transaction using the same modes.
- `readOnly` is a boolean. If it is `true`, then PostgreSQL rejects queries that write. If it is `false`, then the transaction can write even if transactions are read-only by default.

The modes that are not specified depend on the `default_transaction_isolation` and `default_transaction_read_only` settings of the database.

> [!NOTE]
> [Nested transactions](#transaction-nesting) do not accept these options, because they use the modes of their parent transaction. A function that uses the options must accept `DatabasePool` or `DatabasePoolConnection` instead of `CommonQueryMethods`, which can be a connection that is already in a transaction.

#### Transaction nesting

Slonik uses [`SAVEPOINT`](https://www.postgresql.org/docs/current/sql-savepoint.html) to automatically nest transactions, e.g.

```ts
await connection.transaction(async (t1) => {
  await t1.query(sql.unsafe`INSERT INTO foo (bar) VALUES ('baz')`);

  return t1.transaction((t2) => {
    return t2.query(sql.unsafe`INSERT INTO qux (quux) VALUES ('corge')`);
  });
});
```

is equivalent to:

```sql
START TRANSACTION;
INSERT INTO foo (bar) VALUES ('baz');
SAVEPOINT slonik_savepoint_1;
INSERT INTO qux (quux) VALUES ('corge');
COMMIT;
```

Slonik automatically rolls back to the last savepoint if a query belonging to a transaction results in an error, e.g.

```ts
await connection.transaction(async (t1) => {
  await t1.query(sql.unsafe`INSERT INTO foo (bar) VALUES ('baz')`);

  try {
    await t1.transaction(async (t2) => {
      await t2.query(sql.unsafe`INSERT INTO qux (quux) VALUES ('corge')`);

      return Promise.reject(new Error("foo"));
    });
  } catch (error) {}
});
```

is equivalent to:

```sql
START TRANSACTION;
INSERT INTO foo (bar) VALUES ('baz');
SAVEPOINT slonik_savepoint_1;
INSERT INTO qux (quux) VALUES ('corge');
ROLLBACK TO SAVEPOINT slonik_savepoint_1;
COMMIT;
```

If error is unhandled, then the entire transaction is rolled back, e.g.

```ts
await connection.transaction(async (t1) => {
  await t1.query(sql.typeAlias("void")`INSERT INTO foo (bar) VALUES ('baz')`);

  await t1.transaction(async (t2) => {
    await t2.query(sql.typeAlias("void")`INSERT INTO qux (quux) VALUES ('corge')`);

    await t2.transaction(async (t3) => {
      await t3.query(sql.typeAlias("void")`INSERT INTO uier (grault) VALUES ('garply')`);

      return Promise.reject(new Error("foo"));
    });
  });
});
```

is equivalent to:

```sql
START TRANSACTION;
INSERT INTO foo (bar) VALUES ('baz');
SAVEPOINT slonik_savepoint_1;
INSERT INTO qux (quux) VALUES ('corge');
SAVEPOINT slonik_savepoint_2;
INSERT INTO uier (grault) VALUES ('garply');
ROLLBACK TO SAVEPOINT slonik_savepoint_2;
ROLLBACK TO SAVEPOINT slonik_savepoint_1;
ROLLBACK;
```

#### Transaction retrying

Transactions that are failing with [Transaction Rollback](https://www.postgresql.org/docs/current/errcodes-appendix.html) class errors are automatically retried.

A failing transaction will be rolled back and the callback function passed to the transaction method call will be executed again. Nested transactions are also retried until the retry limit is reached. If the nested transaction keeps failing with a [Transaction Rollback](https://www.postgresql.org/docs/current/errcodes-appendix.html) error, then the parent transaction will be retried until the retry limit is reached.

How many times a transaction is retried is controlled using `transactionRetryLimit` configuration (default: 5). Use the `retryLimit` option of the `transaction` method to override it for a transaction, e.g.

```ts
await connection.transaction(
  async (transactionConnection) => {
    await transactionConnection.query(sql.unsafe`INSERT INTO foo (bar) VALUES ('baz')`);
  },
  {
    retryLimit: 3,
  },
);
```

> [!NOTE]
> Passing the retry limit as the second argument (`connection.transaction(handler, 3)`) is deprecated.

#### Transaction events

Transaction connections provide event emitter functionality to monitor transaction lifecycle events. This allows you to listen for transaction commits, rollbacks, and savepoint operations.

```ts
await connection.transaction(async (transactionConnection) => {
  // Listen for commit events
  transactionConnection.on("commit", ({ transactionId, transactionDepth }) => {
    console.log(`Transaction ${transactionId} committed at depth ${transactionDepth}`);
  });

  // Listen for rollback events
  transactionConnection.on("rollback", ({ transactionId, transactionDepth, error }) => {
    console.log(`Transaction ${transactionId} rolled back:`, error.message);
  });

  // Access transaction metadata
  console.log("Transaction ID:", transactionConnection.transactionId);
  console.log("Transaction Depth:", transactionConnection.transactionDepth);

  await transactionConnection.query(sql.unsafe`INSERT INTO foo (bar) VALUES ('baz')`);

  // Commit event will be emitted automatically when transaction completes
});
```

**Available Events:**

- **`commit`** - Emitted when a top-level transaction (depth = 0) commits successfully
  - Parameters: `(event: {transactionId: string, transactionDepth: number})`
- **`rollback`** - Emitted when a top-level transaction (depth = 0) rolls back due to an error
  - Parameters: `(event: {transactionId: string, transactionDepth: number, error: Error})`
- **`savepoint`** - Emitted when a nested transaction creates a savepoint (depth > 0)
  - Parameters: `(event: {transactionId: string, transactionDepth: number})`
- **`rollbackToSavepoint`** - Emitted when a nested transaction rolls back to its savepoint
  - Parameters: `(event: {transactionId: string, transactionDepth: number, error: Error})`

**Nested Transaction Events:**

```ts
await connection.transaction(async (outerTransaction) => {
  outerTransaction.on("savepoint", ({ transactionId, transactionDepth }) => {
    console.log(`Savepoint created at depth ${transactionDepth}`);
  });

  outerTransaction.on("commit", ({ transactionId, transactionDepth }) => {
    console.log(`Transaction committed at depth ${transactionDepth}`);
  });

  await outerTransaction.transaction(async (innerTransaction) => {
    // This will emit a 'savepoint' event
    // innerTransaction shares the same event emitter as outerTransaction
    await innerTransaction.query(sql.unsafe`INSERT INTO nested (value) VALUES ('test')`);
  });

  // Only the outer transaction will emit a 'commit' event
});
```

**Transaction Metadata:**

Transaction connections provide access to transaction metadata:

- **`transactionId`** - Unique identifier for the transaction (consistent across nested levels)
- **`transactionDepth`** - Current nesting level (0 for top-level, 1+ for nested transactions)

All standard EventEmitter methods are available: `on()`, `off()`, `once()`, `removeListener()`, `removeAllListeners()`, etc.

#### Query retrying

A single query (not part of a transaction) failing with a [Transaction Rollback](https://www.postgresql.org/docs/current/errcodes-appendix.html) class error is automatically retried.

How many times it is retried is controlled by using the `queryRetryLimit` configuration (default: 5).

`queryRetryLimit` does not apply to [streams](#stream). The handler may have already processed some rows. Retrying a transaction can still call the stream handler again.

## Utilities

### <code>parseDsn</code>

```ts
(dsn: string) => ConnectionOptions;
```

Parses DSN to `ConnectionOptions` type.

Example:

```ts
import { parseDsn } from "slonik";

parseDsn("postgresql://foo@localhost/bar?application_name=baz");
```

See [supported parameters](#connection-uri).

### <code>stringifyDsn</code>

```ts
(connectionOptions: ConnectionOptions) => string;
```

Stringifies `ConnectionOptions` to a DSN.

Example:

```ts
import { stringifyDsn } from "slonik";

stringifyDsn({
  host: "localhost",
  username: "foo",
  databaseName: "bar",
  applicationName: "baz",
});
```

## Error handling

All Slonik errors extend from `SlonikError`, i.e. You can catch Slonik specific errors using the following logic.

```ts
import { SlonikError } from "slonik";

try {
  await query();
} catch (error) {
  if (error instanceof SlonikError) {
    // This error is thrown by Slonik.
  }
}
```

### Identifying the query that failed

In addition to `message`, Slonik errors have the following properties:

- `name: string` – the name of the error class, e.g. `UniqueIntegrityConstraintViolationError`.
- `code?: string` – the [PostgreSQL error code](https://www.postgresql.org/docs/current/errcodes-appendix.html), e.g. `23505`. If the connection failed, it is the code of the system error, e.g. `ECONNREFUSED`.
- `sql?: string` – the SQL of the query that failed. It does not include the values that are bound to the query, so it is safe to log. If a transaction fails to start or commit, it is the statement that failed, e.g. `COMMIT`.
- `stack: string` – the stack trace, which includes the code that ran the query.

`code` and `sql` are present only if they apply, e.g. `NotFoundError` does not have `code`, because PostgreSQL did not report an error.

### Original <code>node-postgres</code> error

When error originates from `node-postgres`, the original error is available under [`cause` property](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause).

This property is exposed for debugging purposes only. Do not use it for conditional checks – it can change.

If you require to extract meta-data about a specific type of error (e.g. constraint violation name), raise a GitHub issue describing your use case.

### Handling <code>BackendTerminatedError</code>

`BackendTerminatedError` is thrown when the backend is terminated by the user, i.e. [`pg_terminate_backend`](https://www.postgresql.org/docs/current/functions-admin.html#FUNCTIONS-ADMIN-SIGNAL).

`BackendTerminatedError` must be handled at the connection level, because the connection cannot be used after it, i.e.

```ts
import { BackendTerminatedError } from "slonik";

await pool.connect(async (connection0) => {
  try {
    await pool.connect(async (connection1) => {
      const backendProcessId = await connection1.oneFirst(
        sql.typeAlias("id")`SELECT pg_backend_pid() AS id`,
      );

      setTimeout(() => {
        connection0.query(sql.typeAlias("void")`SELECT pg_terminate_backend(${backendProcessId})`);
      }, 2000);

      await connection1.query(sql.typeAlias("void")`SELECT pg_sleep(30)`);
    });
  } catch (error) {
    if (error instanceof BackendTerminatedError) {
      // Handle backend termination.
    } else {
      throw error;
    }
  }
});
```

### Handling <code>CheckIntegrityConstraintViolationError</code>

`CheckIntegrityConstraintViolationError` is thrown when PostgreSQL responds with [`check_violation`](https://www.postgresql.org/docs/9.4/static/errcodes-appendix.html) (`23514`) error.

It inherits the `columns`, `constraint`, `table` and `detail` properties described under [`IntegrityConstraintViolationError`](#handling-integrityconstraintviolationerror).

### Handling <code>ConnectionError</code>

`ConnectionError` is thrown when connection cannot be established to the PostgreSQL server. [`QueueTimeoutError`](#handling-queuetimeouterror), which is thrown when the pool is full and no connection becomes available within `queueTimeout`, extends `ConnectionError`.

### Handling <code>DatabaseError</code>

`DatabaseError` is thrown when PostgreSQL responds with an error that does not have a dedicated class, e.g. because the query references a column that does not exist, or because a PL/pgSQL function raised an exception. Use `code` to tell these errors apart.

`message` is the message reported by PostgreSQL. The `detail: null | string` and `hint: null | string` properties contain what PostgreSQL reports in addition to it.

```ts
import { DatabaseError } from "slonik";

try {
  await pool.query(sql.typeAlias("void")`SELECT withdraw(${accountId}, ${amount})`);
} catch (error) {
  // The code of errors that are raised using `RAISE EXCEPTION`, unless the function specifies another code.
  if (error instanceof DatabaseError && error.code === "P0001") {
    console.error(error.message, error.detail);
  } else {
    throw error;
  }
}
```

### Handling <code>DataIntegrityError</code>

To handle the case where the data result does not match the expectations, catch `DataIntegrityError` error.

```ts
import { DataIntegrityError } from "slonik";

let row;

try {
  row = await connection.one(sql.typeAlias("foo")`SELECT foo`);
} catch (error) {
  if (error instanceof DataIntegrityError) {
    console.error("There is not exactly one row matching the select criteria.");
  } else {
    throw error;
  }
}
```

### Handling <code>ForeignKeyIntegrityConstraintViolationError</code>

`ForeignKeyIntegrityConstraintViolationError` is thrown when PostgreSQL responds with [`foreign_key_violation`](https://www.postgresql.org/docs/9.4/static/errcodes-appendix.html) (`23503`) error.

It inherits the `columns`, `constraint`, `table` and `detail` properties described under [`IntegrityConstraintViolationError`](#handling-integrityconstraintviolationerror); `columns` holds the column(s) named in the error (the referencing column(s) for a missing key, or the referenced column(s) when a row is still referenced).

### Handling <code>IntegrityConstraintViolationError</code>

`IntegrityConstraintViolationError` is the base class for the constraint-violation errors – `CheckExclusionConstraintViolationError`, `CheckIntegrityConstraintViolationError`, `ForeignKeyIntegrityConstraintViolationError`, `NotNullIntegrityConstraintViolationError` and `UniqueIntegrityConstraintViolationError`. Catch it to handle any constraint violation, and inspect the following properties to determine what was violated:

- `columns: readonly string[]` – the column(s) named in the violation. Prefer branching on these over the physical index name (`constraint`), which is an implementation detail that can change. PostgreSQL only reports the column(s) of a unique or foreign key violation inside `detail`, so Slonik parses them out for you. Expression and partial index columns are not extracted; in that case `columns` is empty – fall back to `constraint` or `detail`.
- `constraint: null | string` – the name of the violated constraint (or index).
- `table: null | string` – the table that the constraint belongs to.
- `detail: null | string` – the raw PostgreSQL error detail, e.g. `Key (email)=(foo@bar.com) already exists.`.
- `column: null | string` – a single column name. PostgreSQL only populates this for `not_null_violation`; otherwise use `columns`.

```ts
import { IntegrityConstraintViolationError } from "slonik";

try {
  await pool.query(sql.typeAlias("void")`
    INSERT INTO person (email) VALUES (${email})
  `);
} catch (error) {
  if (error instanceof IntegrityConstraintViolationError && error.columns.includes("email")) {
    throw new Error("A person with this email address already exists.");
  }

  throw error;
}
```

### Handling <code>NotFoundError</code>

> [!NOTE]
> `NotFoundError` extends from `DataIntegrityError`.

To handle the case where query returns less than one row, catch `NotFoundError` error.

```ts
import { NotFoundError } from "slonik";

let row;

try {
  row = await connection.one(sql.typeAlias("foo")`SELECT foo`);
} catch (error) {
  if (!(error instanceof NotFoundError)) {
    throw error;
  }
}

if (row) {
  // row.foo is the result of the `foo` column value of the first row.
}
```

### Handling <code>NotNullIntegrityConstraintViolationError</code>

`NotNullIntegrityConstraintViolationError` is thrown when PostgreSQL responds with [`not_null_violation`](https://www.postgresql.org/docs/9.4/static/errcodes-appendix.html) (`23502`) error.

It inherits the properties described under [`IntegrityConstraintViolationError`](#handling-integrityconstraintviolationerror). For this error PostgreSQL populates `column` directly, and `columns` contains that single column.

### Handling <code>QueueTimeoutError</code>

`QueueTimeoutError` is thrown when the pool is full and no connection becomes available within [`queueTimeout`](#default-timeouts), e.g. because every connection is held by a long-running transaction. The query is not retried. `QueueTimeoutError` extends `ConnectionError`.

```ts
import { QueueTimeoutError } from "slonik";

try {
  await pool.query(sql.typeAlias("void")`SELECT pg_sleep(1)`);
} catch (error) {
  if (error instanceof QueueTimeoutError) {
    // Every connection was in use for longer than queueTimeout, e.g. respond with 503 Service Unavailable.
  } else {
    throw error;
  }
}
```

### Handling <code>SocketTimeoutError</code>

`SocketTimeoutError` is thrown when the server does not send any data within [`socketTimeout`](#closing-stalled-connections) while a query is in progress. Slonik closes the connection, and the pool replaces it. The server may have executed the query (e.g. if only its response was lost), so retry only queries that are safe to run again.

### Handling <code>StatementCancelledError</code>

`StatementCancelledError` is thrown when a query is cancelled using its [`signal`](#cancelling-a-query), when it is cancelled by the user (i.e. [`pg_cancel_backend`](https://www.postgresql.org/docs/current/functions-admin.html#FUNCTIONS-ADMIN-SIGNAL)) or in case of a timeout.

It should be safe to use the same connection if `StatementCancelledError` is handled, e.g.

```ts
import { StatementCancelledError } from "slonik";

await pool.connect(async (connection0) => {
  await pool.connect(async (connection1) => {
    const backendProcessId = await connection1.oneFirst(
      sql.typeAlias("id")`SELECT pg_backend_pid() AS id`,
    );

    setTimeout(() => {
      connection0.query(sql.typeAlias("void")`SELECT pg_cancel_backend(${backendProcessId})`);
    }, 2000);

    try {
      await connection1.query(sql.typeAlias("void")`SELECT pg_sleep(30)`);
    } catch (error) {
      if (error instanceof StatementCancelledError) {
        // Safe to continue using the same connection.
      } else {
        throw error;
      }
    }
  });
});
```

### Handling <code>StatementTimeoutError</code>

`StatementTimeoutError` inherits from `StatementCancelledError` and it is called only in case of a timeout.

### Handling <code>UniqueIntegrityConstraintViolationError</code>

`UniqueIntegrityConstraintViolationError` is thrown when PostgreSQL responds with [`unique_violation`](https://www.postgresql.org/docs/9.4/static/errcodes-appendix.html) (`23505`) error.

It inherits the `columns`, `constraint`, `table` and `detail` properties described under [`IntegrityConstraintViolationError`](#handling-integrityconstraintviolationerror); for a unique violation `columns` holds the column(s) of the violated unique constraint or index.

### Handling <code>TupleMovedToAnotherPartitionError</code>

`TupleMovedToAnotherPartitionError` is thrown when [`affecting tuple moved into different partition`](https://github.com/postgres/postgres/commit/f16241bef7cc271bff60e23de2f827a10e50dde8).

## Migrations

This library intentionally doesn't handle migrations, because a database client and migrations are conceptually distinct problems.

My personal preference is to use [Flyway](https://flywaydb.org/) – it is a robust solution that many DBAs are already familiar with.

The Slonik community has also shared their successes with these Node.js frameworks:

- [`node-pg-migrate`](https://github.com/salsita/node-pg-migrate)
- [`@slonik/migrator`](https://www.npmjs.com/package/@slonik/migrator) (supports Slonik 27–29)

## Types

This package is using [TypeScript](http://typescriptlang.org/) types.

Refer to [`./packages/slonik/src/types.ts`](./packages/slonik/src/types.ts).

The public interface exports the following types:

- `CommonQueryMethods` (most generic)
- `DatabaseConnection` (`DatabasePool | DatabasePoolConnection`)
- `DatabasePool`
- `DatabasePoolConnection`
- `DatabaseTransactionConnection`

Use these types to annotate `connection` instance in your code base, e.g.

```ts
import { type DatabaseConnection } from "slonik";

export default async (connection: DatabaseConnection, code: string): Promise<number> => {
  return await connection.oneFirst(sql.typeAlias("id")`
    SELECT id
    FROM country
    WHERE code = ${code}
  `);
};
```

See [runtime validation](#runtime-validation).

## Debugging

### Logging

Slonik uses [roarr](https://github.com/gajus/roarr) to log queries.

To enable logging, define `ROARR_LOG=true` environment variable.

By default, Slonik logs only problems, e.g. when a connection cannot be established, a query fails or a transaction is rolled back.

Query-level logging can be added using [`slonik-interceptor-query-logging`](./packages/slonik-interceptor-query-logging) interceptor.

### Capture stack trace

> [!NOTE]
> Requires [`slonik-interceptor-query-logging`](./packages/slonik-interceptor-query-logging).

Enabling `captureStackTrace` configuration will create a stack trace before invoking the query and include the stack trace in the logs, e.g.

```tson
{
  "context": {
    "package": "slonik",
    "namespace": "slonik",
    "logLevel": 20,
    "executionTime": "357 ms",
    "queryId": "01CV2V5S4H57KCYFFBS0BJ8K7E",
    "rowCount": 1,
    "sql": "SELECT schedule_cinema_data_task();",
    "stackTrace": [
      "/node_modules/slonik/dist:162:28",
      "/node_modules/slonik/dist:314:12",
      "/node_modules/slonik/dist:361:20",
      "/node_modules/slonik/dist/utilities:17:13",
      "/src/bin/commands/do-cinema-data-tasks.js:59:21",
      "/src/bin/commands/do-cinema-data-tasks.js:590:45",
      "internal/process/next_tick.js:68:7"
    ],
    "values": []
  },
  "message": "query",
  "sequence": 4,
  "time": 1540915127833,
  "version": "1.0.0"
}
{
  "context": {
    "package": "slonik",
    "namespace": "slonik",
    "logLevel": 20,
    "executionTime": "66 ms",
    "queryId": "01CV2V5SGS0WHJX4GJN09Z3MTB",
    "rowCount": 1,
    "sql": "SELECT cinema_id \"cinemaId\", target_data \"targetData\" FROM cinema_data_task WHERE id = ?",
    "stackTrace": [
      "/node_modules/slonik/dist:162:28",
      "/node_modules/slonik/dist:285:12",
      "/node_modules/slonik/dist/utilities:17:13",
      "/src/bin/commands/do-cinema-data-tasks.js:603:26",
      "internal/process/next_tick.js:68:7"
    ],
    "values": [
      17953947
    ]
  },
  "message": "query",
  "sequence": 5,
  "time": 1540915127902,
  "version": "1.0.0"
}
```

Use [`@roarr/cli`](https://github.com/gajus/roarr-cli) to pretty-print the output.

![Log Roarr pretty-print output.](./.README/log-roarr-pretty-print-output.png)

### Tracing

Set `tracing` to `true` to create [OpenTelemetry](https://opentelemetry.io/) spans, e.g.

```ts
import { createPool } from "slonik";

const pool = await createPool("postgres://", {
  tracing: true,
});
```

Register the OpenTelemetry SDK before Slonik is loaded, e.g. using `node --import ./instrumentation.js`. Otherwise, the spans can be lost.

The span of a query (`slonik.executeQuery`) has the attributes that are defined by the [semantic conventions for PostgreSQL](https://opentelemetry.io/docs/specs/semconv/db/postgresql/), i.e. observability tools recognise it as a database query:

| Attribute                 | Value                                                                                                                            |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `db.system.name`          | `postgresql`                                                                                                                     |
| `db.namespace`            | The name of the database, if the [connection URI](#connection-uri) specifies it.                                                 |
| `db.query.text`           | The SQL that is sent to the database. It does not include the values that are bound to the query.                                |
| `server.address`          | The host, if the connection URI specifies it.                                                                                    |
| `server.port`             | The port, if the connection URI specifies the host and a port other than 5432.                                                   |
| `db.response.status_code` | The [error code](https://www.postgresql.org/docs/current/errcodes-appendix.html), if PostgreSQL reported an error, e.g. `23505`. |
| `error.type`              | If the query failed, `db.response.status_code`, or the name of the error if PostgreSQL did not report one, e.g. `NotFoundError`. |

Slonik also creates spans that describe how long it takes to acquire a connection (e.g. `slonik.connection.acquire`), and to run [interceptors](#interceptors).

> [!NOTE]
> If you also use [`@opentelemetry/instrumentation-pg`](https://www.npmjs.com/package/@opentelemetry/instrumentation-pg), then every query is reported twice, because it creates its own span for every query.

## Syntax Highlighting

### VS Code Syntax Highlighting Extension

The [`vscode-sql-lit` extension](https://marketplace.visualstudio.com/items?itemName=thebearingedge.vscode-sql-lit) provides syntax highlighting for VS Code:
![Syntax highlighting in VS Code](./.README/vscode-syntax-highlighting.png)
