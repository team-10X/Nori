import { Logger } from '@nestjs/common';
import { config } from '#config';
import {
  TourApiError,
  TourApiLimitError,
} from '#src/tour-api/tour-api.error.js';
import { TourApiService } from '#src/tour-api/tour-api.service.js';

const KEY = 'fake+key/==';
const PAGE = { pageNo: 1, numOfRows: 10 };

const place = {
  contentid: '126508',
  contenttypeid: '12',
  title: ' 경복궁 ',
  addr1: '서울특별시 종로구 사직로 161',
  addr2: '(세종로)',
  mapx: '126.9769930325',
  mapy: '37.5788222356',
  lDongRegnCd: '11',
  lDongSignguCd: '110',
  lclsSystm1: 'HS',
  lclsSystm2: 'HS01',
  lclsSystm3: 'HS010100',
  firstimage: 'http://tong.visitkorea.or.kr/1.jpg',
  cpyrhtDivCd: 'Type3',
  modifiedtime: '20261224093000',
  showflag: '1',
};

const fetchMock = vi.fn<(url: string) => Promise<Response>>();
// 실제로 기다리지 않고, 기다리려던 시간만 적어 둔다.
const waits: number[] = [];
class TestTourApiService extends TourApiService {
  protected override wait(ms: number) {
    waits.push(ms);
    return Promise.resolve();
  }
}
const service = new TestTourApiService();

function reply(body: unknown, status = 200) {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  fetchMock.mockResolvedValueOnce(new Response(text, { status }));
}

function success(items: unknown[], totalCount = items.length) {
  return {
    response: {
      header: { resultCode: '0000', resultMsg: 'OK' },
      body: { items: items.length ? { item: items } : '', totalCount },
    },
  };
}

function requestedUrl() {
  return new URL(fetchMock.mock.calls[0][0]);
}

