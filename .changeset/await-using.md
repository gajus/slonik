---
"slonik": minor
---

support declaring a pool using `await using`, e.g. `await using pool = await createPool("postgres://")`. The pool is ended when the scope that declares it exits, including when it exits because of an error.
