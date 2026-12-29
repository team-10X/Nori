import { SAMPLE_ID_MAX, SAMPLE_ID_MIN } from '#src/sample/sample-ids.js';
import { SampleSeedService } from '#src/sample/sample-seed.service.js';
import { db, resetDb } from './test-db.js';

const TODAY = '2026-12-28';
const {
  Place,
  PlaceTranslation,
  PlaceImage,
  User,
  Comment,
  ItemLike,
  CommentLike,
} = db.orm.public;
const service = new SampleSeedService();

async function counts() {
  return {
    places: (await Place.all()).length,
    translations: (await PlaceTranslation.all()).length,
    images: (await PlaceImage.all()).length,
    users: (await User.all()).length,
    comments: (await Comment.all()).length,
    itemLikes: (await ItemLike.all()).length,
    commentLikes: (await CommentLike.all()).length,
  };
}

// 다시 넣을 때 바뀌는 updatedAt을 뺀 모든 값
async function snapshot() {
  const byId = <T extends { id: number }>(rows: T[]) =>
    rows.toSorted((a, b) => a.id - b.id);
  const withoutUpdatedAt = <T extends { id: number; updatedAt: Date }>(
    rows: T[],
  ) => byId(rows).map((row) => ({ ...row, updatedAt: null }));
  return {
    places: withoutUpdatedAt(await Place.all()),
    translations: withoutUpdatedAt(await PlaceTranslation.all()),
    users: withoutUpdatedAt(await User.all()),
    // 추가 사진은 다시 만들어 번호가 바뀐다.
    images: (await PlaceImage.all())
      .map((image) => ({ ...image, id: null }))
      .toSorted((a, b) => a.placeId - b.placeId || a.sortOrder - b.sortOrder),
    comments: byId(await Comment.all()),
    itemLikes: byId(await ItemLike.all()),
    commentLikes: byId(await CommentLike.all()),
  };
}

// 예약 범위 밖의 수집 데이터와 진짜 회원
async function createRealRows() {
  const place = {
    type: 'ATTRACTION' as const,
    nameKo: '경복궁',
    sourceModifiedAt: new Date('2026-12-01T00:00:00Z'),
    sourceHash: 'real',
  };
  await Place.create({ ...place, id: SAMPLE_ID_MIN - 1 });
  await PlaceTranslation.create({
    placeId: SAMPLE_ID_MIN - 1,
    language: 'en',
    name: 'Gyeongbokgung Palace',
    sourceHash: 'real',
  });
  await PlaceImage.create({
    placeId: SAMPLE_ID_MIN - 1,
    url: 'https://example.com/1.jpg',
    sortOrder: 0,
  });
  const user = await User.create({
    googleSub: '1234567890',
    name: 'Real',
    email: 'real@example.com',
  });
  const comment = await Comment.create({
    userId: user.id,
    placeId: SAMPLE_ID_MIN - 1,
    rating: 5,
    content: '수집한 장소에 남긴 댓글입니다.',
  });
  await ItemLike.create({ userId: user.id, placeId: SAMPLE_ID_MIN - 1 });
  await CommentLike.create({ userId: user.id, commentId: comment.id });
  return user;
}

