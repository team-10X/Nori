import { GoogleGenAI } from '@google/genai';
import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { config } from '#config';
import { EMPTY_GLOSSARY, type Glossary } from './glossary.js';
import { findMixedWords } from './mixed-word-check.js';
import { findMissingNumbers } from './number-check.js';
import { hasRegionName, hasSpelling } from './region-name.js';
import { findWrongRoadNumbers } from './road-number-check.js';
import {
  TranslationError,
  TranslationLimitError,
} from './translation.error.js';
import { ITEM_PROMPT, PLACE_PROMPT } from './translation.prompt.js';
import {
  answerSchema,
  ITEM_FORMAT,
  PLACE_FORMAT,
  VISIT_INFO_KEYS,
} from './translation.schema.js';

// 한 번에 보내는 수. 설명은 길어서 많이 보내면 숫자가 틀리기 쉽다.
export const ITEM_BATCH_SIZE = 5;
export const PLACE_BATCH_SIZE = 50;

const TIMEOUT_MS = 180_000;
const HANGUL = /[ㄱ-ㅎㅏ-ㅣ가-힣]/;

// 하루 한도. 분당 한도는 rate_limit_exceeded로 온다.
const DAILY_LIMIT_CODE = 'quota_exceeded';
// 보낸 글 때문에 답을 만들지 않았을 때의 코드
const BLOCKED_CODES: ReadonlySet<string | undefined> = new Set([
  'safety',
  'recitation',
  'language',
  'prohibited_content',
  'spii',
  'blocklist',
  'content_blocked',
]);

export type PlaceSource = {
  id: number;
  nameKo: string;
  addressKo: string | null;
};
export type ItemSource = PlaceSource & {
  descriptionKo: string | null;
  visitInfoKo: Record<string, string> | null;
  // 영문 서비스의 설명. 있으면 한글 설명을 번역하지 않고 그대로 쓴다.
  officialDescription?: string | null;
};
export type Translation = {
  name: string;
  address: string | null;
  description: string | null;
  visitInfo: Record<string, string> | null;
};

// 번역한 장소만 돌려준다. 결과에 없는 장소는 번역에 실패한 것이다.
export type Translations = Map<number, Translation>;

@Injectable()
export class TranslationService {
  private readonly logger = new Logger(TranslationService.name);

  // 이름과 주소를 번역한다.
  translatePlaces(
    places: readonly PlaceSource[],
    glossary = EMPTY_GLOSSARY,
  ): Promise<Translations> {
    return this.translate(
      places.map(({ id, nameKo, addressKo }) => ({
        id,
        nameKo,
        addressKo,
        descriptionKo: null,
        visitInfoKo: null,
      })),
      PLACE_PROMPT,
      PLACE_FORMAT,
      ({ id, nameKo, addressKo }) => ({ id, name: nameKo, address: addressKo }),
      glossary,
    );
  }

  // 이름, 주소, 설명, 방문 정보를 번역한다.
  async translateItems(
    items: readonly ItemSource[],
    glossary = EMPTY_GLOSSARY,
  ): Promise<Translations> {
    const translations = await this.translate(
      items.map((item) =>
        item.officialDescription ? { ...item, descriptionKo: null } : item,
      ),
      ITEM_PROMPT,
      ITEM_FORMAT,
      (item) => ({
        id: item.id,
        name: item.nameKo,
        address: item.addressKo,
        description: item.descriptionKo,
        visitInfo: item.visitInfoKo,
      }),
      glossary,
    );
    for (const { id, officialDescription } of items) {
      const translation = translations.get(id);
      if (translation && officialDescription) {
        translations.set(id, {
          ...translation,
          description: officialDescription,
        });
      }
    }
    return translations;
  }

  private async translate(
    sources: readonly ItemSource[],
    prompt: string,
    format: Record<string, unknown>,
    toInput: (source: ItemSource) => Record<string, unknown>,
    glossary: Glossary,
  ): Promise<Translations> {
    if (sources.length === 0) return new Map();
    const answer = await this.request(
      prompt,
      format,
      JSON.stringify(
        sources.map((source) => {
          const words = findWords(source, glossary);
          return Object.keys(words).length > 0
            ? { ...toInput(source), glossary: words }
            : toInput(source);
        }),
      ),
    );
    return this.readAnswer(sources, answer, glossary);
  }

