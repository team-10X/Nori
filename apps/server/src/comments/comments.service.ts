import { Inject, Injectable } from '@nestjs/common';
import { and } from '@nori/database';
import { db } from '#prisma/db.js';
import { AppError, isForeignKeyViolation } from '#errors';
import { Language } from '../common/language.js';
import type { Likes } from '../common/likes.model.js';
import { FestivalStatus } from '../places/festival-status.js';
import { ItemType } from '../places/item.model.js';
import { ItemsService } from '../places/items.service.js';
import { isVisible, TRANSLATION_LANGUAGE } from '../places/visible-item.js';
import { koreanDate } from '../common/korean-date.js';
import {
  type CommentCursor,
  type CreateCommentArgs,
  type RecentCommentsArgs,
  toCursor,
  type UpdateCommentArgs,
} from './comment-args.js';
import type {
  Comment,
  CommentPage,
  CommentWithItem,
  MyCommentPage,
} from './comment.model.js';
import { pickRecentComments } from './recent-comments.js';

const PAGE_SIZE = 10;
// 메인에 보여줄 댓글을 고를 때 살펴보는 최근 댓글의 수
const RECENT_SCAN_SIZE = 100;

@Injectable()
export class CommentsService {
  constructor(
    @Inject(ItemsService) private readonly itemsService: ItemsService,
  ) {}

  // 회원이 있으면 그 회원의 댓글은 뺀다. 화면에서 맨 위에 따로 보여준다.
  async list(
    itemId: number,
    after?: CommentCursor | null,
    userId?: number,
    language?: Language | null,
  ): Promise<CommentPage> {
    await this.itemsService.getItem(itemId, koreanDate(), userId, language);

    let comments = selectComment(userId).where({ placeId: itemId });
    if (userId !== undefined) {
      comments = comments.where((comment) => comment.userId.neq(userId));
    }
    const sorted = comments.orderBy([
      (comment) => comment.createdAt.desc(),
      (comment) => comment.id.desc(),
    ]);
    // 하나 더 읽어 다음 댓글이 있는지 안다.
    const rows = await (after ? sorted.cursor(after) : sorted)
      .limit(PAGE_SIZE + 1)
      .all();
    const page = rows.slice(0, PAGE_SIZE);
    return {
      comments: page.map(toComment),
      nextCursor: rows.length > PAGE_SIZE ? toCursor(page.at(-1)!) : null,
    };
  }

  // 고른 언어에서 볼 수 있는 아이템에 쓴 댓글. 아이템의 이름과 링크를 함께 보여준다.
  async listMine(
    userId: number,
    after?: CommentCursor | null,
    language?: Language | null,
  ): Promise<MyCommentPage> {
    const mine = selectCommentWithItem(language, userId).where({ userId });
    const sorted = mine.orderBy([
      (comment) => comment.createdAt.desc(),
      (comment) => comment.id.desc(),
    ]);
    const [rows, { totalCount }] = await Promise.all([
      (after ? sorted.cursor(after) : sorted).limit(PAGE_SIZE + 1).all(),
      mine.aggregate((aggregate) => ({ totalCount: aggregate.count() })),
    ]);
    const page = rows.slice(0, PAGE_SIZE);
    return {
      comments: page.map((row) => toCommentWithItem(row, language)),
      nextCursor: rows.length > PAGE_SIZE ? toCursor(page.at(-1)!) : null,
      totalCount,
    };
  }

  async listRecent(
    { limit, language }: RecentCommentsArgs,
    userId?: number,
  ): Promise<CommentWithItem[]> {
    const rows = await selectCommentWithItem(language, userId)
      .orderBy([
        (comment) => comment.createdAt.desc(),
        (comment) => comment.id.desc(),
      ])
      .limit(RECENT_SCAN_SIZE)
      .all();
    return pickRecentComments(
      rows.map((row) => toCommentWithItem(row, language)),
      limit,
    );
  }

  async findMine(
    itemId: number,
    userId?: number,
    language?: Language | null,
  ): Promise<Comment | null> {
    await this.itemsService.getItem(itemId, koreanDate(), userId, language);
    if (userId === undefined) return null;
    const row = await selectComment(userId)
      .where({ placeId: itemId, userId })
      .first();
    return row && toComment(row);
  }

  // 이미 쓴 아이템이면 DB의 고유 제약에 걸려 CONFLICT가 된다. 동시에 두 번 보내도 같다.
  async create(
    userId: number,
    { itemId, rating, content, language }: CreateCommentArgs,
    today = koreanDate(),
  ): Promise<Comment> {
    // 아이템이 없으면 getItem이 NOT_FOUND를 던진다.
    const { status } = await this.itemsService.getItem(
      itemId,
      today,
      userId,
      language,
    );
    if (status === FestivalStatus.UPCOMING) {
      throw new AppError('BAD_USER_INPUT', {
        details: { itemId: ['아직 시작하지 않은 축제입니다.'] },
      });
    }
    const row = await selectComment(userId).create({
      userId,
      placeId: itemId,
      rating,
      content,
    });
    return toComment(row);
  }

