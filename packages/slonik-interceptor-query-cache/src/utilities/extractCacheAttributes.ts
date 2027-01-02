import { xxh64 } from "@node-rs/xxhash";
import type { PrimitiveValueExpression } from "slonik";
import { lru } from "tiny-lru";

/**
 * LRU cache for body hashes.
 * Avoids recomputing the same body hash for repeated queries.
 */
const bodyHashCache = lru<string>(1_000);

const hash = (subject: string): string => {
  return xxh64(subject).toString(16).padStart(16, "0");
};

/**
 * Get or compute body hash with LRU caching.
 * The cache key is the raw SQL (before comment stripping).
 */
const getBodyHash = (sql: string, strippedSql: string): string => {
  const cached = bodyHashCache.get(sql);

  if (cached !== undefined) {
    return cached;
  }

  const computed = hash(strippedSql);

  bodyHashCache.set(sql, computed);

  return computed;
};

/**
 * JSON cannot represent a bigint. The object keeps the hash of `1n` different from the hashes of
 * `1` and `"1"`; plain objects cannot be bound as values.
 */
const stringifyValues = (values: readonly PrimitiveValueExpression[]): string => {
  return JSON.stringify(values, (key, value: unknown) => {
    return typeof value === "bigint" ? { bigint: value.toString() } : value;
  });
};

/**
 * Fast serialization for primitive values.
 * For small arrays, avoids JSON.stringify overhead.
 */
const serializeValues = (values: readonly PrimitiveValueExpression[]): string => {
  if (values.length === 0) {
    return "[]";
  }

  // For small arrays, direct join is faster
  if (values.length <= 16) {
    let result = "";

    for (const value of values) {
      if (result) {
        result += "\u0000";
      }

      if (value === null) {
        // null marker
        result += "\u0001";
      } else if (typeof value === "string") {
        result += "s" + value;
      } else if (typeof value === "number") {
        result += "n" + value;
      } else if (typeof value === "boolean") {
        result += value ? "T" : "F";
      } else if (typeof value === "bigint") {
        result += "b" + value;
      } else {
        // Fallback for Buffer or other types
        return stringifyValues(values);
      }
    }

    return result;
  }

  return stringifyValues(values);
};

export type ExtractedCacheAttributes = {
  bodyHash: string;
  discardEmpty: boolean;
  key: string;
  ttl: number;
  valueHash: string;
};

const TtlRegex = /-- @cache-ttl (\d+)/u;
const DiscardEmptyRegex = /-- @cache-discard-empty (true|false)/u;
const KeyRegex = /-- @cache-key ([$\w\-:/]+)/iu;
const CommentRegex = /^\s*--.*$/gmu;

// TODO throw an error if an unknown attribute is used
export const extractCacheAttributes = (
  subject: string,
  values: readonly PrimitiveValueExpression[],
): ExtractedCacheAttributes | null => {
  // Fast early bail-out: skip all work for non-cached queries
  if (!subject.includes("@cache-ttl")) {
    return null;
  }

  const ttl = subject.match(TtlRegex)?.[1];

  if (!ttl) {
    return null;
  }

  // Extract key template first to determine which hashes we need
  const key = subject.match(KeyRegex)?.[1] ?? "query:$bodyHash:$valueHash";
  const discardEmpty = subject.match(DiscardEmptyRegex)?.[1] === "true";

  const needsBodyHash = key.includes("$bodyHash");
  const needsValueHash = key.includes("$valueHash");

  // Lazy computation: only compute hashes if they're used in the key
  let bodyHash = "";
  let valueHash = "";

  if (needsBodyHash) {
    // Strip comments and compute hash (with memoization)
    const strippedSql = subject.replaceAll(CommentRegex, "");
    bodyHash = getBodyHash(subject, strippedSql);
  }

  if (needsValueHash) {
    valueHash = hash(serializeValues(values));
  }

  return {
    bodyHash,
    discardEmpty,
    key,
    ttl: Number(ttl),
    valueHash,
  };
};
