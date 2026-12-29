import { Language } from '../common/language.js';
import type { ItemType, VisitInfoEntry } from './item.model.js';

const LABELS = {
  venue: { EN: 'Venue', KO: '장소' },
  hours: { EN: 'Hours', KO: '이용 시간' },
  closedDays: { EN: 'Closed', KO: '쉬는 날' },
  fee: { EN: 'Admission', KO: '요금' },
  parking: { EN: 'Parking', KO: '주차' },
  contact: { EN: 'Contact', KO: '문의' },
} as const satisfies Record<string, Record<Language, string>>;

// 저장한 항목 가운데 화면에 보여줄 것. 적은 순서대로 보여준다.
const VISIT_INFO_KEYS: Record<ItemType, readonly (keyof typeof LABELS)[]> = {
  FESTIVAL: ['venue', 'hours', 'fee', 'contact'],
  ATTRACTION: ['hours', 'closedDays', 'fee', 'parking', 'contact'],
};

// 비어 있는 항목은 넣지 않는다.
export function toVisitInfo(
  type: ItemType,
  visitInfo: Record<string, string | null> | null,
  language?: Language | null,
): VisitInfoEntry[] {
  return VISIT_INFO_KEYS[type].flatMap((key) => {
    const text = visitInfo?.[key]?.trim();
    return text ? [{ label: LABELS[key][language ?? Language.EN], text }] : [];
  });
}
