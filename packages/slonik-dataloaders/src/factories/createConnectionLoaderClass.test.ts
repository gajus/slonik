import type { ColumnIdentifiers } from "../types.js";
import { createConnectionLoaderClass } from "./createConnectionLoaderClass.js";
import type { Query, QueryResultRow } from "@slonik/types";
import { parse } from "graphql";
import type { FieldNode, GraphQLResolveInfo, OperationDefinitionNode } from "graphql";
import { createPool, SchemaValidationError, sql } from "slonik";
import type { DatabasePool, Interceptor } from "slonik";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";

const POSTGRES_DSN =
  // eslint-disable-next-line n/no-process-env
  process.env.POSTGRES_DSN ?? "postgres://postgres:postgres@localhost:5432";

const getInfo = (fields: string[]): Pick<GraphQLResolveInfo, "fieldNodes" | "fragments"> => {
  const document = parse(`{ connection { ${fields.join(" ")} } }`);

  return {
    fieldNodes: [
      (document.definitions[0] as OperationDefinitionNode).selectionSet.selections[0] as FieldNode,
    ],
    fragments: {},
  };
};

const PersonConnectionLoader = createConnectionLoaderClass({
  query: sql.type(
    z
      .object({
        id: z.number(),
        name: z.string(),
        uid: z.string(),
      })
      .strict(),
  )`
    SELECT
      id,
      uid,
      name
    FROM person
  `,
});

const getNodeIds = (edges) => edges.map(({ node }) => node.id);

