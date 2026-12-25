# Slonik Driver for `pg`

```ts
import { createPgDriverFactory, DatabaseError } from "@slonik/pg-driver";
```

## Error handling

All Slonik errors extend from `SlonikError`. `SlonikError` uses `cause` property to store the original error, which might be a `DatabaseError` from `pg`. Example:

```ts
import { DatabaseError } from "@slonik/pg-driver";

pool.on("error", (error) => {
  const cause = error.cause;

  if (cause instanceof DatabaseError) {
    console.log(cause.code);
  }
});
```

This allows you to handle errors based on the lower-level error codes provided by `pg` driver.

Example of handling all errors that could warrant a fatal error:

```ts
import { DatabaseError } from "@slonik/pg-driver";

const fatalErrorClasses = [
  // Insufficient Resources
  "53",
  // System Error
  "58",
  // Internal Error
  "XX",
];

pool.on("error", (error) => {
  if (error.cause instanceof DatabaseError && error.cause.code) {
    const classCode = error.cause.code.slice(0, 2);

    if (fatalErrorClasses.includes(classCode)) {
      // Initiate shutdown, because the database cannot execute queries.
    }
  }
});
```

> [!NOTE]
> The `error` event is emitted when a query fails. It is not emitted when a connection cannot be established (e.g. because of a wrong password). In that case, the query method throws `ConnectionError`.
