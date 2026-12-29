import { inspect } from 'node:util';
import { Logger } from '@nestjs/common';
import { config } from '#config';
import { Glossary } from '#src/translation/glossary.js';
import {
  TranslationError,
  TranslationLimitError,
} from '#src/translation/translation.error.js';
import {
  type ItemSource,
  TranslationService,
} from '#src/translation/translation.service.js';

const KEY = 'fake-gemini-key';
const fetchMock =
  vi.fn<
    (input: Request | string | URL, init?: RequestInit) => Promise<Response>
  >();
const service = new TranslationService();

const palace = {
  id: 126508,
  nameKo: '경복궁',
  addressKo: '서울특별시 종로구 사직로 161 (세종로)',
};
const cafe = { id: 2, nameKo: '카페', addressKo: null };
const palaceAnswer = {
  id: 126508,
  name: 'Gyeongbokgung Palace',
  address: '161 Sajik-ro (Sejongno), Jongno-gu, Seoul',
};
const cafeAnswer = { id: 2, name: 'Cafe', address: null };

const item: ItemSource = {
  ...palace,
  descriptionKo: '조선의 궁궐이다.',
  visitInfoKo: { hours: '09:00~18:00', fee: '3,000원' },
};
const itemAnswer = {
  ...palaceAnswer,
  description: 'It is a palace of Joseon (조선).',
  visitInfo: {
    venue: null,
    hours: '09:00-18:00',
    closedDays: null,
    fee: '3,000 won',
    parking: null,
    contact: null,
  },
};

function json(body: unknown, status = 200) {
  fetchMock.mockResolvedValueOnce(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    }),
  );
}

function reply(answer: unknown, status = 'completed') {
  const text = typeof answer === 'string' ? answer : JSON.stringify(answer);
  json({
    id: 'interaction-1',
    status,
    steps: [{ type: 'model_output', content: [{ type: 'text', text }] }],
  });
}

const fail = (status: number, code: string) =>
  json({ error: { code, message: code } }, status);

async function sentBody() {
  const [input, init] = fetchMock.mock.calls[0];
  const text =
    input instanceof Request ? await input.clone().text() : String(init?.body);
  return JSON.parse(text) as Record<string, unknown>;
}

