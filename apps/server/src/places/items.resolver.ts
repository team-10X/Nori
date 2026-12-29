import { Inject, UseGuards } from '@nestjs/common';
import {
  Args,
  Context,
  Int,
  Mutation,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import type { Request } from 'express';
import { LoginGuard, LoginUser } from '#guards';
import { SessionService } from '../auth/session.service.js';
import { Likes } from '../common/likes.model.js';
import { koreanDate } from '../common/korean-date.js';
import { Language, LANGUAGE_OPTIONS } from '../common/language.js';
import { User } from '../users/user.model.js';
import {
  FestivalCalendarArgs,
  parseFestivalCalendarArgs,
} from './calendar-args.js';
import { FestivalCalendar } from './festival-calendar.model.js';
import { itemFilters, regionCodeOf } from './item-labels.js';
import { Item, ItemFilters, ItemPage, ItemPhoto } from './item.model.js';
import { ItemsService } from './items.service.js';
import {
  AttractionRegionCountsArgs,
  AttractionsArgs,
  FestivalRegionCountsArgs,
  FestivalsArgs,
  LikedItemsArgs,
  parseAttractionRegionCountsArgs,
  parseAttractionsArgs,
  parseFestivalRegionCountsArgs,
  parseFestivalsArgs,
  parseLikedItemsArgs,
} from './list-args.js';
import { RegionCount } from './region-count.model.js';

@Resolver(() => Item)
export class ItemsResolver {
  constructor(
    @Inject(ItemsService) private readonly itemsService: ItemsService,
    @Inject(SessionService) private readonly sessionService: SessionService,
  ) {}

  @Query(() => ItemPage, {
    description: '축제. 진행 상태를 넣지 않으면 종료된 축제는 뺀다.',
  })
  async festivals(
    @Context('req') req: Request,
    @Args() args: FestivalsArgs,
  ): Promise<ItemPage> {
    return this.itemsService.listFestivals(
      parseFestivalsArgs(args),
      koreanDate(),
      await this.sessionService.findUserId(req),
    );
  }

  @Query(() => FestivalCalendar, {
    description: '한 달의 날짜마다 열리는 축제의 수',
  })
  festivalCalendar(
    @Args() args: FestivalCalendarArgs,
  ): Promise<FestivalCalendar> {
    // 검사하고 세는 사이에 날짜가 바뀌지 않게 한 번만 구한다.
    const today = koreanDate();
    return this.itemsService.getFestivalCalendar(
      parseFestivalCalendarArgs(args, today),
      today,
    );
  }

  @Query(() => [RegionCount], {
    description:
      '시·도마다 festivals의 건수. 지역이 아닌 조건은 festivals와 같다. 0인 시·도도 넣는다.',
  })
  festivalRegionCounts(
    @Args() args: FestivalRegionCountsArgs,
  ): Promise<RegionCount[]> {
    return this.itemsService.countFestivalsByRegion(
      parseFestivalRegionCountsArgs(args),
    );
  }

  @Query(() => ItemPage, { description: '관광지' })
  async attractions(
    @Context('req') req: Request,
    @Args() args: AttractionsArgs,
  ): Promise<ItemPage> {
    return this.itemsService.listAttractions(
      parseAttractionsArgs(args),
      koreanDate(),
      await this.sessionService.findUserId(req),
    );
  }

  @Query(() => [RegionCount], {
    description:
      '시·도마다 attractions의 건수. 지역이 아닌 조건은 attractions와 같다. 0인 시·도도 넣는다.',
  })
  attractionRegionCounts(
    @Args() args: AttractionRegionCountsArgs,
  ): Promise<RegionCount[]> {
    return this.itemsService.countAttractionsByRegion(
      parseAttractionRegionCountsArgs(args),
    );
  }

  @Query(() => ItemPage, {
    description:
      '로그인한 회원이 좋아요를 누른 아이템. 최근에 누른 순이고, 종료된 축제도 넣는다.',
  })
  @UseGuards(LoginGuard)
  likedItems(
    @LoginUser() user: User,
    @Args() args: LikedItemsArgs,
  ): Promise<ItemPage> {
    return this.itemsService.listLiked(user.id, parseLikedItemsArgs(args));
  }

  @Query(() => ItemFilters, { description: '목록의 조건에서 고를 항목' })
  itemFilters(
    @Args('language', { type: () => Language, ...LANGUAGE_OPTIONS })
    language?: Language | null,
  ): ItemFilters {
    return itemFilters(language);
  }

  @Query(() => Item, { description: '축제나 관광지 하나' })
  async item(
    @Context('req') req: Request,
    @Args('id', { type: () => Int }) id: number,
    @Args('language', { type: () => Language, ...LANGUAGE_OPTIONS })
    language?: Language | null,
  ): Promise<Item> {
    return this.itemsService.getItem(
      id,
      koreanDate(),
      await this.sessionService.findUserId(req),
      language,
    );
  }

  @ResolveField(() => String, {
    nullable: true,
    description: '시·도의 코드. region이 null이면 null',
  })
  regionCode(@Parent() { region }: Item): string | null {
    return regionCodeOf(region);
  }

  // 아이템마다 따로 읽으므로 상세에서만 요청한다.
  @ResolveField(() => [ItemPhoto], {
    description:
      '대표 사진과 추가 사진을 저작권과 함께. 대표 사진이 맨 앞이다. 상세 화면에서만 요청한다.',
  })
  photos(@Parent() { id }: Item): Promise<ItemPhoto[]> {
    return this.itemsService.listPhotos(id);
  }

  @Mutation(() => Likes, {
    description:
      '아이템에 좋아요를 누르거나 취소한다. 같은 값을 여러 번 보내도 결과가 같다.',
  })
  @UseGuards(LoginGuard)
  setItemLike(
    @LoginUser() user: User,
    @Args('itemId', { type: () => Int }) itemId: number,
    @Args('liked', { type: () => Boolean, description: '누른 뒤의 상태' })
    liked: boolean,
    @Args('language', { type: () => Language, ...LANGUAGE_OPTIONS })
    language?: Language | null,
  ): Promise<Likes> {
    return this.itemsService.setLike(user.id, itemId, liked, language);
  }
}
