import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '#src/app.js';
import { AppModule } from '#src/app.module.js';
import { db, resetDb } from './test-db.js';

const { Place, PlaceImage, PlaceTranslation } = db.orm.public;

const MAIN = 'https://example.com/main.jpg';

describe('사진과 저작권', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });
  beforeEach(resetDb);
  afterAll(async () => {
    await app.close();
    await db.close();
  });

  async function savePlace(values: {
    imageUrl?: string;
    imageCopyright?: string;
  }) {
    await Place.create({
      id: 1,
      type: 'ATTRACTION',
      nameKo: '경복궁',
      sourceModifiedAt: new Date('2026-12-01T00:00:00Z'),
      sourceHash: 'a1b2',
      ...values,
    });
    await PlaceTranslation.create({
      placeId: 1,
      language: 'en',
      name: 'Gyeongbokgung',
      sourceHash: 'a1b2',
    });
  }

  async function item() {
    const { body } = await request(app.getHttpServer())
      .post('/api/graphql')
      .send({ query: '{ item(id: 1) { images photos { url copyright } } }' });
    expect(body.errors).toBeUndefined();
    return body.data.item;
  }

  test('대표 사진을 맨 앞에 놓고 추가 사진을 저작권과 함께 순서대로 담는다', async () => {
    await savePlace({ imageUrl: MAIN, imageCopyright: 'Type3' });
    const images = [
      { url: 'https://example.com/2.jpg', copyright: null, sortOrder: 2 },
      { url: MAIN, copyright: 'Type3', sortOrder: 1 },
      { url: 'https://example.com/1.jpg', copyright: 'Type1', sortOrder: 0 },
    ];
    for (const image of images) {
      await PlaceImage.create({ placeId: 1, ...image });
    }

    expect(await item()).toEqual({
      images: ['https://example.com/1.jpg', 'https://example.com/2.jpg'],
      photos: [
        { url: MAIN, copyright: 'Type3' },
        { url: 'https://example.com/1.jpg', copyright: 'Type1' },
        { url: 'https://example.com/2.jpg', copyright: null },
      ],
    });
  });

  test('대표 사진이 없으면 추가 사진만, 사진이 없으면 빈 목록이다', async () => {
    await savePlace({});
    expect(await item()).toEqual({ images: [], photos: [] });
    await PlaceImage.create({ placeId: 1, url: MAIN, sortOrder: 0 });
    expect((await item()).photos).toEqual([{ url: MAIN, copyright: null }]);
  });
});
