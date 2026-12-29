import { makeDynamicHangingPromise } from 'next/dist/server/dynamic-rendering-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { checkViewer, fetchMe } from '@/features/auth/api';
import { graphqlClient } from '@/lib/graphql';

vi.mock('@/lib/graphql', () => ({ graphqlClient: { request: vi.fn() } }));
vi.mock('@/lib/viewer', () => ({
  viewerHeaders: async () => ({ cookie: 'nori_session=test' }),
}));
vi.mock('@/lib/requested-at', () => ({ requestedAt: async () => 1 }));

const request = vi.mocked(graphqlClient.request);
const log = vi.spyOn(console, 'error').mockImplementation(() => {});

beforeEach(() => vi.clearAllMocks());

describe('회원 조회', () => {
  it.each([
    ['API에 닿지 못함', new TypeError('fetch failed'), 'UNKNOWN'],
    [
      'GraphQL 오류',
      {
        response: { errors: [{ extensions: { code: 'SERVICE_UNAVAILABLE' } }] },
      },
      'SERVICE_UNAVAILABLE',
    ],
  ])('%s은 기록하고 던진다', async (_name, error, code) => {
    request.mockRejectedValueOnce(error);
    await expect(fetchMe()).rejects.toBe(error);
    expect(log).toHaveBeenCalledExactlyOnceWith(`회원 조회 실패: ${code}`);
  });

  it('조회에 실패하면 회원을 모르는 것으로 둔다', async () => {
    request.mockRejectedValueOnce(new TypeError('fetch failed'));
    await expect(checkViewer()).resolves.toBeUndefined();
  });

  // Next가 실제로 만드는 거절을 쓴다. Next를 올렸을 때 구분하지 못하게 되면 여기서 드러난다.
  it('Next가 미리 그리기를 끝내며 거절한 것은 기록하지 않고 던진다', async () => {
    const ended = makeDynamicHangingPromise(
      AbortSignal.abort(),
      '/guide',
      'fetch()',
    );
    request.mockReturnValueOnce(ended);
    await expect(fetchMe()).rejects.toMatchObject({
      digest: 'HANGING_PROMISE_REJECTION',
    });
    expect(log).not.toHaveBeenCalled();
  });
});
