import { executeQuery } from "../routines/executeQuery.js";
import type { ExecutionRoutine } from "../routines/executeQuery.js";
import type { Field, InternalQueryMethod, QueryResultRow } from "../types.js";
import type { DriverNotice, DriverQueryResult } from "@slonik/driver";
import { SlonikError } from "@slonik/errors";

const executionRoutine: ExecutionRoutine = async (
  finalConnection,
  finalSql,
  finalValues,
  _queryContext,
  queryTokens,
  queryOptions,
) => {
  const result: DriverQueryResult & { notices?: DriverNotice[] } = await finalConnection.query(
    finalSql,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    finalValues as any[],
    // Pass query options (the options of the query method, statement name for prepared statements
    // and per-query type parsers)
    queryTokens.name || queryTokens.typeParsers || queryOptions
      ? { ...queryOptions, name: queryTokens.name, typeParsers: queryTokens.typeParsers }
      : undefined,
  );

  const rows = (result.rows || []) as QueryResultRow[];

  return {
    command: result.command,
    // The driver already returns fields in Slonik's `{ dataTypeId, name }` shape
    // (see `DriverField`), so we forward the array directly instead of
    // re-allocating an identical array of objects on every query.
    fields: (result.fields ?? []) as Field[],
    notices: result.notices ?? [],
    // Statements whose command tag has no row count (e.g. SHOW, EXPLAIN) can still return rows.
    rowCount: result.rowCount ?? rows.length,
    rows,
    type: "QueryResult",
  };
};

export const query: InternalQueryMethod = async (
  connectionLogger,
  connection,
  clientConfiguration,
  slonikSql,
  inheritedQueryId,
  queryOptions,
  integrityValidation,
) => {
  try {
    return await executeQuery(
      connectionLogger,
      connection,
      clientConfiguration,
      slonikSql,
      inheritedQueryId,
      executionRoutine,
      false,
      integrityValidation,
      queryOptions,
    );
  } catch (error) {
    if (error instanceof SlonikError) {
      connection.events.emit("error", error);
    }

    throw error;
  }
};
