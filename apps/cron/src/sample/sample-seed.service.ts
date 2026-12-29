import { Injectable } from '@nestjs/common';
import { config } from '#config';
import { db } from '#prisma/db.js';
import { koreanDate } from '../sync/korean-date.js';
import { SAMPLE_ID_MAX, SAMPLE_ID_MIN } from './sample-ids.js';
import {
  SAMPLE_COMMENT_LIKES,
  SAMPLE_COMMENTS,
  SAMPLE_ITEM_LIKES,
  SAMPLE_USERS,
} from './sample-members.js';
import { buildSamplePlaces } from './sample-places.js';

const LANGUAGE = 'en';
const DAY_MS = 86_400_000;

export type SeedResult = {
  places: number;
  translations: number;
  images: number;
  users: number;
  comments: number;
  itemLikes: number;
  commentLikes: number;
};

export type ClearResult = {
  places: number;
  users: number;
  comments: number;
  itemLikes: number;
};

// 키 없이 화면을 확인할 수 있는 지어낸 데이터를 넣고 지운다. 개발용 DB에서만 쓴다.
@Injectable()
export class SampleSeedService {
  // 몇 번 실행해도 결과가 같다. 축제 기간과 댓글 쓴 때는 today에서 센다.
  async seed(
    today = koreanDate(),
    nodeEnv = config.NODE_ENV,
  ): Promise<SeedResult> {
    refuseProduction(nodeEnv);
    const places = buildSamplePlaces(today);

    return db.transaction(async (tx) => {
      const {
        Place,
        PlaceTranslation,
        PlaceImage,
        User,
        Comment,
        ItemLike,
        CommentLike,
      } = tx.orm.public;

      for (const { place, translation } of places) {
        await Place.upsert({
          create: place,
          update: place,
          conflictOn: { id: place.id },
        });
        const key = { placeId: place.id, language: LANGUAGE };
        if (translation) {
          await PlaceTranslation.upsert({
            create: { ...key, ...translation },
            update: translation,
            conflictOn: key,
          });
        } else {
          await PlaceTranslation.where(key).delete();
        }
      }

      const images = places.flatMap((row) => row.images);
      await PlaceImage.where((image) =>
        image.placeId.in(places.map(({ place }) => place.id)),
      ).deleteAndCount();
      await PlaceImage.createAndCount(images);

      const userIds: number[] = [];
      for (const user of SAMPLE_USERS) {
        const saved = await User.upsert({
          create: user,
          update: user,
          conflictOn: { googleSub: user.googleSub },
        });
        userIds.push(saved.id);
      }

      const todayStart = Date.parse(`${today}T00:00:00+09:00`);
      const commentIds: number[] = [];
      for (const [
        index,
        [user, placeId, rating, daysAgo, content],
      ] of SAMPLE_COMMENTS.entries()) {
        const key = { userId: userIds[user], placeId };
        // 낮 시간에 쓴 것으로 두고, 같은 날의 댓글은 순서가 갈리게 한다.
        const createdAt = new Date(
          todayStart - daysAgo * DAY_MS + (12 * 60 + index) * 60_000,
        );
        const values = { rating, content, createdAt };
        const saved = await Comment.upsert({
          create: { ...key, ...values },
          update: values,
          conflictOn: key,
        });
        commentIds.push(saved.id);
      }

      await ItemLike.createAndCount(
        SAMPLE_ITEM_LIKES.map(([user, placeId]) => ({
          userId: userIds[user],
          placeId,
        })),
        { onConflict: 'skip', conflictOn: ['userId', 'placeId'] },
      );
      await CommentLike.createAndCount(
        SAMPLE_COMMENT_LIKES.map(([user, comment]) => ({
          userId: userIds[user],
          commentId: commentIds[comment],
        })),
        { onConflict: 'skip', conflictOn: ['userId', 'commentId'] },
      );

      return {
        places: places.length,
        translations: places.filter((row) => row.translation).length,
        images: images.length,
        users: userIds.length,
        comments: commentIds.length,
        itemLikes: SAMPLE_ITEM_LIKES.length,
        commentLikes: SAMPLE_COMMENT_LIKES.length,
      };
    });
  }

  // 예약 범위의 장소와 샘플 회원만 지운다.
  // 샘플 장소에 직접 남긴 댓글과 좋아요는 장소를 지우는 데 걸리므로 함께 지운다.
  async clear(nodeEnv = config.NODE_ENV): Promise<ClearResult> {
    refuseProduction(nodeEnv);

    return db.transaction(async (tx) => {
      const { Place, User, Comment, ItemLike } = tx.orm.public;

      // 댓글의 좋아요, 장소의 번역과 사진은 함께 지워진다.
      const comments = await Comment.where((row) =>
        row.placeId.gte(SAMPLE_ID_MIN),
      )
        .where((row) => row.placeId.lte(SAMPLE_ID_MAX))
        .deleteAndCount();
      const itemLikes = await ItemLike.where((row) =>
        row.placeId.gte(SAMPLE_ID_MIN),
      )
        .where((row) => row.placeId.lte(SAMPLE_ID_MAX))
        .deleteAndCount();
      const places = await Place.where((row) => row.id.gte(SAMPLE_ID_MIN))
        .where((row) => row.id.lte(SAMPLE_ID_MAX))
        .deleteAndCount();
      const users = await User.where((user) =>
        user.googleSub.in(SAMPLE_USERS.map(({ googleSub }) => googleSub)),
      ).deleteAndCount();

      return { places, users, comments, itemLikes };
    });
  }
}

function refuseProduction(nodeEnv: string) {
  if (nodeEnv === 'production') {
    throw new Error(
      'NODE_ENV=production에서는 샘플 데이터를 넣거나 지우지 않습니다.',
    );
  }
}
