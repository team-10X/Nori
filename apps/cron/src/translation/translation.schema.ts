import { z } from 'zod';

export const VISIT_INFO_KEYS = [
  'venue',
  'hours',
  'closedDays',
  'fee',
  'parking',
  'contact',
] as const;

const text = { type: 'string' };
const nullableText = { type: ['string', 'null'] };

function listOf(properties: Record<string, unknown>) {
  return {
    type: 'array',
    items: { type: 'object', properties, required: Object.keys(properties) },
  };
}

// Gemini에 보내는 답의 형식
const placeProperties = {
  id: { type: 'integer' },
  name: text,
  address: nullableText,
};
export const PLACE_FORMAT = listOf(placeProperties);
export const ITEM_FORMAT = listOf({
  ...placeProperties,
  description: nullableText,
  visitInfo: {
    type: 'object',
    properties: Object.fromEntries(
      VISIT_INFO_KEYS.map((key) => [key, nullableText]),
    ),
    required: [...VISIT_INFO_KEYS],
  },
});

// 받은 답을 읽는 형식. 한 곳이 틀려도 나머지를 쓸 수 있게 장소마다 따로 검사한다.
const answerText = z
  .string()
  .nullish()
  .transform((value) => value?.trim() || null);

export const answerSchema = z.object({
  id: z.number().int(),
  name: answerText,
  address: answerText,
  description: answerText,
  visitInfo: z
    .record(z.string(), answerText)
    .nullish()
    .transform((value) => value ?? {}),
});
