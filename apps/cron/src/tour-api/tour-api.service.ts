import { setTimeout } from 'node:timers/promises';
import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { config } from '#config';
import { TourApiError, TourApiLimitError } from './tour-api.error.js';
import {
  attractionIntroSchema,
  bodySchema,
  commonSchema,
  CONTENT_TYPE_ID,
  englishPlaceSchema,
  festivalIntroSchema,
  festivalSchema,
  imageSchema,
  infoSchema,
  placeSchema,
} from './tour-api.schema.js';

const BASE_URL = 'https://apis.data.go.kr/B551011';
const KOREAN_SERVICE = 'KorService2';
const ENGLISH_SERVICE = 'EngService2';
const TIMEOUT_MS = 60_000;
// 순간 호출 제한에 걸리지 않게 요청 시작 사이에 두는 시간
const REQUEST_INTERVAL_MS = 300;
// 일시적인 실패는 이만큼 다시 부른다. 기다리는 시간은 점점 길어진다.
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 2_000;

const SUCCESS = '0000';
const NO_DATA = '03';
const LIMIT_EXCEEDED = '22';
const LIMIT_EXCEEDED_MESSAGE =
  'LIMITED_NUMBER_OF_SERVICE_REQUESTS_EXCEEDS_ERROR';

type Params = Record<string, string | number | undefined>;
type Page = { pageNo: number; numOfRows: number };

const headerSchema = z.object({
  resultCode: z.coerce.string(),
  resultMsg: z.string().optional(),
});
// 실패하면 response 없이 resultCode만 오기도 한다.
const envelopeSchema = z.union([
  z.object({
    response: z.object({ header: headerSchema, body: z.unknown() }),
  }),
  headerSchema.transform((header) => ({
    response: { header, body: undefined },
  })),
]);

// 날짜는 모두 한국 날짜이고 YYYY-MM-DD로 받는다.
@Injectable()
export class TourApiService {
  private readonly logger = new Logger(TourApiService.name);
  // 이번 실행에서 기능(서비스/기능 이름)마다 부른 횟수. 실패한 호출도 센다.
  private readonly calls = new Map<string, number>();
  private nextRequestAt = 0;

  // modifiedDate를 넣으면 그날 하루에 바뀐 장소만 받는다.
  // isHidden을 넣지 않으면 숨김 처리된 장소도 함께 받는다.
  async listPlaces({
    modifiedDate,
    isHidden,
    ...page
  }: Page & { modifiedDate?: string; isHidden?: boolean }) {
    const response = await this.call('areaBasedSyncList2', placeSchema, {
      ...page,
      modifiedtime: modifiedDate?.replaceAll('-', ''),
      showflag: isHidden === undefined ? undefined : isHidden ? 0 : 1,
    });
    return separateWithoutId(response);
  }

  // 영문 서비스의 장소 목록. 번호가 국문과 달라 이름과 위치로 짝을 맞춘다.
  listEnglishPlaces(page: Page) {
    return this.call(
      'areaBasedSyncList2',
      englishPlaceSchema,
      { ...page, showflag: 1 },
      ENGLISH_SERVICE,
    );
  }

  // 영문 서비스의 설명. 번호는 영문 서비스의 것을 넣는다.
  async getEnglishDescription(englishId: number): Promise<string | null> {
    const { items } = await this.call(
      'detailCommon2',
      commonSchema,
      { contentId: englishId },
      ENGLISH_SERVICE,
    );
    return items.at(0)?.description ?? null;
  }

  // startDate에 진행 중이거나 그 뒤에 시작하는 축제를 받는다.
  async listFestivals({ startDate, ...page }: Page & { startDate: string }) {
    const response = await this.call('searchFestival2', festivalSchema, {
      ...page,
      eventStartDate: startDate.replaceAll('-', ''),
    });
    return separateWithoutId(response);
  }

  async getCommon(contentId: number) {
    const { items } = await this.call('detailCommon2', commonSchema, {
      contentId,
    });
    return items.at(0) ?? null;
  }

  async getAttractionIntro(contentId: number) {
    const { items } = await this.call('detailIntro2', attractionIntroSchema, {
      contentId,
      contentTypeId: CONTENT_TYPE_ID.ATTRACTION,
    });
    return items.at(0) ?? null;
  }

  async getFestivalIntro(contentId: number) {
    const { items } = await this.call('detailIntro2', festivalIntroSchema, {
      contentId,
      contentTypeId: CONTENT_TYPE_ID.FESTIVAL,
    });
    return items.at(0) ?? null;
  }

  // 관광지의 안내 항목을 이름과 내용으로 받는다. 입장료가 여기에 들어 있다.
  async listAttractionInfo(contentId: number) {
    const { items } = await this.call('detailInfo2', infoSchema, {
      contentId,
      contentTypeId: CONTENT_TYPE_ID.ATTRACTION,
    });
    return items;
  }

  async listImages(contentId: number) {
    const { items } = await this.call('detailImage2', imageSchema, {
      contentId,
      imageYN: 'Y',
      numOfRows: 100,
    });
    return items;
  }

