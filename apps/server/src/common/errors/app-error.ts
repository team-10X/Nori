import { ERROR_MESSAGE } from '#constants';
import type { ErrorCode } from './error-code.js';

type AppErrorOptions = ErrorOptions & {
  message?: string;
  details?: unknown;
};

// 기능 코드에서 에러를 낼 때 쓴다. message와 details는 사용자에게 그대로 전달된다.
export class AppError extends Error {
  readonly details?: unknown;

  constructor(
    readonly code: Exclude<ErrorCode, 'INTERNAL_SERVER_ERROR'>,
    { message, details, cause }: AppErrorOptions = {},
  ) {
    super(message ?? ERROR_MESSAGE[code], { cause });
    this.name = 'AppError';
    this.details = details;
  }
}
