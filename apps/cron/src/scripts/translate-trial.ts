import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { config } from '#config';
import { db } from '#prisma/db.js';
import { TranslationError } from '../translation/translation.error.js';
import { GlossaryLoadService } from '../sync/glossary-load.service.js';
import {
  ITEM_BATCH_SIZE,
  type ItemSource,
  PLACE_BATCH_SIZE,
  type Translations,
  TranslationService,
} from '../translation/translation.service.js';
import { runScript } from './run-script.js';

// 전체를 번역하기 전에 조금만 번역해 눈으로 확인한다. DB에는 저장하지 않는다.
const PLACE_COUNT = 100;
const ITEM_COUNT = 10;
const REQUEST_INTERVAL_MS = 5_000;
const RETRY_INTERVAL_MS = 20_000;
const MAX_ATTEMPTS = 5;
const OUTPUT = '.tmp/translation-trial.md';

// --ids 1,2,3을 넣으면 그 아이템을 설명까지 번역한다.
const { values } = parseArgs({ options: { ids: { type: 'string' } } });

type Source = ItemSource & { type: string };

// 지시문을 바꿔도 같은 장소로 비교할 수 있게 번호로 순서를 섞는다.
function shuffle<T extends { id: number }>(places: readonly T[]): T[] {
  const order = (id: number) =>
    createHash('md5').update(String(id)).digest('hex');
  return places.toSorted((a, b) => (order(a.id) < order(b.id) ? -1 : 1));
}

// 종류마다 번갈아 하나씩 골라 고르게 섞는다.
function pickEvenly<T extends { id: number; type: string }>(
  places: readonly T[],
  count: number,
): T[] {
  const shuffled = shuffle(places);
  const groups = [...new Set(places.map(({ type }) => type))].map((type) =>
    shuffled.filter((place) => place.type === type),
  );
  const picked: T[] = [];
  for (let index = 0; picked.length < count; index += 1) {
    const round = groups.flatMap((group) => group[index] ?? []);
    if (round.length === 0) break;
    picked.push(...round);
  }
  return picked.slice(0, count);
}

async function findSources(ids: readonly number[]): Promise<Source[]> {
  const places = await db.orm.public.Place.where((place) => place.id.in(ids))
    .select('id', 'type', 'nameKo', 'addressKo', 'descriptionKo', 'visitInfoKo')
    .all();
  return places
    .map((place) => ({
      ...place,
      visitInfoKo: place.visitInfoKo as Record<string, string> | null,
    }))
    .toSorted((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}

// Gemini가 붐비면 잠시 쉬었다가 다시 보낸다.
async function retry(request: () => Promise<Translations>) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await request();
    } catch (error) {
      const canRetry = error instanceof TranslationError && error.isTemporary;
      if (!canRetry || attempt === MAX_ATTEMPTS) throw error;
      await setTimeout(RETRY_INTERVAL_MS);
    }
  }
}

async function translateAll(
  sources: readonly Source[],
  batchSize: number,
  request: (batch: Source[]) => Promise<Translations>,
): Promise<Translations> {
  const result: Translations = new Map();
  for (let start = 0; start < sources.length; start += batchSize) {
    const batch = sources.slice(start, start + batchSize);
    for (const [id, english] of await retry(() => request(batch))) {
      result.set(id, english);
    }
    await setTimeout(REQUEST_INTERVAL_MS);
  }
  return result;
}

const cell = (text: string | null | undefined) =>
  (text ?? '').replaceAll('|', '\\|').replaceAll('\n', '<br>');
const row = (...cells: (string | null | undefined)[]) =>
  `| ${cells.map(cell).join(' | ')} |`;

function writeReport(
  places: readonly Source[],
  placeResult: Translations,
  items: readonly Source[],
  itemResult: Translations,
) {
  const lines = [
    '# 시험 번역 결과',
    '',
    `모델: ${config.GEMINI_MODEL}`,
    '',
    `## 이름과 주소 (${placeResult.size} / ${places.length})`,
    '',
    row('종류', '한글 이름', '영어 이름', '한글 주소', '영어 주소'),
    row('---', '---', '---', '---', '---'),
    ...places
      .toSorted((a, b) => a.type.localeCompare(b.type))
      .map(({ id, type, nameKo, addressKo }) => {
        const english = placeResult.get(id);
        return row(
          type,
          nameKo,
          english?.name ?? '**번역 실패**',
          addressKo,
          english?.address,
        );
      }),
    '',
    `## 축제와 관광지 (${itemResult.size} / ${items.length})`,
  ];
  for (const item of items) {
    const english = itemResult.get(item.id);
    lines.push(
      '',
      `### ${item.nameKo} (${item.id})`,
      '',
      row('항목', '한글', '영어'),
      row('---', '---', '---'),
      row('name', item.nameKo, english?.name ?? '**번역 실패**'),
      row('address', item.addressKo, english?.address),
      row(
        item.officialDescription ? 'description (공식)' : 'description',
        item.descriptionKo,
        english?.description,
      ),
      ...Object.entries(item.visitInfoKo ?? {}).map(([key, text]) =>
        row(key, text, english?.visitInfo?.[key]),
      ),
    );
  }
  return `${lines.join('\n')}\n`;
}

await runScript(async (app, logger) => {
  const translation = app.get(TranslationService, { strict: false });
  const glossaryLoad = app.get(GlossaryLoadService, { strict: false });
  const glossary = await glossaryLoad.load();
  const all = await db.orm.public.Place.where({ isHidden: false })
    .select('id', 'type', 'detailModifiedAt')
    .all();
  const ready = all.filter(({ detailModifiedAt }) => detailModifiedAt);

  const places = await findSources(
    pickEvenly(all, PLACE_COUNT).map(({ id }) => id),
  );
  const items = await findSources(
    values.ids?.split(',').map(Number) ??
      pickEvenly(ready, ITEM_COUNT).map(({ id }) => id),
  );

  for (const item of items) {
    item.officialDescription = await glossaryLoad.loadDescription(
      item.id,
      glossary,
    );
  }

  const placeResult = await translateAll(places, PLACE_BATCH_SIZE, (batch) =>
    translation.translatePlaces(batch, glossary),
  );
  const itemResult = await translateAll(items, ITEM_BATCH_SIZE, (batch) =>
    translation.translateItems(batch, glossary),
  );

  await mkdir('.tmp', { recursive: true });
  await writeFile(OUTPUT, writeReport(places, placeResult, items, itemResult));
  logger.log(
    `장소 ${placeResult.size} / ${places.length}, 축제와 관광지 ${itemResult.size} / ${items.length}`,
  );
  logger.log(`결과: apps/cron/${OUTPUT}`);
});
