// API가 extensions.code로 돌려주는 값(apps/server의 error-code.ts와 같다)
const API_ERROR_CODES = [
  'BAD_USER_INPUT',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'EXTERNAL_SERVICE_ERROR',
  'SERVICE_UNAVAILABLE',
  'INTERNAL_SERVER_ERROR',
] as const;

// UNKNOWN: API에 닿지 못했거나 모르는 코드
export type ErrorCode = (typeof API_ERROR_CODES)[number] | 'UNKNOWN';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

// graphql-request가 던진 에러에서 코드를 꺼낸다.
export function toErrorCode(error: unknown): ErrorCode {
  if (!isRecord(error) || !isRecord(error.response)) return 'UNKNOWN';
  const { errors } = error.response;
  const first: unknown = Array.isArray(errors) ? errors[0] : undefined;
  if (!isRecord(first) || !isRecord(first.extensions)) return 'UNKNOWN';
  const { code } = first.extensions;
  return API_ERROR_CODES.find((known) => known === code) ?? 'UNKNOWN';
}

const MESSAGES: Record<ErrorCode, string> = {
  BAD_USER_INPUT: '입력한 내용을 다시 확인해 주세요.',
  UNAUTHENTICATED: '로그인이 필요합니다.',
  FORBIDDEN: '권한이 없습니다.',
  NOT_FOUND: '찾을 수 없습니다. 이미 사라졌을 수 있습니다.',
  CONFLICT: '이미 처리된 요청입니다.',
  EXTERNAL_SERVICE_ERROR:
    '외부 서비스에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.',
  SERVICE_UNAVAILABLE: '지금은 이용할 수 없습니다. 잠시 후 다시 시도해 주세요.',
  INTERNAL_SERVER_ERROR: '문제가 발생했습니다. 다시 시도해 주세요.',
  UNKNOWN: '문제가 발생했습니다. 다시 시도해 주세요.',
};

// 같은 코드라도 하던 일에 따라 다르게 말해야 하는 것
const MESSAGES_BY_TASK = {
  createComment: {
    UNAUTHENTICATED: '로그인이 풀렸습니다. 다시 로그인해 주세요.',
    // 그사이 장소가 숨겨졌거나 이 언어로 볼 수 없게 됐다.
    NOT_FOUND: '지금은 이곳에 댓글을 남길 수 없습니다.',
    CONFLICT:
      '이미 이곳에 댓글을 남겨서 새 댓글은 등록하지 않았습니다. 남긴 댓글을 수정해 주세요.',
  },
  // 수정과 삭제
  changeComment: {
    UNAUTHENTICATED: '로그인이 풀렸습니다. 다시 로그인해 주세요.',
    NOT_FOUND: '이미 삭제된 댓글입니다.',
  },
  // 축제와 여행지의 하트
  likeItem: {
    UNAUTHENTICATED: '로그인이 풀렸습니다. 다시 로그인해 주세요.',
    INTERNAL_SERVER_ERROR: '하트를 저장하지 못했습니다. 다시 시도해 주세요.',
    UNKNOWN: '하트를 저장하지 못했습니다. 다시 시도해 주세요.',
  },
  likeComment: {
    UNAUTHENTICATED: '로그인이 풀렸습니다. 다시 로그인해 주세요.',
    FORBIDDEN: '자신의 댓글에는 좋아요를 누를 수 없습니다.',
    NOT_FOUND: '이미 삭제된 댓글입니다.',
    INTERNAL_SERVER_ERROR: '좋아요를 저장하지 못했습니다. 다시 시도해 주세요.',
    UNKNOWN: '좋아요를 저장하지 못했습니다. 다시 시도해 주세요.',
  },
  updateName: {
    BAD_USER_INPUT: '이름은 1자부터 30자까지 쓸 수 있습니다.',
    UNAUTHENTICATED: '로그인이 풀렸습니다. 다시 로그인해 주세요.',
    INTERNAL_SERVER_ERROR: '이름을 저장하지 못했습니다. 다시 시도해 주세요.',
    UNKNOWN: '이름을 저장하지 못했습니다. 다시 시도해 주세요.',
  },
  deleteAccount: {
    // 앞의 탈퇴가 끝났는데 응답만 받지 못한 경우일 수 있다.
    UNAUTHENTICATED: '이미 로그아웃되었거나 탈퇴가 끝났을 수 있습니다.',
    INTERNAL_SERVER_ERROR: '탈퇴하지 못했습니다. 다시 시도해 주세요.',
    UNKNOWN: '탈퇴하지 못했습니다. 다시 시도해 주세요.',
  },
} satisfies Record<string, Partial<Record<ErrorCode, string>>>;

export type ErrorTask = keyof typeof MESSAGES_BY_TASK;

// 에러 코드를 화면 문구(t에 넘길 한국어)로 바꾼다. API의 message는 보여 주지 않는다.
export function errorMessage(code: ErrorCode, task?: ErrorTask): string {
  const byTask: Partial<Record<ErrorCode, string>> = task
    ? MESSAGES_BY_TASK[task]
    : {};
  return byTask[code] ?? MESSAGES[code];
}

// Server Action의 응답을 받지 못했을 때(네트워크 끊김 등)의 결과. action().catch(noResponse)
export const noResponse = () => ({ ok: false, code: 'UNKNOWN' }) as const;
