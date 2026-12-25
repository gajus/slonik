---
"@slonik/pg-driver": patch
---

add `@types/pg` as a dependency. Without it, TypeScript did not know the type of the `DatabaseError` that `@slonik/pg-driver` exports, e.g. `if (error.cause instanceof DatabaseError) console.log(error.cause.code)` failed with "Property 'code' does not exist on type 'Error'", unless the project had `@types/pg` installed.