describe('번역', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    config.GEMINI_API_KEY = KEY;
  });
  afterEach(() => vi.unstubAllGlobals());

  test('이름과 주소를 번역해 번호로 짝을 맞춘다', async () => {
    // 순서가 바뀌어 와도 번호로 찾는다.
    reply([cafeAnswer, palaceAnswer]);
    const result = await service.translatePlaces([palace, cafe]);
    expect(result.get(126508)).toEqual({
      name: 'Gyeongbokgung Palace',
      address: '161 Sajik-ro (Sejongno), Jongno-gu, Seoul',
      description: null,
      visitInfo: null,
    });
    expect(result.get(2)).toMatchObject({ name: 'Cafe', address: null });
  });

  test('설정한 모델에 원문만 보내고, 서버에 저장하지 않게 한다', async () => {
    reply([palaceAnswer]);
    await service.translatePlaces([palace]);
    const body = await sentBody();
    expect(body).toMatchObject({ model: config.GEMINI_MODEL, store: false });
    expect(JSON.stringify(body.input)).toContain('경복궁');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test('아이템은 설명과 방문 정보도 번역하고, 원문에 있는 항목만 남긴다', async () => {
    reply([
      {
        ...itemAnswer,
        visitInfo: { ...itemAnswer.visitInfo, parking: 'Available' },
      },
    ]);
    const result = await service.translateItems([item]);
    expect(result.get(item.id)).toEqual({
      name: 'Gyeongbokgung Palace',
      address: '161 Sajik-ro (Sejongno), Jongno-gu, Seoul',
      description: 'It is a palace of Joseon (조선).',
      visitInfo: { hours: '09:00-18:00', fee: '3,000 won' },
    });
  });

  test('원문이 비어 있으면 AI가 만들어 낸 내용을 버린다', async () => {
    reply([
      { ...itemAnswer, id: 2, name: 'Cafe', address: 'Seoul', visitInfo: null },
    ]);
    const result = await service.translateItems([
      { ...cafe, descriptionKo: null, visitInfoKo: null },
    ]);
    expect(result.get(2)).toEqual({
      name: 'Cafe',
      address: null,
      description: null,
      visitInfo: null,
    });
  });

  test.each([
    ['빠짐', []],
    ['이름이 빔', [{ ...palaceAnswer, name: ' ' }]],
    ['이름에 한글이 남음', [{ ...palaceAnswer, name: '경복궁 Palace' }]],
    ['주소가 빔', [{ ...palaceAnswer, address: null }]],
    ['주소에 한글이 남음', [{ ...palaceAnswer, address: '종로구, Seoul' }]],
    ['자료형이 다름', [{ ...palaceAnswer, name: 1 }]],
    ['같은 번호가 두 번 옴', [palaceAnswer, palaceAnswer]],
  ])('한 곳이 틀리면 그곳만 뺀다: %s', async (_name, wrong) => {
    reply([...wrong, cafeAnswer, { ...cafeAnswer, id: 999 }]);
    const result = await service.translatePlaces([palace, cafe]);
    expect([...result.keys()]).toEqual([2]);
  });

  test.each([
    ['설명', { ...itemAnswer, description: null }],
    [
      '방문 정보',
      { ...itemAnswer, visitInfo: { ...itemAnswer.visitInfo, fee: null } },
    ],
  ])('아이템의 %s이(가) 번역되지 않았으면 뺀다', async (_name, answer) => {
    reply([answer]);
    expect((await service.translateItems([item])).size).toBe(0);
  });

  test.each([
    ['주소', { ...itemAnswer, address: '116 Sajik-ro, Jongno-gu, Seoul' }],
    [
      '시간',
      {
        ...itemAnswer,
        visitInfo: { ...itemAnswer.visitInfo, hours: '09:00-19:00' },
      },
    ],
    [
      '요금',
      {
        ...itemAnswer,
        visitInfo: { ...itemAnswer.visitInfo, fee: '30,000 won' },
      },
    ],
    ['시·도 이름', { ...itemAnswer, address: '161 Sajik-ro, Jongno-gu' }],
    ['섞인 한글', { ...itemAnswer, description: 'A palace of Jo선.' }],
  ])('%s이(가) 틀리면 그곳만 뺀다', async (_name, answer) => {
    reply([answer, { ...cafeAnswer, description: null, visitInfo: null }]);
    const result = await service.translateItems([
      item,
      { ...cafe, descriptionKo: null, visitInfoKo: null },
    ]);
    expect([...result.keys()]).toEqual([2]);
  });

  test('공식 영어 설명이 있으면 한글 설명을 보내지 않고 그대로 쓴다', async () => {
    reply([{ ...itemAnswer, description: null }]);
    const officialDescription = 'The main palace of Joseon, built in 1395.';
    const result = await service.translateItems([
      { ...item, officialDescription },
    ]);
    const [sent] = JSON.parse((await sentBody()).input as string);
    expect(sent.description).toBeNull();
    expect(sent.visitInfo).toEqual(item.visitInfoKo);
    expect(result.get(126508)).toMatchObject({
      description: officialDescription,
      visitInfo: { hours: '09:00-18:00', fee: '3,000 won' },
    });
  });

  test('공식 설명이 있어도 방문 정보가 틀리면 뺀다', async () => {
    reply([
      { ...itemAnswer, visitInfo: { ...itemAnswer.visitInfo, fee: '9' } },
    ]);
    const result = await service.translateItems([
      { ...item, officialDescription: 'A palace.' },
    ]);
    expect(result.size).toBe(0);
  });

  describe('번역 사전', () => {
    const glossary = new Glossary(
      [
        {
          ...palace,
          type: 'ATTRACTION',
          latitude: 37.5,
          longitude: 127,
          regionCode: '11',
        },
      ],
      [
        {
          id: 264337,
          type: 'ATTRACTION',
          title: 'Official Palace (경복궁)',
          address: '161 Sajig-ro, Jongno-gu, Seoul',
          latitude: 37.5,
          longitude: 127,
          regionCode: '11',
          modifiedAt: new Date('2026-01-01'),
        },
      ],
    );
    const address = '161 Sajig-ro (Sejongno), Jongno-gu, Seoul';

    test('장소에 나오는 공식 철자를 함께 보내고, 공식 이름을 그대로 쓴다', async () => {
      reply([{ ...palaceAnswer, address }, cafeAnswer]);
      const result = await service.translatePlaces([palace, cafe], glossary);
      const [sentPalace, sentCafe] = JSON.parse(
        (await sentBody()).input as string,
      );
      expect(sentPalace.glossary).toEqual({
        경복궁: 'Official Palace',
        사직로: 'Sajig-ro',
        종로구: 'Jongno-gu',
      });
      expect(sentCafe).not.toHaveProperty('glossary');
      expect(result.get(126508)).toMatchObject({
        name: 'Official Palace',
        address,
      });
    });

    test('주소에 공식 철자를 쓰지 않으면 그곳만 뺀다', async () => {
      reply([palaceAnswer, cafeAnswer]);
      const result = await service.translatePlaces([palace, cafe], glossary);
      expect([...result.keys()]).toEqual([2]);
    });
  });

  test.each([
    ['JSON이 아님', () => reply('[{"id": 1')],
    ['목록이 아님', () => reply({ id: 1 })],
    ['답이 중간에 끊김', () => reply([palaceAnswer], 'incomplete')],
    ['답을 거절함', () => fail(400, 'prohibited_content')],
  ])('답을 읽을 수 없으면 모두 실패로 본다: %s', async (_name, prepare) => {
    prepare();
    expect((await service.translatePlaces([palace])).size).toBe(0);
  });

  test('하루 한도에 닿으면 다시 시도하지 않고 구분되는 에러를 낸다', async () => {
    fail(429, 'quota_exceeded');
    await expect(service.translatePlaces([palace])).rejects.toBeInstanceOf(
      TranslationLimitError,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['분당 한도', 429, 'rate_limit_exceeded', true],
    ['서버 오류', 503, 'service_unavailable', true],
    ['틀린 키', 401, 'authentication', false],
    ['충전 금액 없음', 402, 'payment_required', false],
  ])(
    '그 밖의 호출 실패는 하루 한도와 구분한다: %s',
    async (_name, status, code, isTemporary) => {
      fail(status, code);
      const error = await service.translatePlaces([palace]).catch((e) => e);
      expect(error).toBeInstanceOf(TranslationError);
      expect(error).not.toBeInstanceOf(TranslationLimitError);
      expect(error.message).toContain(`HTTP ${status} ${code}`);
      expect(error.isTemporary).toBe(isTemporary);
      expect(inspect(error, { depth: 10 })).not.toContain(KEY);
    },
  );

  test('연결하지 못하면 에러를 내고 키를 남기지 않는다', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));
    const error = await service.translatePlaces([palace]).catch((e) => e);
    expect(error).toBeInstanceOf(TranslationError);
    expect(error.message).toContain('연결하지 못했습니다');
    expect(inspect(error, { depth: 10 })).not.toContain(KEY);
  });

  test('키가 없거나 보낼 장소가 없으면 호출하지 않는다', async () => {
    expect((await service.translatePlaces([])).size).toBe(0);
    config.GEMINI_API_KEY = '';
    await expect(service.translatePlaces([palace])).rejects.toThrow(
      'GEMINI_API_KEY',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