describe('샘플 데이터', () => {
  beforeEach(resetDb);
  afterAll(() => db.close());

  test('종류별 개수와 변형대로 넣는다', async () => {
    await service.seed(TODAY, 'test');
    const places = await Place.all();
    const translations = await PlaceTranslation.all();
    const translated = new Set(translations.map(({ placeId }) => placeId));
    const ofType = (type: string) => places.filter((p) => p.type === type);
    const festivals = ofType('FESTIVAL');

    expect(festivals).toHaveLength(40);
    expect(ofType('ATTRACTION')).toHaveLength(40);
    expect(places).toHaveLength(110);
    expect(
      places.every(({ id }) => id >= SAMPLE_ID_MIN && id <= SAMPLE_ID_MAX),
    ).toBe(true);
    expect(new Set(places.map((p) => p.regionCode)).size).toBe(16);
    expect(new Set(ofType('ATTRACTION').map((p) => p.category1))).toEqual(
      new Set(['HS', 'NA', 'VE', 'EX']),
    );

    const ongoing = festivals.filter(
      (p) => p.startDate! <= TODAY && p.endDate! >= TODAY,
    );
    const upcoming = festivals.filter((p) => p.startDate! > TODAY);
    const ended = festivals.filter((p) => p.endDate! < TODAY);
    expect([ongoing.length, upcoming.length, ended.length]).toEqual([
      15, 16, 9,
    ]);

    expect(places.filter((p) => !translated.has(p.id))).toHaveLength(7);
    expect(places.filter((p) => p.imageUrl === null).length).toBeGreaterThan(5);
    expect(places.filter((p) => p.isHidden)).toHaveLength(2);
    expect(
      places.filter((p) => p.addressKo === null && p.descriptionKo === null),
    ).toHaveLength(2);
    expect(places.filter((p) => p.nameKo.length > 40)).toHaveLength(2);
    expect(new Set(places.map((p) => p.imageCopyright))).toEqual(
      new Set(['Type1', 'Type3', null]),
    );
    expect(await PlaceImage.all()).toHaveLength(12);

    // 수집 명령이 샘플의 상세 정보를 받거나 번역하지 않는다.
    const hashes = new Map(translations.map((t) => [t.placeId, t.sourceHash]));
    for (const place of places) {
      expect(place.detailModifiedAt).toEqual(place.sourceModifiedAt);
      if (translated.has(place.id)) {
        expect(hashes.get(place.id)).toBe(place.sourceHash);
      } else {
        expect(place.translationFailures).toBe(3);
      }
    }

    expect(await counts()).toEqual({
      places: 110,
      translations: 103,
      images: 12,
      users: 4,
      comments: 25,
      itemLikes: 15,
      commentLikes: 12,
    });
  });

  test('댓글은 지난 때에, 시작한 축제에만 있고 자신의 댓글은 좋아하지 않는다', async () => {
    await service.seed(TODAY, 'test');
    const places = new Map((await Place.all()).map((p) => [p.id, p]));
    const comments = await Comment.all();
    const todayStart = Date.parse(`${TODAY}T00:00:00+09:00`);

    for (const { placeId, content, createdAt } of comments) {
      const place = places.get(placeId)!;
      expect(content.length).toBeGreaterThanOrEqual(20);
      expect(place.isHidden).toBe(false);
      expect(createdAt.getTime()).toBeLessThan(todayStart);
      if (place.type !== 'FESTIVAL') continue;
      const written = new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'Asia/Seoul',
      }).format(createdAt);
      expect(written >= place.startDate!).toBe(true);
      expect(written <= place.endDate!).toBe(true);
    }
    const authors = new Map(comments.map((c) => [c.id, c.userId]));
    for (const like of await CommentLike.all()) {
      expect(like.userId).not.toBe(authors.get(like.commentId));
    }
  });

  test('두 번 넣어도 같다', async () => {
    await service.seed(TODAY, 'test');
    const before = await snapshot();

    await service.seed(TODAY, 'test');

    expect(await snapshot()).toEqual(before);
  });

  test('다른 날 다시 넣으면 축제 기간만 옮기고 늘어나지 않는다', async () => {
    await service.seed(TODAY, 'test');
    const before = await counts();

    await service.seed('2027-03-02', 'test');

    expect(await counts()).toEqual(before);
    expect(await Place.first({ id: SAMPLE_ID_MIN })).toMatchObject({
      startDate: '2027-02-20',
      endDate: '2027-03-22',
    });
  });

  test('넣고 지워도 범위 밖의 행은 그대로다', async () => {
    const user = await createRealRows();
    // 진짜 회원이 샘플에 남긴 것은 샘플과 함께 지워진다.
    const before = await snapshot();
    await service.seed(TODAY, 'test');
    await Comment.create({
      userId: user.id,
      placeId: SAMPLE_ID_MIN,
      rating: 4,
      content: '샘플 장소에 직접 남긴 댓글입니다.',
    });
    await ItemLike.create({ userId: user.id, placeId: SAMPLE_ID_MIN });

    expect(await service.clear('test')).toEqual({
      places: 110,
      users: 4,
      comments: 26,
      itemLikes: 16,
    });

    expect(await snapshot()).toEqual(before);
  });

  test.each(['seed', 'clear'] as const)(
    'production에서는 %s를 거부한다',
    async (command) => {
      await createRealRows();
      const before = await snapshot();

      const run =
        command === 'seed'
          ? service.seed(TODAY, 'production')
          : service.clear('production');

      await expect(run).rejects.toThrow('NODE_ENV=production');
      expect(await snapshot()).toEqual(before);
    },
  );
});
