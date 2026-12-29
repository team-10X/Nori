import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import type { GqlContextType } from '@nestjs/graphql';
import type { Response } from 'express';
import { toApiError } from '#errors';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(err: unknown, host: ArgumentsHost) {
    // GraphQL 에러는 formatGraphQLError가 한곳에서 응답 형식으로 바꾼다.
    if (host.getType<GqlContextType>() === 'graphql') {
      throw err;
    }

    const { status, message, details } = toApiError(err);
    return host
      .switchToHttp()
      .getResponse<Response>()
      .status(status)
      .json({
        success: false,
        message,
        ...(details === undefined ? {} : { details }),
      });
  }
}
