export class TourApiError extends Error {
  readonly code = 'EXTERNAL_SERVICE_ERROR';

  constructor(
    readonly operation: string,
    reason: string,
    cause?: unknown,
    // 잠시 뒤에 다시 부르면 될 수 있는지. 연결 끊김, 서버 오류, 순간 호출 제한이 해당한다.
    readonly isTemporary = false,
  ) {
    super(`TourAPI ${operation} 호출에 실패했습니다: ${reason}`, { cause });
    this.name = 'TourApiError';
  }
}

// 하루 한도에 닿음. 다시 시도하지 않고 멈췄다가 다음 실행에서 이어서 한다.
export class TourApiLimitError extends TourApiError {
  constructor(
    operation: string,
    reason = '하루 호출 한도에 닿았습니다.',
    isTemporary = false,
  ) {
    super(operation, reason, undefined, isTemporary);
    this.name = 'TourApiLimitError';
  }
}
