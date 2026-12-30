import { executeQuery } from "../routines/executeQuery.js";
import type { ExecutionRoutine } from "../routines/executeQuery.js";
import type {
  ClientConfiguration,
  Interceptor,
  InternalStreamFunction,
  Query,
  QueryContext,
  QueryResultRow,
  StreamHandler,
} from "../types.js";
import type { DriverStreamResult } from "@slonik/driver";
import { SlonikError, StatementCancelledError } from "@slonik/errors";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

type AsyncRowTransformer = NonNullable<Interceptor["transformRowAsync"]>;
type RowTransformer = NonNullable<Interceptor["transformRow"]>;
const createTransformStream = (
  clientConfiguration: ClientConfiguration,
  queryContext: QueryContext,
  query: Query,
) => {
  const rowTransformers: RowTransformer[] = [];

  for (const interceptor of clientConfiguration.interceptors) {
    if (interceptor.transformRow) {
      rowTransformers.push(interceptor.transformRow);
    }
  }

  const asyncRowTransformers: AsyncRowTransformer[] = [];

  for (const interceptor of clientConfiguration.interceptors) {
    if (interceptor.transformRowAsync) {
      asyncRowTransformers.push(interceptor.transformRowAsync);
    }
  }

  return new Transform({
    objectMode: true,
    async transform(datum: DriverStreamResult, enc, callback) {
      if (!datum.row) {
        callback(new Error('"row" not available'));

        return;
      }

      if (!datum.fields) {
        callback(new Error('"fields" not available'));

        return;
      }

      let finalRow = datum.row as QueryResultRow;

      // Node.js ignores the promise returned by `transform`, so errors must be passed to `callback`.
      try {
        // apply row transformers. Note this is done sequentially, as one transformer's result will be passed to the next.
        for (const rowTransformer of rowTransformers) {
          finalRow = rowTransformer(queryContext, query, finalRow, datum.fields);
        }

        for (const rowTransformer of asyncRowTransformers) {
          finalRow = await rowTransformer(queryContext, query, finalRow, datum.fields);
        }
      } catch (error) {
        callback(error);

        return;
      }

      this.push({
        data: finalRow,
        fields: datum.fields,
      });

      callback();
    },
  });
};

const createExecutionRoutine = <T>(
  clientConfiguration: ClientConfiguration,
  onStream: StreamHandler<T>,
): ExecutionRoutine => {
  return async (connection, sql, values, executionContext, actualQuery, queryOptions) => {
    const signal = queryOptions?.signal;

    const queryStream = connection.stream(
      sql,
      values as unknown[],
      actualQuery.typeParsers || queryOptions
        ? { ...queryOptions, typeParsers: actualQuery.typeParsers }
        : undefined,
    );

    const transformStream = createTransformStream(
      clientConfiguration,
      executionContext,
      actualQuery,
    );

    let streamDestroyError: Error | null = null;

    const originalDestroy = transformStream.destroy.bind(transformStream);
    transformStream.destroy = function (error?: Error) {
      if (error && !streamDestroyError) {
        streamDestroyError = error;
      }

      return originalDestroy(error);
    };

    const streamErrorPromise = new Promise<void>((resolve, reject) => {
      transformStream.once("error", reject);
      transformStream.once("end", resolve);
      transformStream.once("finish", resolve);
    });

    // The driver cancels the query. The rows that it has already returned can still be waiting for the handler.
    const onAbort = () => {
      if (!transformStream.destroyed) {
        transformStream.destroy(new StatementCancelledError(signal?.reason));
      }
    };

    signal?.addEventListener("abort", onAbort);

    // The handler can be an async function (e.g. one that consumes the stream using `for await`),
    // which rejects when the stream fails. Waiting for it reports that rejection through
    // `stream()` instead of leaving it unhandled. A handler that throws synchronously is reported the same way.
    let handlerPromise: Promise<void>;

    try {
      handlerPromise = Promise.resolve(onStream(transformStream));
    } catch (error) {
      handlerPromise = Promise.reject(error);
    }

    try {
      await Promise.all([
        Promise.race([pipeline(queryStream, transformStream), streamErrorPromise]),
        handlerPromise,
      ]);
    } catch (error) {
      if (streamDestroyError) {
        queryStream.destroy();
        if (!transformStream.destroyed) {
          transformStream.destroy();
        }

        throw streamDestroyError;
      }

      queryStream.destroy();
      if (!transformStream.destroyed) {
        transformStream.destroy();
      }

      throw error;
    } finally {
      signal?.removeEventListener("abort", onAbort);
    }

    return {
      notices: [],
      type: "StreamResult",
    };
  };
};

export const stream: InternalStreamFunction = async (
  connectionLogger,
  connection,
  clientConfiguration,
  slonikSql,
  onStream,
  uid,
  queryOptions,
) => {
  try {
    const result = await executeQuery(
      connectionLogger,
      connection,
      clientConfiguration,
      slonikSql,
      uid,
      createExecutionRoutine(clientConfiguration, onStream),
      true,
      undefined,
      queryOptions,
    );

    if (result.type === "QueryResult") {
      throw new Error("Query result cannot be returned in a streaming context.");
    }

    return result;
  } catch (error) {
    if (error instanceof SlonikError) {
      connection.events.emit("error", error);
    }

    throw error;
  }
};
