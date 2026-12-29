import {
  ApolloServerErrorCode,
  unwrapResolverError,
} from '@apollo/server/errors';
import type { GraphQLFormattedError } from 'graphql';
import { ERROR_CODE } from './error-code.js';
import { toApiError } from './to-api-error.js';

// 요청문 자체가 잘못되어 서버의 코드가 실행되기 전에 나는 에러
const REQUEST_ERROR_CODES: ReadonlySet<unknown> = new Set(
  Object.values(ApolloServerErrorCode).filter(
    (code) => code !== ApolloServerErrorCode.INTERNAL_SERVER_ERROR,
  ),
);

export function formatGraphQLError(
  formatted: GraphQLFormattedError,
  error: unknown,
): GraphQLFormattedError {
  const original = unwrapResolverError(error);

  if (
    original === error &&
    REQUEST_ERROR_CODES.has(formatted.extensions?.code)
  ) {
    return { ...formatted, extensions: { code: ERROR_CODE.BAD_USER_INPUT } };
  }

  const { code, message, details } = toApiError(original);
  return {
    ...formatted,
    message,
    extensions: { code, ...(details === undefined ? {} : { details }) },
  };
}
