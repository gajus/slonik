---
"@slonik/driver": minor
"@slonik/pg-driver": minor
"slonik": minor
---

add `settings` option to every query method, which changes memory and planner settings of the database for that query, e.g. `pool.any(query, { settings: { work_mem: "256MB" } })`. Supported settings are `hash_mem_multiplier`, `jit`, `maintenance_work_mem`, `max_parallel_workers_per_gather`, `random_page_cost` and `work_mem`.
