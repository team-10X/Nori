import { Inject } from '@nestjs/common';
import { Args, Int, Query, Resolver } from '@nestjs/graphql';
import { Language, LANGUAGE_OPTIONS } from '../common/language.js';
import { NearbyPlaces, NearbyPlaceType } from './nearby.model.js';
import { NearbyService } from './nearby.service.js';

@Resolver(() => NearbyPlaces)
export class NearbyResolver {
  constructor(
    @Inject(NearbyService) private readonly nearbyService: NearbyService,
  ) {}

  @Query(() => NearbyPlaces, { description: '아이템에서 5km 안의 근처 장소' })
  nearbyPlaces(
    @Args('itemId', { type: () => Int }) itemId: number,
    @Args('type', {
      type: () => NearbyPlaceType,
      nullable: true,
      description: '넣지 않으면 전체',
    })
    type?: NearbyPlaceType | null,
    @Args('language', { type: () => Language, ...LANGUAGE_OPTIONS })
    language?: Language | null,
  ): Promise<NearbyPlaces> {
    return this.nearbyService.listNearbyPlaces(itemId, type, language);
  }
}
