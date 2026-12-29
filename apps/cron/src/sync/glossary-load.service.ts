import { Inject, Injectable, Logger } from '@nestjs/common';
import { db } from '#prisma/db.js';
import { TourApiService } from '../tour-api/tour-api.service.js';
import { type EnglishPlace, Glossary } from '../translation/glossary.js';

const PAGE_SIZE = 3_000;

@Injectable()
export class GlossaryLoadService {
  private readonly logger = new Logger(GlossaryLoadService.name);

  constructor(
    @Inject(TourApiService) private readonly tourApi: TourApiService,
  ) {}

  // 영문 장소 목록을 모두 받아 번역 사전을 만든다.
  async load(): Promise<Glossary> {
    const englishPlaces: EnglishPlace[] = [];
    for (let pageNo = 1; ; pageNo += 1) {
      const { items, totalCount } = await this.tourApi.listEnglishPlaces({
        pageNo,
        numOfRows: PAGE_SIZE,
      });
      englishPlaces.push(...items);
      if (items.length === 0 || pageNo * PAGE_SIZE >= totalCount) break;
    }
    const places = await db.orm.public.Place.where({ isHidden: false })
      .select(
        'id',
        'type',
        'nameKo',
        'addressKo',
        'latitude',
        'longitude',
        'regionCode',
      )
      .all();
    const glossary = new Glossary(places, englishPlaces);
    this.logger.log(
      `번역 사전: 영문 장소 ${englishPlaces.length}곳, 짝이 맞는 장소 ${glossary.matchedCount}곳`,
    );
    return glossary;
  }

  // 짝이 맞는 아이템의 공식 영어 설명. 짝이 없거나 설명이 비어 있으면 null이다.
  async loadDescription(
    id: number,
    glossary: Glossary,
  ): Promise<string | null> {
    const englishId = glossary.findEnglishId(id);
    return englishId === undefined
      ? null
      : this.tourApi.getEnglishDescription(englishId);
  }
}