describe("createConnectionLoaderClass", { sequential: true }, () => {
  let pool: DatabasePool;

  let queries: Query[] = [];

  beforeAll(async () => {
    pool = await createPool(POSTGRES_DSN, {
      interceptors: [
        {
          beforeQueryExecution: (executionContext, query) => {
            queries.push(query);

            return null;
          },
          name: "foo",
        },
      ],
    });

    await pool.query(sql.unsafe`
      CREATE TABLE IF NOT EXISTS person (
        id integer NOT NULL PRIMARY KEY,
        uid text NOT NULL,
        name text NOT NULL
      );
    `);

    await pool.query(sql.unsafe`
      INSERT INTO person
        (id, uid, name)
      VALUES
        (1, 'a', 'aaa'),
        (2, 'b', 'aaa'),
        (3, 'c', 'bbb'),
        (4, 'd', 'bbb'),
        (5, 'e', 'ccc'),
        (6, 'f', 'ccc'),
        (7, 'g', 'ddd'),
        (8, 'h', 'ddd'),
        (9, 'i', 'eee'),
        (10, 'j', 'eee');
    `);
  });

  beforeEach(() => {
    queries = [];
  });

  afterAll(async () => {
    if (pool) {
      await pool.query(sql.unsafe`
        DROP TABLE IF EXISTS person;
      `);

      await pool.end();
    }
  });

  const countTaggedQueries = (tagName: string) =>
    queries.filter((query) => query.sql.includes(tagName)).length;

  it("loads all records with no additional options", async () => {
    const loader = new PersonConnectionLoader(pool);
    const result = await loader.load({});

    expect(result).toMatchObject({
      pageInfo: {
        endCursor: result.edges[9].cursor,
        hasNextPage: false,
        hasPreviousPage: false,
        startCursor: result.edges[0].cursor,
      },
    });

    expect(countTaggedQueries("@count-query")).toEqual(1);
    expect(countTaggedQueries("@edges-query")).toEqual(1);

    expect(result.edges).toHaveLength(10);
  });

  it("loads records in ascending order", async () => {
    const loader = new PersonConnectionLoader(pool);
    const result = await loader.load({
      orderBy: ({ uid }) => [[uid, "ASC"]],
    });

    expect(result.edges[0].node.id).toEqual(1);
    expect(result.edges[9].node.id).toEqual(10);
  });

  it("loads records in descending order", async () => {
    const loader = new PersonConnectionLoader(pool);
    const result = await loader.load({
      orderBy: ({ uid }) => [[uid, "DESC"]],
    });

    expect(result.edges[0].node.id).toEqual(10);
    expect(result.edges[9].node.id).toEqual(1);
  });

  it("loads records with ORDER expression (batch)", async () => {
    const loader = new PersonConnectionLoader(pool);
    const [a, b] = await Promise.all([
      loader.load({
        orderBy: ({ uid }) => [[uid, "ASC"]],
      }),
      loader.load({
        orderBy: ({ uid }) => [[uid, "DESC"]],
      }),
    ]);

    expect(getNodeIds(a.edges)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(getNodeIds(b.edges)).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
  });

  it("loads records with multiple ORDER BY expressions", async () => {
    const loader = new PersonConnectionLoader(pool);
    const result = await loader.load({
      orderBy: ({ name, uid }) => [
        [name, "ASC"],
        [uid, "DESC"],
      ],
    });

    expect(getNodeIds(result.edges)).toEqual([2, 1, 4, 3, 6, 5, 8, 7, 10, 9]);
  });

  it("loads records with complex ORDER BY expression", async () => {
    const loader = new PersonConnectionLoader(pool);
    const result = await loader.load({
      orderBy: ({ uid }) => [[sql.fragment`${uid}`, "ASC"]],
    });

    expect(getNodeIds(result.edges)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it("loads records with WHERE expression", async () => {
    const loader = new PersonConnectionLoader(pool);
    const result = await loader.load({
      where: ({ name }) => sql.fragment`${name} = 'eee'`,
    });

    expect(getNodeIds(result.edges)).toEqual([9, 10]);
  });

  it("loads records with WHERE expression (batch)", async () => {
    const loader = new PersonConnectionLoader(pool);
    const [a, b] = await Promise.all([
      loader.load({
        where: ({ name }) => sql.fragment`${name} = 'aaa'`,
      }),
      loader.load({
        where: ({ name }) => sql.fragment`${name} = 'bbb'`,
      }),
    ]);

    expect(getNodeIds(a.edges)).toEqual([1, 2]);
    expect(getNodeIds(b.edges)).toEqual([3, 4]);
  });

  it("loads records with WHERE expression (batch; miss)", async () => {
    const loader = new PersonConnectionLoader(pool);

    const [a, b, c] = await Promise.all([
      loader.load({
        where: ({ name }) => sql.fragment`${name} = 'aaa'`,
      }),
      loader.load({
        where: ({ name }) => sql.fragment`${name} = 'xxx'`,
      }),
      loader.load({
        where: ({ name }) => sql.fragment`${name} = 'bbb'`,
      }),
    ]);

    expect(getNodeIds(a.edges)).toEqual([1, 2]);
    expect(getNodeIds(b.edges)).toEqual([]);
    expect(getNodeIds(c.edges)).toEqual([3, 4]);
  });

  it("loads records with where expressions that bind bigint values", async () => {
    const loader = new PersonConnectionLoader(pool);
    const results = await Promise.all(
      [1n, 2n].map((personId) => {
        return loader.load({
          where: ({ id }) => sql.fragment`${id} = ${personId}`,
        });
      }),
    );

    expect(results.map(({ edges }) => getNodeIds(edges))).toEqual([[1], [2]]);
  });

  it("loads records with LIMIT", async () => {
    const loader = new PersonConnectionLoader(pool);
    const result = await loader.load({
      limit: 4,
      orderBy: ({ uid }) => [[uid, "ASC"]],
    });

    expect(getNodeIds(result.edges)).toEqual([1, 2, 3, 4]);
  });

  it("loads records with LIMIT and OFFSET", async () => {
    const loader = new PersonConnectionLoader(pool);
    const result = await loader.load({
      limit: 4,
      offset: 4,
      orderBy: ({ uid }) => [[uid, "ASC"]],
    });

    expect(getNodeIds(result.edges)).toEqual([5, 6, 7, 8]);
  });

  it("paginates through the records forwards", async () => {
    const loader = new PersonConnectionLoader(pool);
    const firstResult = await loader.load({
      limit: 4,
      orderBy: ({ uid }) => [[uid, "ASC"]],
    });

    expect(getNodeIds(firstResult.edges)).toEqual([1, 2, 3, 4]);
    expect(firstResult.pageInfo).toMatchObject({
      hasNextPage: true,
      hasPreviousPage: false,
    });

    const secondResult = await loader.load({
      cursor: firstResult.pageInfo.endCursor,
      limit: 4,
      orderBy: ({ uid }) => [[uid, "ASC"]],
    });

    expect(getNodeIds(secondResult.edges)).toEqual([5, 6, 7, 8]);
    expect(secondResult.pageInfo).toMatchObject({
      hasNextPage: true,
      hasPreviousPage: true,
    });

    const thirdResult = await loader.load({
      cursor: secondResult.pageInfo.endCursor,
      limit: 4,
      orderBy: ({ uid }) => [[uid, "ASC"]],
    });

    expect(getNodeIds(thirdResult.edges)).toEqual([9, 10]);
    expect(thirdResult.pageInfo).toMatchObject({
      hasNextPage: false,
      hasPreviousPage: true,
    });

    const fourthResult = await loader.load({
      cursor: thirdResult.pageInfo.endCursor,
      limit: 4,
      orderBy: ({ uid }) => [[uid, "ASC"]],
    });

    expect(getNodeIds(fourthResult.edges)).toEqual([]);
    expect(fourthResult.pageInfo).toMatchObject({
      hasNextPage: false,
      hasPreviousPage: true,
    });
  });

  it("paginates through the records backwards", async () => {
    const loader = new PersonConnectionLoader(pool);
    const firstResult = await loader.load({
      limit: 4,
      orderBy: ({ uid }) => [[uid, "ASC"]],
      reverse: true,
    });

    expect(getNodeIds(firstResult.edges)).toEqual([7, 8, 9, 10]);
    expect(firstResult.pageInfo).toMatchObject({
      hasNextPage: false,
      hasPreviousPage: true,
    });

    const secondResult = await loader.load({
      cursor: firstResult.pageInfo.startCursor,
      limit: 4,
      orderBy: ({ uid }) => [[uid, "ASC"]],
      reverse: true,
    });

    expect(getNodeIds(secondResult.edges)).toEqual([3, 4, 5, 6]);
    expect(secondResult.pageInfo).toMatchObject({
      hasNextPage: true,
      hasPreviousPage: true,
    });

    const thirdResult = await loader.load({
      cursor: secondResult.pageInfo.startCursor,
      limit: 4,
      orderBy: ({ uid }) => [[uid, "ASC"]],
      reverse: true,
    });

    expect(getNodeIds(thirdResult.edges)).toEqual([1, 2]);
    expect(thirdResult.pageInfo).toMatchObject({
      hasNextPage: true,
      hasPreviousPage: false,
    });

    const fourthResult = await loader.load({
      cursor: thirdResult.pageInfo.startCursor,
      limit: 4,
      orderBy: ({ uid }) => [[uid, "ASC"]],
      reverse: true,
    });

    expect(getNodeIds(fourthResult.edges)).toEqual([]);
    expect(fourthResult.pageInfo).toMatchObject({
      hasNextPage: true,
      hasPreviousPage: false,
    });
  });

  describe("when a sort value is NULL", () => {
    const NickConnectionLoader = createConnectionLoaderClass({
      query: sql.type(
        z
          .object({
            id: z.number(),
            name: z.string(),
            nick: z.string().nullable(),
          })
          .strict(),
      )`
        SELECT
          id,
          name,
          nick
        FROM person_nick
      `,
    });

    type NickOrderBy = Parameters<InstanceType<typeof NickConnectionLoader>["load"]>[0]["orderBy"];

    beforeAll(async () => {
      await pool.query(sql.unsafe`
        CREATE TABLE IF NOT EXISTS person_nick (
          id integer NOT NULL PRIMARY KEY,
          name text NOT NULL,
          nick text
        );
      `);

      await pool.query(sql.unsafe`
        INSERT INTO person_nick
          (id, name, nick)
        VALUES
          (1, 'x', 'b'),
          (2, 'x', NULL),
          (3, 'y', 'a'),
          (4, 'x', NULL),
          (5, 'y', NULL),
          (6, 'x', 'a'),
          (7, 'y', 'b');
      `);
    });

    afterAll(async () => {
      await pool.query(sql.unsafe`
        DROP TABLE IF EXISTS person_nick;
      `);
    });

    const paginateForwards = async (orderBy: NickOrderBy, limit: number) => {
      const loader = new NickConnectionLoader(pool);
      const ids: number[] = [];
      let cursor: null | string = null;

      for (let page = 0; page < 20; page++) {
        const result = await loader.load({ cursor, limit, orderBy });

        ids.push(...getNodeIds(result.edges));

        expect(result.pageInfo.hasPreviousPage).toEqual(page > 0);

        if (!result.pageInfo.hasNextPage) {
          break;
        }

        cursor = result.pageInfo.endCursor;
      }

      return ids;
    };

    const paginateBackwards = async (orderBy: NickOrderBy, limit: number) => {
      const loader = new NickConnectionLoader(pool);
      const ids: number[] = [];
      let cursor: null | string = null;

      for (let page = 0; page < 20; page++) {
        const result = await loader.load({ cursor, limit, orderBy, reverse: true });

        ids.unshift(...getNodeIds(result.edges));

        expect(result.pageInfo.hasNextPage).toEqual(page > 0);

        if (!result.pageInfo.hasPreviousPage) {
          break;
        }

        cursor = result.pageInfo.startCursor;
      }

      return ids;
    };

    const expectEveryRowOnce = async (orderBy: NickOrderBy, expectedIds: number[]) => {
      const loader = new NickConnectionLoader(pool);
      const result = await loader.load({ orderBy });

      expect(getNodeIds(result.edges)).toEqual(expectedIds);

      for (let limit = 1; limit <= expectedIds.length + 1; limit++) {
        expect(await paginateForwards(orderBy, limit), `forwards, limit ${limit}`).toEqual(
          expectedIds,
        );
        expect(await paginateBackwards(orderBy, limit), `backwards, limit ${limit}`).toEqual(
          expectedIds,
        );
      }
    };

    it("paginates with the NULL column first in ascending order", async () => {
      await expectEveryRowOnce(
        ({ id, nick }) => [
          [nick, "ASC"],
          [id, "ASC"],
        ],
        [3, 6, 1, 7, 2, 4, 5],
      );
    });

    it("paginates with the NULL column first in descending order", async () => {
      await expectEveryRowOnce(
        ({ id, nick }) => [
          [nick, "DESC"],
          [id, "ASC"],
        ],
        [2, 4, 5, 1, 7, 3, 6],
      );
    });

    it("paginates with the NULL column after another sort expression", async () => {
      await expectEveryRowOnce(
        ({ id, name, nick }) => [
          [name, "ASC"],
          [nick, "ASC"],
          [id, "DESC"],
        ],
        [6, 1, 4, 2, 3, 7, 5],
      );

      await expectEveryRowOnce(
        ({ id, name, nick }) => [
          [name, "DESC"],
          [nick, "DESC"],
          [id, "ASC"],
        ],
        [5, 7, 3, 2, 4, 1, 6],
      );
    });

    it("loads the rows after a cursor that points at a NULL value", async () => {
      const loader = new NickConnectionLoader(pool);
      const orderBy: NickOrderBy = ({ id, nick }) => [
        [nick, "ASC"],
        [id, "ASC"],
      ];

      const all = await loader.load({ orderBy });
      const nullEdge = all.edges.find(({ node }) => node.id === 2);

      const result = await loader.load({ cursor: nullEdge?.cursor, orderBy });

      expect(getNodeIds(result.edges)).toEqual([4, 5]);
    });

    it("paginates with an expression that the schema does not describe", async () => {
      await expectEveryRowOnce(
        ({ id, nick }) => [
          [sql.fragment`upper(${nick})`, "ASC"],
          [id, "ASC"],
        ],
        [3, 6, 1, 7, 2, 4, 5],
      );
    });

    it("does not check for NULL if the schema does not allow it", async () => {
      const loader = new NickConnectionLoader(pool);
      const orderBy: NickOrderBy = ({ id }) => [[id, "ASC"]];

      const firstResult = await loader.load({ limit: 4, orderBy });

      queries = [];

      const secondResult = await loader.load({
        cursor: firstResult.pageInfo.endCursor,
        limit: 4,
        orderBy,
      });

      expect(getNodeIds(secondResult.edges)).toEqual([5, 6, 7]);

      // Otherwise, PostgreSQL 18 and older cannot use an index to find the next page.
      expect(queries.filter((query) => query.sql.includes("IS NULL"))).toEqual([]);
    });
  });

  it("batches loaded records", async () => {
    const loader = new PersonConnectionLoader(pool);

    const results = await Promise.all([
      loader.load({
        orderBy: ({ uid }) => [[uid, "ASC"]],
      }),
      loader.load({
        orderBy: ({ uid }) => [[uid, "DESC"]],
      }),
    ]);

    expect(countTaggedQueries("@count-query")).toEqual(1);
    expect(countTaggedQueries("@edges-query")).toEqual(1);

    expect(getNodeIds(results[0].edges)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(getNodeIds(results[1].edges)).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
  });

  it("caches loaded records", async () => {
    const loader = new PersonConnectionLoader(pool);

    const resultsA = await loader.load({
      orderBy: ({ uid }) => [[uid, "ASC"]],
    });
    const resultsB = await loader.load({
      orderBy: ({ uid }) => [[uid, "ASC"]],
    });

    expect(countTaggedQueries("@count-query")).toEqual(1);
    expect(countTaggedQueries("@edges-query")).toEqual(1);

    expect(getNodeIds(resultsA.edges)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(getNodeIds(resultsB.edges)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it("gets the count", async () => {
    const loader = new PersonConnectionLoader(pool);
    const result = await loader.load({
      info: getInfo(["count"]),
      where: ({ name }) => sql.fragment`${name} = 'ccc'`,
    });

    expect(result.count).toEqual(2);
  });

  it("gets the count without fetching edges", async () => {
    const loader = new PersonConnectionLoader(pool);
    const result = await loader.load({
      info: getInfo(["count"]),
      where: ({ name }) => sql.fragment`${name} = 'ccc'`,
    });

    expect(result.count).toEqual(2);
    expect(result.edges.length).toEqual(0);
  });

  it("gets the count without fetching edges (batch)", async () => {
    const loader = new PersonConnectionLoader(pool);
    const results = await Promise.all([
      loader.load({
        info: getInfo(["count"]),
        where: ({ name }) => sql.fragment`${name} = 'ccc'`,
      }),
      loader.load({
        info: getInfo(["count"]),
        where: ({ name }) => sql.fragment`${name} = 'eee'`,
      }),
    ]);

    expect(results[0].count).toEqual(2);
    expect(results[0].edges.length).toEqual(0);
    expect(results[1].count).toEqual(2);
    expect(results[1].edges.length).toEqual(0);
  });

  it("gets a mix of count and edges (batch)", async () => {
    const loader = new PersonConnectionLoader(pool);

    const results = await Promise.all([
      loader.load({
        info: getInfo(["edges"]),
        where: ({ name }) => sql.fragment`${name} = 'eee'`,
      }),
      loader.load({
        info: getInfo(["count"]),
        where: ({ name }) => sql.fragment`${name} = 'eee'`,
      }),
    ]);

    expect(results[0].count).toEqual(0);
    expect(results[1].count).toEqual(2);
  });

  it("gets the edges without fetching count", async () => {
    const loader = new PersonConnectionLoader(pool);
    const results = await Promise.all([
      loader.load({
        info: getInfo(["edges"]),
        where: ({ name }) => sql.fragment`${name} = 'ccc'`,
      }),
      loader.load({
        info: getInfo(["pageInfo"]),
        where: ({ name }) => sql.fragment`${name} = 'eee'`,
      }),
    ]);

    expect(results[0].count).toEqual(0);
    expect(results[0].edges.length).toEqual(2);
    expect(results[1].count).toEqual(0);
    expect(results[1].edges.length).toEqual(2);
  });

  it("fetches edges for fields provided in resolverFieldsThatRequireFetchingEdges config variable", async () => {
    const loaderClass = createConnectionLoaderClass({
      query: sql.type(
        z
          .object({
            id: z.number(),
            name: z.string(),
            uid: z.string(),
          })
          .strict(),
      )`
        SELECT
          id,
          uid,
          name
        FROM person
      `,
      resolverFieldsThatRequireFetchingEdges: ["data"],
    });

    const loader = new loaderClass(pool);
    const result = await loader.load({
      info: getInfo(["data"]),
    });

    expect(countTaggedQueries("@count-query")).toEqual(0);
    expect(countTaggedQueries("@edges-query")).toEqual(1);

    expect(result.count).toEqual(0);
    expect(result.edges.length).toEqual(10);
  });
});

describe("createConnectionLoaderClass (with validation)", () => {
  let pool: DatabasePool;

  beforeAll(async () => {
    // eslint-disable-next-line unicorn/consistent-function-scoping
    const createResultParserInterceptor = (): Interceptor => {
      return {
        name: "foo",
        transformRow: (executionContext, actualQuery, row) => {
          const { resultParser } = executionContext;

          // @ts-expect-error _any is not exposed through the zod typings, but does exist on ZodTypeAny
          if (!resultParser || resultParser._any) {
            return row;
          }

          const validationResult = resultParser["~standard"]?.validate(row);

          if (validationResult instanceof Promise) {
            throw new TypeError("Expected validation result to be synchronous");
          }

          if (validationResult.issues) {
            throw new SchemaValidationError(actualQuery, row, validationResult.issues);
          }

          return validationResult.value as QueryResultRow;
        },
      };
    };

    pool = await createPool(POSTGRES_DSN, {
      interceptors: [createResultParserInterceptor()],
    });

    await pool.query(sql.unsafe`
      CREATE TABLE IF NOT EXISTS person (
        id integer NOT NULL PRIMARY KEY,
        uid text NOT NULL,
        name text NOT NULL
      );
    `);

    await pool.query(sql.unsafe`
      INSERT INTO person
        (id, uid, name)
      VALUES
        (1, 'a', 'aaa'),
        (2, 'b', 'aaa'),
        (3, 'c', 'bbb'),
        (4, 'd', 'bbb'),
        (5, 'e', 'ccc'),
        (6, 'f', 'ccc'),
        (7, 'g', 'ddd'),
        (8, 'h', 'ddd'),
        (9, 'i', 'eee'),
        (10, 'j', 'eee');
    `);
  });

  afterAll(async () => {
    if (pool) {
      await pool.query(sql.unsafe`
        DROP TABLE IF EXISTS person;
      `);

      await pool.end();
    }
  });

  it("loads all records with row validation", async () => {
    const loader = new PersonConnectionLoader(pool);
    const result = await loader.load({});

    expect(result.edges).toHaveLength(10);
  });

  it("loads all records with row validation (unsafe)", async () => {
    const UnsafePersonConnectionLoader = createConnectionLoaderClass({
      query: sql.unsafe`
        SELECT
          id,
          uid,
          name
        FROM person
      `,
    });

    const loader = new UnsafePersonConnectionLoader(pool);

    const result = await loader.load({
      orderBy: (identifiers) => [[(identifiers as ColumnIdentifiers<{ uid: string }>).uid, "ASC"]],
    });

    expect(getNodeIds(result.edges)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it("fails with schema validation error", async () => {
    const BadConnectionLoader = createConnectionLoaderClass({
      query: sql.type(
        z.object({
          id: z.string(),
          uid: z.string(),
        }),
      )`
        SELECT
          id,
          uid
        FROM person
      `,
    });

    const loader = new BadConnectionLoader(pool);

    await expect(loader.load({})).rejects.toThrowError(SchemaValidationError);
  });
});