  private async call<T extends z.ZodType>(
    operation: string,
    itemSchema: T,
    params: Params,
    service = KOREAN_SERVICE,
  ): Promise<{ items: z.output<T>[]; totalCount: number }> {
    for (let retry = 1; ; retry += 1) {
      try {
        return await this.callOnce(operation, itemSchema, params, service);
      } catch (error) {
        if (
          !(error instanceof TourApiError) ||
          !error.isTemporary ||
          retry > MAX_RETRIES
        ) {
          throw error;
        }
        // 에러 메시지에는 주소를 넣지 않으므로 키가 남지 않는다.
        this.logger.warn(
          `${error.message} 다시 부릅니다. (${retry}/${MAX_RETRIES})`,
        );
        await this.wait(RETRY_DELAY_MS * retry);
      }
    }
  }

  private async callOnce<T extends z.ZodType>(
    operation: string,
    itemSchema: T,
    params: Params,
    service: string,
  ): Promise<{ items: z.output<T>[]; totalCount: number }> {
    const { status, text } = await this.request(service, operation, params);
    const envelope = envelopeSchema.safeParse(parseJson(text));
    const header = envelope.data?.response.header;

    if (
      header?.resultCode === LIMIT_EXCEEDED ||
      (header?.resultCode !== SUCCESS && text.includes(LIMIT_EXCEEDED_MESSAGE))
    ) {
      throw new TourApiLimitError(operation);
    }
    // 429만으로는 하루 한도인지 알 수 없다. 다시 불러도 429면 한도로 본다.
    if (status === 429) {
      throw new TourApiLimitError(
        operation,
        '호출 제한에 걸렸습니다. (HTTP 429)',
        true,
      );
    }
    if (status !== 200 || !envelope.success) {
      throw new TourApiError(
        operation,
        `HTTP ${status}`,
        undefined,
        status >= 500,
      );
    }
    if (header?.resultCode === NO_DATA) {
      return { items: [], totalCount: 0 };
    }
    if (header?.resultCode !== SUCCESS) {
      throw new TourApiError(
        operation,
        `${header?.resultCode} ${header?.resultMsg ?? ''}`.trim(),
      );
    }

    const body = bodySchema
      .extend({ items: bodySchema.shape.items.pipe(z.array(itemSchema)) })
      .safeParse(envelope.data.response.body);
    if (!body.success) {
      const [issue] = body.error.issues;
      // 본문이나 totalCount가 빠진 것은 응답이 덜 온 것일 수 있다.
      const isPartial =
        issue.path.length === 0 || issue.path[0] === 'totalCount';
      throw new TourApiError(
        operation,
        `응답 형식이 다릅니다 (${issue.path.join('.')}: ${issue.message})`,
        undefined,
        isPartial,
      );
    }
    const { items, totalCount } = body.data;
    // 마지막 페이지를 지나 요청하면 빈 목록이 맞다. 그 안쪽이 비면 덜 온 것이다.
    const skipped =
      (Number(params.pageNo ?? 1) - 1) * Number(params.numOfRows ?? 0);
    if (items.length === 0 && totalCount > skipped) {
      throw new TourApiError(
        operation,
        `totalCount가 ${totalCount}인데 목록이 비어 있습니다.`,
        undefined,
        true,
      );
    }
    return body.data;
  }

  // 테스트에서 기다리지 않게 바꿀 수 있다.
  protected async wait(ms: number) {
    await setTimeout(ms);
  }

  // 앞 요청을 시작한 때부터 정해 둔 시간이 지난 뒤에 보낸다.
  private async waitForTurn() {
    const delay = Math.max(0, this.nextRequestAt - Date.now());
    this.nextRequestAt = Date.now() + delay + REQUEST_INTERVAL_MS;
    if (delay > 0) await this.wait(delay);
  }

  private async request(service: string, operation: string, params: Params) {
    const key = config.TOUR_API_KEY;
    if (!key) {
      throw new TourApiError(operation, 'TOUR_API_KEY가 없습니다.');
    }

    const query = new URLSearchParams({
      MobileOS: 'ETC',
      MobileApp: 'Nori',
      _type: 'json',
    });
    for (const [name, value] of Object.entries(params)) {
      if (value !== undefined) query.set(name, String(value));
    }
    // 키에 %가 있으면 이미 인코딩된 값이다.
    const serviceKey = key.includes('%') ? key : encodeURIComponent(key);

    // 하루 한도는 기능마다 따로라고 보고, 다 쓰기 전에 그 기능만 멈춘다.
    const feature = `${service}/${operation}`;
    const count = this.calls.get(feature) ?? 0;
    if (count >= config.TOUR_API_CALL_LIMIT) {
      throw new TourApiLimitError(
        operation,
        `${feature}에 정해 둔 호출 수 ${config.TOUR_API_CALL_LIMIT}번을 다 썼습니다.`,
      );
    }
    this.calls.set(feature, count + 1);
    await this.waitForTurn();

    try {
      const response = await fetch(
        `${BASE_URL}/${service}/${operation}?serviceKey=${serviceKey}&${query}`,
        { signal: AbortSignal.timeout(TIMEOUT_MS) },
      );
      return { status: response.status, text: await response.text() };
    } catch (error) {
      // 주소에 키가 들어 있으므로 주소는 남기지 않는다.
      throw new TourApiError(operation, '연결하지 못했습니다.', error, true);
    }
  }
}

// 번호가 없으면 장소를 구분할 수 없으므로 이름만 따로 돌려준다.
function separateWithoutId<T extends { id: number | null; name: string }>({
  items,
  totalCount,
}: {
  items: T[];
  totalCount: number;
}) {
  return {
    items: items.filter((item): item is T & { id: number } => item.id !== null),
    namesWithoutId: items
      .filter(({ id }) => id === null)
      .map(({ name }) => name),
    totalCount,
  };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
