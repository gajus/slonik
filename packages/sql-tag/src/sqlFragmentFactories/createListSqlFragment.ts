import { createSqlTokenSqlFragment } from "../factories/createSqlTokenSqlFragment.js";
import { FragmentToken } from "../tokens.js";
import type { FragmentSqlToken, ListSqlToken, PrimitiveValueExpression } from "../types.js";
import { formatSlonikPlaceholder } from "../utilities/formatSlonikPlaceholder.js";
import { isPrimitiveValueExpression } from "../utilities/isPrimitiveValueExpression.js";
import { isSqlToken } from "../utilities/isSqlToken.js";
import { createFragmentSqlFragment } from "./createFragmentSqlFragment.js";
import { InvalidInputError } from "@slonik/errors";

export const createListSqlFragment = (
  token: ListSqlToken,
  greatestParameterPosition: number,
): FragmentSqlToken => {
  const values: PrimitiveValueExpression[] = [];
  const placeholders: Array<null | PrimitiveValueExpression> = [];

  let placeholderIndex = greatestParameterPosition;

  if (token.members.length === 0) {
    throw new InvalidInputError("Value list must have at least 1 member.");
  }

  const glueHasParameters = token.glue.values.length > 0 || token.glue.sql.includes("$slonik_");

  for (const member of token.members) {
    if (glueHasParameters && placeholders.length > 0) {
      const glueFragment = createFragmentSqlFragment(token.glue, placeholderIndex);

      placeholders.push(glueFragment.sql);
      placeholderIndex += glueFragment.values.length;
      values.push(...glueFragment.values);
    }

    if (isSqlToken(member)) {
      const sqlFragment = createSqlTokenSqlFragment(member, placeholderIndex);

      placeholders.push(sqlFragment.sql);
      placeholderIndex += sqlFragment.values.length;
      values.push(...sqlFragment.values);
    } else if (isPrimitiveValueExpression(member)) {
      placeholders.push(formatSlonikPlaceholder(++placeholderIndex));

      values.push(member);
    } else {
      throw new InvalidInputError(
        "Invalid list member type. Must be a SQL token or a primitive value expression.",
      );
    }
  }

  // `values` is assembled from members that were already narrowed to SQL tokens
  // or primitive value expressions above, so it needs no further validation/copy.
  return {
    sql: glueHasParameters ? placeholders.join("") : placeholders.join(token.glue.sql),
    type: FragmentToken,
    values,
  };
};