  // 답을 만들지 못했으면 null을 돌려준다.
  private async request(
    prompt: string,
    format: Record<string, unknown>,
    input: string,
  ): Promise<string | null> {
    if (!config.GEMINI_API_KEY) {
      throw new TranslationError('GEMINI_API_KEY가 없습니다.');
    }
    const client = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY });

    try {
      const { status, output_text } = await client.interactions.create(
        {
          model: config.GEMINI_MODEL,
          system_instruction: prompt,
          input,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: format,
          },
          // 생각하지 않고 답하면 숫자나 뜻이 바뀌는 일이 있어 조금 생각하게 한다.
          generation_config: { thinking_level: 'low' },
          // 보낸 내용을 Google 서버에 남기지 않는다.
          store: false,
          // 하루 요청 수를 셀 수 있게 한 번에 한 요청만 보낸다.
          automatic_continuation: false,
        },
        { maxRetries: 0, timeout_ms: TIMEOUT_MS },
      );
      if (status === 'completed' && output_text) return output_text;
      this.logger.warn(`답을 끝내지 못했습니다: ${status}`);
      return null;
    } catch (error) {
      const { status, code } = readApiError(error);
      if (code === DAILY_LIMIT_CODE) throw new TranslationLimitError(error);
      if (BLOCKED_CODES.has(code)) {
        this.logger.warn(`답을 만들지 않았습니다: ${code}`);
        return null;
      }
      throw new TranslationError(
        status ? `HTTP ${status} ${code ?? ''}`.trim() : '연결하지 못했습니다.',
        error,
        status === undefined ||
          status === 408 ||
          status === 429 ||
          status >= 500,
      );
    }
  }

  private readAnswer(
    sources: readonly ItemSource[],
    answer: string | null,
    glossary: Glossary,
  ): Translations {
    const rows = z.array(z.unknown()).safeParse(parseJson(answer)).data ?? [];
    const answers = rows.flatMap(
      (row) => answerSchema.safeParse(row).data ?? [],
    );

    const translations: Translations = new Map();
    for (const source of sources) {
      const found = answers.filter(({ id }) => id === source.id);
      // 같은 번호가 두 번 오면 어느 쪽이 맞는지 알 수 없다.
      if (found.length !== 1) continue;
      const translation = matchSource(
        source,
        found[0],
        glossary.findOfficialName(source.id),
      );
      if (!translation) {
        this.logger.warn(
          `${source.id} ${source.nameKo} 번역에 빠진 항목이 있거나 이름, 주소에 한글이 남았습니다.`,
        );
        continue;
      }
      const problems = findProblems(source, translation, glossary);
      if (problems.length > 0) {
        this.logger.warn(
          `${source.id} ${source.nameKo} 번역이 틀렸습니다. ${problems.join(', ')}`,
        );
        continue;
      }
      translations.set(source.id, translation);
    }
    return translations;
  }
}

// 원문에 있는 항목이 모두 번역되었는지 확인한다. 원문에 없는 항목은 버린다.
function matchSource(
  source: ItemSource,
  answer: z.output<typeof answerSchema>,
  officialName: string | undefined,
): Translation | null {
  const name = officialName ?? answer.name;
  const address = source.addressKo ? answer.address : null;
  const description = source.descriptionKo ? answer.description : null;
  if (!name || HANGUL.test(name)) return null;
  if (source.addressKo && (!address || HANGUL.test(address))) return null;
  if (source.descriptionKo && !description) return null;

  const visitInfo: Record<string, string> = {};
  for (const key of VISIT_INFO_KEYS) {
    if (!source.visitInfoKo?.[key]) continue;
    const value = answer.visitInfo[key];
    if (!value) return null;
    visitInfo[key] = value;
  }
  return {
    name,
    address,
    description,
    visitInfo: Object.keys(visitInfo).length > 0 ? visitInfo : null,
  };
}

// 시험 번역에서 자주 틀린 것을 찾는다.
function findProblems(
  source: ItemSource,
  english: Translation,
  glossary: Glossary,
): string[] {
  const address = source.addressKo ?? '';
  const visitInfo = Object.entries(english.visitInfo ?? {}).map(
    ([key, text]) => [source.visitInfoKo?.[key] ?? '', text] as const,
  );
  // 시간이나 요금, 주소가 틀리면 방문객이 헛걸음한다.
  const numbers = [
    [address, english.address ?? ''] as const,
    ...visitInfo,
  ].flatMap(([korean, text]) => findMissingNumbers(korean, text));
  const words = [
    [source.descriptionKo ?? '', english.description ?? ''] as const,
    ...visitInfo,
  ].flatMap(([korean, text]) => findMixedWords(korean, text));

  const spellings = Object.values(glossary.findAddressWords(address)).filter(
    (spelling) => !hasSpelling(english.address ?? '', spelling),
  );

  return [
    ...numbers.map((number) => `빠진 숫자: ${number}`),
    ...words.map((word) => `한글이 섞인 말: ${word}`),
    ...findWrongRoadNumbers(address, english.address ?? '').map(
      (road) => `틀린 길 번호: ${road}`,
    ),
    ...spellings.map((spelling) => `쓰지 않은 공식 철자: ${spelling}`),
    ...(hasRegionName(address, english.address ?? '')
      ? []
      : [`시·도 이름: ${english.address}`]),
  ];
}

// 이름과 글, 주소에 나오는 말의 공식 철자
function findWords(
  source: ItemSource,
  glossary: Glossary,
): Record<string, string> {
  const text = [
    source.nameKo,
    source.descriptionKo,
    ...Object.values(source.visitInfoKo ?? {}),
  ].join('\n');
  const officialName = glossary.findOfficialName(source.id);
  return {
    ...glossary.findNames(source.id, text),
    ...glossary.findAddressWords(source.addressKo ?? ''),
    ...(officialName && { [source.nameKo]: officialName }),
  };
}

const apiErrorSchema = z.object({
  statusCode: z.number().optional().catch(undefined),
  body: z.string().optional().catch(undefined),
});
const errorBodySchema = z.object({
  error: z.object({ code: z.string() }),
});

function readApiError(error: unknown) {
  const { data } = apiErrorSchema.safeParse(error);
  return {
    status: data?.statusCode,
    code: errorBodySchema.safeParse(parseJson(data?.body)).data?.error.code,
  };
}

function parseJson(text: string | null | undefined): unknown {
  try {
    return JSON.parse(text ?? '');
  } catch {
    return undefined;
  }
}
