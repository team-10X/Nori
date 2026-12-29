import { HttpException, HttpStatus, Logger } from '@nestjs/common';
import { ERROR_MESSAGE } from '#constants';
import { AppError } from './app-error.js';
import { ERROR_CODE, type ErrorCode, STATUS_BY_CODE } from './error-code.js';

export type ApiError = {
  status: number;
  code: ErrorCode;
  message: string;
  details?: unknown;
};

const FOREIGN_KEY_VIOLATION = '23503';
const UNIQUE_VIOLATION = '23505';

const logger = new Logger('ApiError');

function codeFromStatus(status: number): ErrorCode {
  switch (status) {
    case HttpStatus.UNAUTHORIZED:
      return ERROR_CODE.UNAUTHENTICATED;
    case HttpStatus.FORBIDDEN:
      return ERROR_CODE.FORBIDDEN;
    case HttpStatus.NOT_FOUND:
      return ERROR_CODE.NOT_FOUND;
    case HttpStatus.CONFLICT:
      return ERROR_CODE.CONFLICT;
    default:
      return status >= 400 && status < 500
        ? ERROR_CODE.BAD_USER_INPUT
        : ERROR_CODE.INTERNAL_SERVER_ERROR;
  }
}

function fromCode(code: ErrorCode): ApiError {
  return { status: STATUS_BY_CODE[code], code, message: ERROR_MESSAGE[code] };
}

function fromHttpException(err: HttpException): ApiError {
  const status = err.getStatus();
  const body = err.getResponse();
  const payload =
    typeof body === 'string'
      ? { message: body }
      : (body as { message?: string | string[]; details?: unknown });

  return {
    status,
    code: codeFromStatus(status),
    message: Array.isArray(payload.message)
      ? payload.message.join(', ')
      : (payload.message ?? err.message),
    details: payload.details,
  };
}

function hasClientErrorStatus(err: unknown): err is { status: number } {
  return (
    err instanceof Error &&
    'status' in err &&
    typeof err.status === 'number' &&
    err.status >= 400 &&
    err.status < 500
  );
}

function hasSqlState(err: unknown, sqlState: string): boolean {
  return err instanceof Error && 'sqlState' in err && err.sqlState === sqlState;
}

// 연결할 대상이 DB에 없을 때
export function isForeignKeyViolation(err: unknown): boolean {
  return hasSqlState(err, FOREIGN_KEY_VIOLATION);
}

// 모르는 에러의 내용은 서버 로그에만 남기고 응답에는 담지 않는다.
export function toApiError(err: unknown): ApiError {
  if (err instanceof AppError) {
    return {
      status: STATUS_BY_CODE[err.code],
      code: err.code,
      message: err.message,
      details: err.details,
    };
  }

  if (err instanceof HttpException && err.getStatus() < 500) {
    return fromHttpException(err);
  }

  if (hasClientErrorStatus(err)) {
    const code = codeFromStatus(err.status);
    return { status: err.status, code, message: ERROR_MESSAGE[code] };
  }

  if (isForeignKeyViolation(err)) return fromCode(ERROR_CODE.BAD_USER_INPUT);
  if (hasSqlState(err, UNIQUE_VIOLATION)) return fromCode(ERROR_CODE.CONFLICT);

  logger.error(err);
  return fromCode(ERROR_CODE.INTERNAL_SERVER_ERROR);
}
