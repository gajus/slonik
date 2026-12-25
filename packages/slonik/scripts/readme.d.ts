// The names that the examples of the README files use without declaring them.

// An import would make this file a module, and its declarations would no longer be global.
/* oxlint-disable typescript/consistent-type-imports */

declare const connection: import("slonik").DatabasePoolConnection;
declare const pool: import("slonik").DatabasePool;
declare const raw: typeof import("slonik-sql-tag-raw").raw;
declare const z: typeof import("zod").z;

// "Slonik documentation assumes that these type aliases are defined"
declare const sql: import("slonik").SqlTag<{
  foo: import("zod").ZodObject<{ foo: import("zod").ZodString }>;
  id: import("zod").ZodObject<{ id: import("zod").ZodNumber }>;
  void: import("zod").ZodObject<Record<never, never>, import("zod/v4/core").$strict>;
}>;

// Values that belong to the program of the reader.
declare const accountId: number;
declare const age: number;
declare const amount: number;
declare const bar: string;
declare const countryCode: string;
declare const email: string;
declare const embedding: { data: number[] };
declare const eventPayload: unknown;
declare const id: number;
declare const minAge: number;
declare const name: string;
declare const ownerId: number;
declare const processRow: (row: unknown) => Promise<void>;
declare const query: () => Promise<unknown>;
declare const request: Request;
declare const sanitizeJsonPayload: (value: unknown) => import("slonik").SerializableValue;
declare const status: string;
declare const tenantId: number;
declare const term: string;
declare const userInput: string;

// Names that a preceding example declares.
declare const createResultParserInterceptor: () => import("slonik").Interceptor;
declare const personObject: import("zod").ZodObject<{
  id: import("zod").ZodNumber;
  name: import("zod").ZodString;
}>;
declare const personQuery: import("slonik").QuerySqlToken<typeof personObject>;
declare const vector: (embeddings: number[]) => import("slonik").FragmentSqlToken;
type DatabaseRecordIdType = number;

// Types that the signatures refer to, but `slonik` does not export.
type ConnectionContext = Parameters<
  NonNullable<import("slonik").Interceptor["afterPoolConnection"]>
>[0];
type StandardSchemaV1 = import("@standard-schema/spec").StandardSchemaV1;
declare namespace tls {
  type ConnectionOptions = import("node:tls").ConnectionOptions;
}

// TypeScript 5 does not include the types of `Temporal`.
/* oxlint-disable no-redeclare */
declare namespace Temporal {
  type Duration = import("@slonik/sql-tag").TemporalDuration;
  type Instant = import("@slonik/sql-tag").TemporalInstant;
  type PlainDate = import("@slonik/sql-tag").TemporalPlainDate;
  type ZonedDateTime = import("@slonik/sql-tag").TemporalInstant;
  const Duration: { from: (duration: Partial<Duration>) => Duration };
  const Now: { instant: () => Instant };
  const PlainDate: { from: (date: string) => PlainDate };
}

// @slonik/dataloaders
declare const User: import("zod").ZodObject<{
  email: import("zod").ZodString;
  firstName: import("zod").ZodString;
  id: import("zod").ZodNumber;
}>;
declare const loader: InstanceType<
  ReturnType<typeof import("@slonik/dataloaders").createConnectionLoaderClass<typeof User>>
>;
declare const after: string;
declare const before: string;
declare const first: number;
declare const info: Parameters<typeof loader.load>[0]["info"];
declare const last: number;

// Packages that are not installed.
declare module "node-cache";
declare module "valibot";
