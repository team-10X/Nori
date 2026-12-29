import { Inject, UseGuards } from '@nestjs/common';
import { Args, Context, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { Request } from 'express';
import { LoginGuard, LoginUser } from '#guards';
import { SessionService } from '../auth/session.service.js';
import { Language, LANGUAGE_OPTIONS } from '../common/language.js';
import { Likes } from '../common/likes.model.js';
import { User } from '../users/user.model.js';
import {
  CreateCommentArgs,
  parseAfter,
  parseCreateCommentArgs,
  parseRecentCommentsArgs,
  parseUpdateCommentArgs,
  RecentCommentsArgs,
  UpdateCommentArgs,
} from './comment-args.js';
import {
  Comment,
  CommentPage,
  CommentWithItem,
  MyCommentPage,
} from './comment.model.js';
import { CommentsService } from './comments.service.js';

@Resolver(() => Comment)
export class CommentsResolver {
  constructor(
    @Inject(CommentsService) private readonly commentsService: CommentsService,
    @Inject(SessionService) private readonly sessionService: SessionService,
  ) {}

  @Query(() => CommentPage, { description: '아이템의 댓글. 10개씩 돌려준다.' })
  async comments(
    @Context('req') req: Request,
    @Args('itemId', { type: () => Int }) itemId: number,
    @Args('after', {
      type: () => String,
      nullable: true,
      description: '앞에서 받은 nextCursor. 넣지 않으면 처음부터',
    })
    after?: string | null,
    @Args('language', { type: () => Language, ...LANGUAGE_OPTIONS })
    language?: Language | null,
  ): Promise<CommentPage> {
    const cursor = parseAfter(after);
    return this.commentsService.list(
      itemId,
      cursor,
      await this.sessionService.findUserId(req),
      language,
    );
  }

  @Query(() => Comment, {
    nullable: true,
    description: '로그인한 회원 자신의 댓글. 없거나 비회원이면 null',
  })
  async myComment(
    @Context('req') req: Request,
    @Args('itemId', { type: () => Int }) itemId: number,
    @Args('language', { type: () => Language, ...LANGUAGE_OPTIONS })
    language?: Language | null,
  ): Promise<Comment | null> {
    return this.commentsService.findMine(
      itemId,
      await this.sessionService.findUserId(req),
      language,
    );
  }

  @Query(() => MyCommentPage, {
    description:
      '로그인한 회원이 쓴 댓글. 10개씩 돌려준다. 고른 언어에서 볼 수 없는 아이템의 댓글은 뺀다.',
  })
  @UseGuards(LoginGuard)
  myComments(
    @LoginUser() user: User,
    @Args('after', {
      type: () => String,
      nullable: true,
      description: '앞에서 받은 nextCursor. 넣지 않으면 처음부터',
    })
    after?: string | null,
    @Args('language', { type: () => Language, ...LANGUAGE_OPTIONS })
    language?: Language | null,
  ): Promise<MyCommentPage> {
    return this.commentsService.listMine(user.id, parseAfter(after), language);
  }

  @Query(() => [CommentWithItem], {
    description:
      '메인에 보여줄 최근 댓글. 최신순이고, 너무 짧은 글과 같은 내용, 같은 아이템의 댓글은 뺀다.',
  })
  async recentComments(
    @Context('req') req: Request,
    @Args() args: RecentCommentsArgs,
  ): Promise<CommentWithItem[]> {
    return this.commentsService.listRecent(
      parseRecentCommentsArgs(args),
      await this.sessionService.findUserId(req),
    );
  }

  @Mutation(() => Comment, {
    description:
      '댓글과 별점을 쓴다. 아이템마다 하나만 쓸 수 있고, 시작하지 않은 축제에는 쓸 수 없다.',
  })
  @UseGuards(LoginGuard)
  createComment(
    @LoginUser() user: User,
    @Args() args: CreateCommentArgs,
  ): Promise<Comment> {
    return this.commentsService.create(user.id, parseCreateCommentArgs(args));
  }

  @Mutation(() => Comment, { description: '자신의 댓글을 고친다.' })
  @UseGuards(LoginGuard)
  updateComment(
    @LoginUser() user: User,
    @Args() args: UpdateCommentArgs,
  ): Promise<Comment> {
    return this.commentsService.update(user.id, parseUpdateCommentArgs(args));
  }

  @Mutation(() => Int, {
    description: '자신의 댓글을 지우고, 지운 댓글의 id를 돌려준다.',
  })
  @UseGuards(LoginGuard)
  deleteComment(
    @LoginUser() user: User,
    @Args('id', { type: () => Int }) id: number,
  ): Promise<number> {
    return this.commentsService.delete(user.id, id);
  }

  @Mutation(() => Likes, {
    description:
      '다른 회원의 댓글에 좋아요를 누르거나 취소한다. 같은 값을 여러 번 보내도 결과가 같다.',
  })
  @UseGuards(LoginGuard)
  setCommentLike(
    @LoginUser() user: User,
    @Args('commentId', { type: () => Int }) commentId: number,
    @Args('liked', { type: () => Boolean, description: '누른 뒤의 상태' })
    liked: boolean,
  ): Promise<Likes> {
    return this.commentsService.setLike(user.id, commentId, liked);
  }
}