describe('TourAPI', () => {
  beforeEach(() => {
    config.TOUR_API_KEY = KEY;
    fetchMock.mockReset();
    waits.length = 0;
    vi.stubGlobal('fetch', fetchMock);
  });
  afterAll(() => {
    vi.unstubAllGlobals();
  });

  describe('정상 응답', () => {
    test('영문 서비스의 장소 목록을 받는다', async () => {
      const title = 'Gyeongbokgung Palace (경복궁)';
      reply(
        success([
          { ...place, contenttypeid: '76', title, addr1: '161 Sajik-ro' },
          { ...place, contenttypeid: '77', title: 'Terminal', addr1: '' },
        ]),
      );
      const { items } = await service.listEnglishPlaces(PAGE);
      expect(requestedUrl().pathname).toBe(
        '/B551011/EngService2/areaBasedSyncList2',
      );
      expect(items).toMatchObject([
        {
          id: 126508,
          type: 'ATTRACTION',
          title,
          address: '161 Sajik-ro',
          regionCode: '11',
        },
        { type: null, address: null },
      ]);
    });

    test('영문 서비스의 설명을 받고, 비어 있으면 null이다', async () => {
      reply(success([{ overview: 'A palace.<br />It is big.' }]));
      expect(await service.getEnglishDescription(264337)).toBe(
        'A palace.\nIt is big.',
      );
      expect(requestedUrl().pathname).toBe(
        '/B551011/EngService2/detailCommon2',
      );
      expect(requestedUrl().searchParams.get('contentId')).toBe('264337');

      reply(success([{ overview: '' }]));
      expect(await service.getEnglishDescription(1)).toBeNull();
      reply(success([]));
      expect(await service.getEnglishDescription(1)).toBeNull();
    });

    test('장소 목록을 서비스에서 쓰는 모양으로 바꾼다', async () => {
      reply(success([place], 52145));

      expect(await service.listPlaces(PAGE)).toEqual({
        totalCount: 52145,
        namesWithoutId: [],
        items: [
          {
            id: 126508,
            type: 'ATTRACTION',
            name: '경복궁',
            address: '서울특별시 종로구 사직로 161 (세종로)',
            latitude: 37.5788222356,
            longitude: 126.9769930325,
            regionCode: '11',
            sigunguCode: '110',
            category1: 'HS',
            category2: 'HS01',
            category3: 'HS010100',
            imageUrl: 'http://tong.visitkorea.or.kr/1.jpg',
            imageCopyright: 'Type3',
            modifiedAt: new Date('2026-12-24T00:30:00Z'),
            isHidden: false,
          },
        ],
      });
    });

    test('비어 있는 항목은 null로, 숨김 처리는 참으로 바꾼다', async () => {
      reply(
        success([
          {
            ...place,
            addr1: '',
            addr2: '',
            mapx: '0',
            mapy: '',
            firstimage: '',
            showflag: '0',
          },
        ]),
      );

      const { items } = await service.listPlaces(PAGE);
      expect(items[0]).toMatchObject({
        address: null,
        latitude: null,
        longitude: null,
        imageUrl: null,
        isHidden: true,
      });
    });

    test('번호가 비어 있는 장소는 이름만 따로 돌려준다', async () => {
      reply(success([{ ...place, contentid: '', title: '번호 없음' }, place]));
      const { items, namesWithoutId } = await service.listPlaces(PAGE);
      expect(items.map(({ id }) => id)).toEqual([126508]);
      expect(namesWithoutId).toEqual(['번호 없음']);
    });

    test('축제의 장소 정보와 기간을 함께 받는다', async () => {
      reply(
        success([
          {
            ...place,
            contenttypeid: '15',
            showflag: undefined,
            eventstartdate: '20261224',
            eventenddate: '20270103',
          },
        ]),
      );

      const { items } = await service.listFestivals({
        ...PAGE,
        startDate: '2026-12-24',
      });
      expect(items).toMatchObject([
        {
          id: 126508,
          type: 'FESTIVAL',
          name: '경복궁',
          isHidden: false,
          startDate: '2026-12-24',
          endDate: '2027-01-03',
        },
      ]);
      expect(requestedUrl().searchParams.get('eventStartDate')).toBe(
        '20261224',
      );
    });

    test('상세 정보를 기능마다 받는다', async () => {
      reply(success([{ overview: '설명', homepage: '', tel: '02-1' }]));
      expect(await service.getCommon(1)).toEqual({
        description: '설명',
        homepageUrl: null,
        contact: '02-1',
      });

      reply(success([{ usetime: '09:00', restdate: '화', parking: '가능' }]));
      expect(await service.getAttractionIntro(1)).toEqual({
        hours: '09:00',
        closedDays: '화',
        parking: '가능',
        contact: null,
      });

      reply(success([{ eventplace: '광장', usetimefestival: '무료' }]));
      expect(await service.getFestivalIntro(1)).toEqual({
        venue: '광장',
        hours: null,
        fee: '무료',
      });

      reply(success([{ infoname: '입장료', infotext: '3,000원' }]));
      expect(await service.listAttractionInfo(1)).toEqual([
        { name: '입장료', text: '3,000원' },
      ]);

      reply(success([{ originimgurl: 'http://a/1.jpg', cpyrhtDivCd: '' }]));
      expect(await service.listImages(1)).toEqual([
        { url: 'http://a/1.jpg', copyright: null },
      ]);
    });
  });

  describe('요청 주소', () => {
    test('날짜와 숨김 여부를 TourAPI의 형식으로 보낸다', async () => {
      reply(success([]));
      await service.listPlaces({
        ...PAGE,
        modifiedDate: '2026-12-24',
        isHidden: false,
      });

      const { searchParams } = requestedUrl();
      expect(searchParams.get('modifiedtime')).toBe('20261224');
      expect(searchParams.get('showflag')).toBe('1');
      expect(searchParams.get('MobileApp')).toBe('Nori');
    });

    test('조건을 넣지 않으면 보내지 않는다', async () => {
      reply(success([]));
      await service.listPlaces(PAGE);
      expect(requestedUrl().searchParams.has('modifiedtime')).toBe(false);
      expect(requestedUrl().searchParams.has('showflag')).toBe(false);
    });

    test('키는 한 번만 인코딩한다', async () => {
      reply(success([]));
      await service.listPlaces(PAGE);
      config.TOUR_API_KEY = encodeURIComponent(KEY);
      reply(success([]));
      await service.listPlaces(PAGE);

      for (const [url] of fetchMock.mock.calls) {
        expect(new URL(url).searchParams.get('serviceKey')).toBe(KEY);
      }
    });
  });

  describe('빈 목록', () => {
    test('결과가 없으면 빈 목록이다', async () => {
      reply(success([]));
      expect(await service.listPlaces(PAGE)).toEqual({
        items: [],
        namesWithoutId: [],
        totalCount: 0,
      });
    });

    test('자료 없음 코드(03)도 빈 목록이다', async () => {
      reply({ response: { header: { resultCode: '03' }, body: '' } });
      expect(await service.listImages(1)).toEqual([]);
    });

    test('상세 정보가 없으면 null이다', async () => {
      reply(success([]));
      expect(await service.getCommon(1)).toBeNull();
    });
  });

  describe('덜 온 응답', () => {
    const response = (body: unknown) => ({
      response: { header: { resultCode: '0000' }, body },
    });
    beforeEach(() => {
      vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    });
    afterEach(() => {
      vi.restoreAllMocks();
    });

    test.each<[string, unknown]>([
      ['본문이 null', null],
      ['totalCount가 없음', { items: '' }],
      ['totalCount가 null', { items: '', totalCount: null }],
      ['totalCount가 빈 글자', { items: '', totalCount: '' }],
      ['전체가 있는데 items가 빈 글자', { items: '', totalCount: 5 }],
      [
        '전체가 있는데 목록이 비어 있음',
        { items: { item: [] }, totalCount: 5 },
      ],
    ])('%s: 다시 불러도 같으면 에러다', async (_name, body) => {
      for (let count = 0; count < 3; count += 1) reply(response(body));

      const error = await service.listPlaces(PAGE).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(TourApiError);
      expect(error).not.toBeInstanceOf(TourApiLimitError);
      expect(fetchMock).toHaveBeenCalledTimes(3);
    });

    test('다시 불러 온전히 받으면 쓴다', async () => {
      reply(response({ items: '', totalCount: 1 }));
      reply(success([place]));

      expect((await service.listPlaces(PAGE)).items).toHaveLength(1);
    });

    test('마지막 페이지를 지난 요청의 빈 목록은 정상이다', async () => {
      reply(response({ items: '', totalCount: 10 }));

      expect(await service.listPlaces({ pageNo: 2, numOfRows: 10 })).toEqual({
        items: [],
        namesWithoutId: [],
        totalCount: 10,
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('한도 초과', () => {
    test.each<[string, unknown, number]>([
      ['HTTP 429', 'API rate limit exceeded', 429],
      ['결과 코드 22', { resultCode: '22', resultMsg: 'LIMIT' }, 200],
      [
        'XML 응답',
        '<OpenAPI_ServiceResponse><cmmMsgHeader><returnAuthMsg>LIMITED_NUMBER_OF_SERVICE_REQUESTS_EXCEEDS_ERROR</returnAuthMsg></cmmMsgHeader></OpenAPI_ServiceResponse>',
        200,
      ],
    ])('%s', async (_name, body, status) => {
      // 429는 다시 부르므로 부를 때마다 같은 응답을 준다.
      reply(body, status);
      reply(body, status);
      reply(body, status);
      await expect(service.listPlaces(PAGE)).rejects.toBeInstanceOf(
        TourApiLimitError,
      );
    });
  });

  describe('다시 부르기', () => {
    const logs: string[] = [];
    beforeEach(() => {
      logs.length = 0;
      vi.spyOn(Logger.prototype, 'warn').mockImplementation((message) => {
        logs.push(String(message));
      });
    });
    afterEach(() => {
      vi.restoreAllMocks();
    });

    test.each<[string, () => void]>([
      ['HTTP 500', () => reply('Unexpected errors', 500)],
      ['HTTP 503', () => reply('Unavailable', 503)],
      ['HTTP 429', () => reply('API rate limit exceeded', 429)],
      [
        '연결 오류',
        () => fetchMock.mockRejectedValueOnce(new TypeError('fetch failed')),
      ],
    ])('%s 뒤에 성공한다', async (_name, fail) => {
      fail();
      reply(success([place]));

      const { items } = await service.listPlaces(PAGE);

      expect(items).toHaveLength(1);
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(waits).toContain(2_000);
    });

    test('두 번까지 점점 길게 기다리고, 그래도 안 되면 에러다', async () => {
      // 간격 때문에 기다리는 시간(300ms 단위)과 섞이지 않게 새로 만든다.
      const fresh = new TestTourApiService();
      reply('Unexpected errors', 500);
      reply('Unexpected errors', 500);
      reply('Unexpected errors', 500);

      await expect(fresh.listPlaces(PAGE)).rejects.toThrow('HTTP 500');
      expect(fetchMock).toHaveBeenCalledTimes(3);
      expect(waits.filter((ms) => ms >= 2_000)).toEqual([2_000, 4_000]);
    });

    test.each<[string, unknown, number]>([
      ['결과 코드 22', { resultCode: '22' }, 200],
      ['429와 함께 온 결과 코드 22', { resultCode: '22' }, 429],
      ['다른 결과 코드', { resultCode: '10' }, 200],
      ['HTTP 401', 'Unauthorized', 401],
    ])('%s는 다시 부르지 않는다', async (_name, body, status) => {
      reply(body, status);

      await expect(service.listPlaces(PAGE)).rejects.toThrow(TourApiError);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(logs).toEqual([]);
    });

    test('다시 부른 것도 호출 수에 넣는다', async () => {
      config.TOUR_API_CALL_LIMIT = 2;
      const limited = new TestTourApiService();
      reply('Unexpected errors', 500);
      reply('Unexpected errors', 500);

      await expect(limited.listPlaces(PAGE)).rejects.toThrow(TourApiLimitError);
      expect(fetchMock).toHaveBeenCalledTimes(2);

      // 다시 부른 횟수는 그 기능에만 센다.
      reply(success([]));
      expect(await limited.getCommon(1)).toBeNull();
      config.TOUR_API_CALL_LIMIT = 950;
    });

    test('로그와 에러에 키가 든 주소를 남기지 않는다', async () => {
      fetchMock.mockImplementation((url) =>
        Promise.reject(new TypeError(`fetch failed: ${url}`)),
      );

      const error = await service.listPlaces(PAGE).catch((e: unknown) => e);

      const written = [...logs, (error as TourApiError).message].join('\n');
      expect(logs).toHaveLength(2);
      for (const secret of [KEY, encodeURIComponent(KEY), 'serviceKey']) {
        expect(written).not.toContain(secret);
      }
    });
  });

  describe('요청 간격', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] });
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    test('앞 요청과 300ms 이상 떨어뜨려 보낸다', async () => {
      const spaced = new TestTourApiService();
      for (let count = 0; count < 3; count += 1) reply(success([]));

      await spaced.listPlaces(PAGE);
      expect(waits).toEqual([]);
      vi.advanceTimersByTime(100);
      await spaced.listPlaces(PAGE);
      expect(waits).toEqual([200]);
      vi.advanceTimersByTime(1_000);
      await spaced.listPlaces(PAGE);
      expect(waits).toEqual([200]);
    });
  });

  describe('실행당 호출 수 상한', () => {
    afterEach(() => {
      config.TOUR_API_CALL_LIMIT = 950;
      vi.unstubAllEnvs();
      vi.resetModules();
    });

    test('상한에 닿으면 부르지 않고 한도 에러를 낸다', async () => {
      config.TOUR_API_CALL_LIMIT = 2;
      const limited = new TestTourApiService();
      reply(success([]));
      reply(success([]));
      await limited.listPlaces(PAGE);
      await limited.listPlaces(PAGE);

      await expect(limited.listPlaces(PAGE)).rejects.toThrow(TourApiLimitError);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    test('한 기능이 상한에 닿아도 다른 기능은 부른다', async () => {
      config.TOUR_API_CALL_LIMIT = 1;
      const limited = new TestTourApiService();
      reply(success([]));
      reply(success([]));
      await limited.listPlaces(PAGE);
      await expect(limited.listPlaces(PAGE)).rejects.toThrow(
        'KorService2/areaBasedSyncList2',
      );

      expect(await limited.getCommon(1)).toBeNull();
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    test('기능 이름이 같아도 국문과 영문은 따로 센다', async () => {
      config.TOUR_API_CALL_LIMIT = 1;
      const limited = new TestTourApiService();
      reply(success([]));
      reply(success([]));
      await limited.getCommon(1);

      expect(await limited.getEnglishDescription(1)).toBeNull();
      await expect(limited.getCommon(1)).rejects.toThrow(TourApiLimitError);
      await expect(limited.getEnglishDescription(1)).rejects.toThrow(
        TourApiLimitError,
      );
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    test.each<[string, number]>([
      ['', 950],
      ['10', 10],
    ])('TOUR_API_CALL_LIMIT="%s"이면 %i번이다', async (value, limit) => {
      vi.stubEnv('TOUR_API_CALL_LIMIT', value);
      vi.resetModules();
      const loaded = await import('#config');
      expect(loaded.config.TOUR_API_CALL_LIMIT).toBe(limit);
    });

    test.each(['0', '-1', '1.5', 'many'])(
      'TOUR_API_CALL_LIMIT="%s"이면 실행하지 않는다',
      async (value) => {
        const exit = vi
          .spyOn(process, 'exit')
          .mockImplementation(() => undefined as never);
        const log = vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.stubEnv('TOUR_API_CALL_LIMIT', value);
        vi.resetModules();
        await import('#config');

        expect(exit).toHaveBeenCalledWith(1);
        exit.mockRestore();
        log.mockRestore();
      },
    );
  });

  describe('에러', () => {
    async function failure() {
      const error = await service.listPlaces(PAGE).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(TourApiError);
      expect(error).not.toBeInstanceOf(TourApiLimitError);
      expect(error).toMatchObject({ code: 'EXTERNAL_SERVICE_ERROR' });
      const { message } = error as TourApiError;
      expect(message).not.toContain(KEY);
      expect(message).not.toContain(encodeURIComponent(KEY));
      return message;
    }

    test('TourAPI가 알려 준 실패 이유를 남긴다', async () => {
      reply({ resultCode: '10', resultMsg: 'INVALID_REQUEST_PARAMETER' });
      expect(await failure()).toContain('10 INVALID_REQUEST_PARAMETER');
    });

    test('서버 오류', async () => {
      reply('Unexpected errors', 500);
      reply('Unexpected errors', 500);
      reply('Unexpected errors', 500);
      expect(await failure()).toContain('HTTP 500');
    });

    test('JSON이 아닌 응답', async () => {
      reply('<html></html>');
      await failure();
    });

    test('꼭 있어야 하는 항목이 빠지면 어느 항목인지 남긴다', async () => {
      reply(success([place, { ...place, title: '' }]));
      expect(await failure()).toContain('items.1.title');
    });

    test('연결하지 못함', async () => {
      fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));
      expect(await failure()).toContain('연결하지 못했습니다');
    });

    test('키가 없으면 부르지 않는다', async () => {
      config.TOUR_API_KEY = '';
      const error = await service.listPlaces(PAGE).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(TourApiError);
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });
});