  async update(
    userId: number,
    { id, rating, content }: UpdateCommentArgs,
  ): Promise<Comment> {
    await checkAuthor(id, userId);
    const row = await selectComment(userId)
      .where({ id })
      .update({ rating, content, editedAt: new Date() });
    // 확인한 뒤에 다른 화면에서 지웠을 수 있다.
    if (!row) throw new AppError('NOT_FOUND');
    return toComment(row);
  }

  async delete(userId: number, id: number): Promise<number> {
    await checkAuthor(id, userId);
    await db.orm.public.Comment.where({ id }).delete();
    return id;
  }

  async setLike(
    userId: number,
    commentId: number,
    liked: boolean,
  ): Promise<Likes> {
    // 자신의 댓글에는 누를 수 없다.
    if ((await findAuthorId(commentId)) === userId) {
      throw new AppError('FORBIDDEN');
    }
    const like = { userId, commentId };
    if (liked) {
      // 이미 눌렀으면 처음 누른 때를 그대로 둔다.
      await db.orm.public.CommentLike.createAndCount([like], {
        onConflict: 'skip',
        conflictOn: ['userId', 'commentId'],
      }).catch((error: unknown) => {
        // 확인한 뒤에 댓글이 지워졌을 수 있다.
        throw isForeignKeyViolation(error) ? new AppError('NOT_FOUND') : error;
      });
    } else {
      await db.orm.public.CommentLike.where(like).delete();
    }
    const row = await selectComment(userId).where({ id: commentId }).first();
    if (!row) throw new AppError('NOT_FOUND');
    const { likeCount, isLiked } = toComment(row);
    return { likeCount, isLiked };
  }
}

type CommentRow = NonNullable<
  Awaited<ReturnType<ReturnType<typeof selectComment>['first']>>
>;

// userId는 isLiked를 정하는 데 쓴다. 비회원이면 넣지 않는다.
function selectComment(userId?: number) {
  return db.orm.public.Comment.select(
    'id',
    'rating',
    'content',
    'createdAt',
    'editedAt',
  )
    .include('user', (user) => user.select('name'))
    .include('likes', (likes) =>
      likes.combine({
        likeCount: likes.count(),
        // 회원 번호는 1부터라, 비회원을 0으로 찾으면 세는 것이 없다.
        myLikeCount: likes.where({ userId: userId ?? 0 }).count(),
      }),
    );
}

type CommentWithItemRow = NonNullable<
  Awaited<ReturnType<ReturnType<typeof selectCommentWithItem>['first']>>
>;

// 고른 언어에서 볼 수 있는 아이템의 댓글만 남긴다.
function selectCommentWithItem(language?: Language | null, userId?: number) {
  return selectComment(userId)
    .include('place', (place) =>
      place
        .select('id', 'type', 'nameKo')
        .include('translations', (translations) =>
          translations.where({ language: TRANSLATION_LANGUAGE }).select('name'),
        ),
    )
    .where((comment) =>
      comment.place.some((place) =>
        and(place.type.in(Object.values(ItemType)), isVisible(place, language)),
      ),
    );
}

async function checkAuthor(id: number, userId: number): Promise<void> {
  if ((await findAuthorId(id)) !== userId) throw new AppError('FORBIDDEN');
}

async function findAuthorId(id: number): Promise<number> {
  const comment = await db.orm.public.Comment.where({ id })
    .select('userId')
    .first();
  if (!comment) throw new AppError('NOT_FOUND');
  return comment.userId;
}

function toComment({ user, likes, editedAt, ...row }: CommentRow): Comment {
  return {
    ...row,
    // 회원을 지우면 댓글도 지워지므로 회원은 항상 있다.
    authorName: user!.name,
    updatedAt: editedAt ?? row.createdAt,
    isEdited: editedAt !== null,
    likeCount: likes.likeCount,
    isLiked: likes.myLikeCount > 0,
  };
}

function toCommentWithItem(
  { place, ...row }: CommentWithItemRow,
  language?: Language | null,
): CommentWithItem {
  // 댓글이 있는 장소는 지울 수 없어 항상 있고, 영어 번역은 isVisible에서 확인했다.
  const { id, type, nameKo, translations } = place!;
  return {
    ...toComment(row),
    item: {
      id,
      type: type === 'FESTIVAL' ? ItemType.FESTIVAL : ItemType.ATTRACTION,
      name: language === Language.KO ? nameKo : translations[0].name,
      nameKo,
    },
  };
}
