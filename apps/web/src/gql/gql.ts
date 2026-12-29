/* eslint-disable */
import * as types from './graphql';
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "\n  query Me {\n    me {\n      id\n      name\n    }\n  }\n": typeof types.MeDocument,
    "\n  mutation LoginWithGoogleCode($code: String!, $redirectUri: String!) {\n    loginWithGoogleCode(code: $code, redirectUri: $redirectUri) {\n      id\n    }\n  }\n": typeof types.LoginWithGoogleCodeDocument,
    "\n  mutation Logout {\n    logout\n  }\n": typeof types.LogoutDocument,
    "\n  mutation UpdateMyName($name: String!) {\n    updateMyName(name: $name) {\n      id\n    }\n  }\n": typeof types.UpdateMyNameDocument,
    "\n  mutation DeleteMyAccount {\n    deleteMyAccount\n  }\n": typeof types.DeleteMyAccountDocument,
    "\n  query FestivalCalendar($month: String!, $language: Language!) {\n    festivalCalendar(month: $month, language: $language) {\n      ongoingCount\n      days {\n        date\n        count\n      }\n    }\n  }\n": typeof types.FestivalCalendarDocument,
    "\n  fragment CommentFields on Comment {\n    id\n    authorName\n    content\n    rating\n    createdAt\n    isEdited\n  }\n": typeof types.CommentFieldsFragmentDoc,
    "\n  fragment CommentWithLikes on Comment {\n    ...CommentFields\n    isLiked\n    likeCount\n  }\n": typeof types.CommentWithLikesFragmentDoc,
    "\n  fragment CommentWithItemFields on CommentWithItem {\n    id\n    authorName\n    content\n    rating\n    createdAt\n    isEdited\n    item {\n      id\n      type\n      name\n    }\n  }\n": typeof types.CommentWithItemFieldsFragmentDoc,
    "\n  query Comments($itemId: Int!, $after: String, $language: Language!) {\n    comments(itemId: $itemId, after: $after, language: $language) {\n      nextCursor\n      comments {\n        ...CommentWithLikes\n      }\n    }\n  }\n": typeof types.CommentsDocument,
    "\n  query MyComment($itemId: Int!, $language: Language!) {\n    myComment(itemId: $itemId, language: $language) {\n      ...CommentWithLikes\n    }\n  }\n": typeof types.MyCommentDocument,
    "\n  query MyComments($after: String, $language: Language!) {\n    myComments(after: $after, language: $language) {\n      totalCount\n      nextCursor\n      comments {\n        ...CommentWithItemFields\n      }\n    }\n  }\n": typeof types.MyCommentsDocument,
    "\n  query RecentComments($language: Language!) {\n    recentComments(language: $language) {\n      ...CommentWithItemFields\n    }\n  }\n": typeof types.RecentCommentsDocument,
    "\n  mutation CreateComment(\n    $itemId: Int!\n    $rating: Int!\n    $content: String!\n    $language: Language!\n  ) {\n    createComment(\n      itemId: $itemId\n      rating: $rating\n      content: $content\n      language: $language\n    ) {\n      id\n    }\n  }\n": typeof types.CreateCommentDocument,
    "\n  mutation UpdateComment($id: Int!, $rating: Int!, $content: String!) {\n    updateComment(id: $id, rating: $rating, content: $content) {\n      id\n    }\n  }\n": typeof types.UpdateCommentDocument,
    "\n  mutation DeleteComment($id: Int!) {\n    deleteComment(id: $id)\n  }\n": typeof types.DeleteCommentDocument,
    "\n  fragment ItemSummary on Item {\n    id\n    type\n    name\n    nameKo\n    region\n    regionCode\n    description\n    imageUrl\n    startDate\n    endDate\n    status\n  }\n": typeof types.ItemSummaryFragmentDoc,
    "\n  fragment ItemWithLikes on Item {\n    ...ItemSummary\n    isLiked\n    likeCount\n  }\n": typeof types.ItemWithLikesFragmentDoc,
    "\n  query Festivals(\n    $language: Language!\n    $search: String\n    $status: FestivalStatus\n    $regions: [String!]\n    $from: String\n    $to: String\n    $page: Int!\n    $pageSize: Int!\n  ) {\n    festivals(\n      language: $language\n      search: $search\n      status: $status\n      regions: $regions\n      from: $from\n      to: $to\n      page: $page\n      pageSize: $pageSize\n    ) {\n      totalCount\n      page\n      totalPages\n      items {\n        ...ItemWithLikes\n      }\n    }\n  }\n": typeof types.FestivalsDocument,
    "\n  query Attractions(\n    $language: Language!\n    $search: String\n    $regions: [String!]\n    $page: Int!\n    $pageSize: Int!\n  ) {\n    attractions(\n      language: $language\n      search: $search\n      regions: $regions\n      page: $page\n      pageSize: $pageSize\n    ) {\n      totalCount\n      page\n      totalPages\n      items {\n        ...ItemWithLikes\n      }\n    }\n  }\n": typeof types.AttractionsDocument,
    "\n  query LikedItems(\n    $type: ItemType!\n    $language: Language!\n    $page: Int!\n    $pageSize: Int!\n  ) {\n    likedItems(\n      type: $type\n      language: $language\n      page: $page\n      pageSize: $pageSize\n    ) {\n      totalCount\n      page\n      totalPages\n      items {\n        ...ItemWithLikes\n      }\n    }\n  }\n": typeof types.LikedItemsDocument,
    "\n  query Item($id: Int!, $language: Language!) {\n    item(id: $id, language: $language) {\n      ...ItemSummary\n    }\n  }\n": typeof types.ItemDocument,
    "\n  query ItemDetail($id: Int!, $language: Language!, $withOriginal: Boolean!) {\n    item(id: $id, language: $language) {\n      ...ItemWithLikes\n      address\n      homepageUrl\n      latitude\n      longitude\n      averageRating\n      commentCount\n      visitInfo {\n        label\n        text\n      }\n      photos {\n        url\n        copyright\n      }\n    }\n    original: item(id: $id, language: KO) @include(if: $withOriginal) {\n      description\n    }\n  }\n": typeof types.ItemDetailDocument,
    "\n  query FestivalRegionCounts(\n    $language: Language!\n    $search: String\n    $status: FestivalStatus\n    $from: String\n    $to: String\n  ) {\n    festivalRegionCounts(\n      language: $language\n      search: $search\n      status: $status\n      from: $from\n      to: $to\n    ) {\n      code\n      count\n    }\n  }\n": typeof types.FestivalRegionCountsDocument,
    "\n  query AttractionRegionCounts($language: Language!, $search: String) {\n    attractionRegionCounts(language: $language, search: $search) {\n      code\n      count\n    }\n  }\n": typeof types.AttractionRegionCountsDocument,
    "\n  query NearbyPlaces($itemId: Int!, $language: Language!) {\n    nearbyPlaces(itemId: $itemId, language: $language) {\n      places {\n        id\n        type\n        name\n        nameKo\n        imageUrl\n        distance\n      }\n    }\n  }\n": typeof types.NearbyPlacesDocument,
    "\n  query OngoingFestivalSpots(\n    $language: Language!\n    $page: Int!\n    $pageSize: Int!\n  ) {\n    festivals(\n      language: $language\n      status: ONGOING\n      page: $page\n      pageSize: $pageSize\n    ) {\n      totalPages\n      items {\n        id\n        name\n        regionCode\n        latitude\n        longitude\n      }\n    }\n  }\n": typeof types.OngoingFestivalSpotsDocument,
    "\n  query FestivalIds($language: Language!, $page: Int!, $pageSize: Int!) {\n    festivals(language: $language, page: $page, pageSize: $pageSize) {\n      totalPages\n      items {\n        id\n      }\n    }\n  }\n": typeof types.FestivalIdsDocument,
    "\n  query AttractionIds($language: Language!, $page: Int!, $pageSize: Int!) {\n    attractions(language: $language, page: $page, pageSize: $pageSize) {\n      totalPages\n      items {\n        id\n      }\n    }\n  }\n": typeof types.AttractionIdsDocument,
    "\n  mutation SetItemLike($itemId: Int!, $liked: Boolean!, $language: Language!) {\n    setItemLike(itemId: $itemId, liked: $liked, language: $language) {\n      isLiked\n      likeCount\n    }\n  }\n": typeof types.SetItemLikeDocument,
    "\n  mutation SetCommentLike($commentId: Int!, $liked: Boolean!) {\n    setCommentLike(commentId: $commentId, liked: $liked) {\n      isLiked\n      likeCount\n    }\n  }\n": typeof types.SetCommentLikeDocument,
};
const documents: Documents = {
    "\n  query Me {\n    me {\n      id\n      name\n    }\n  }\n": types.MeDocument,
    "\n  mutation LoginWithGoogleCode($code: String!, $redirectUri: String!) {\n    loginWithGoogleCode(code: $code, redirectUri: $redirectUri) {\n      id\n    }\n  }\n": types.LoginWithGoogleCodeDocument,
    "\n  mutation Logout {\n    logout\n  }\n": types.LogoutDocument,
    "\n  mutation UpdateMyName($name: String!) {\n    updateMyName(name: $name) {\n      id\n    }\n  }\n": types.UpdateMyNameDocument,
    "\n  mutation DeleteMyAccount {\n    deleteMyAccount\n  }\n": types.DeleteMyAccountDocument,
    "\n  query FestivalCalendar($month: String!, $language: Language!) {\n    festivalCalendar(month: $month, language: $language) {\n      ongoingCount\n      days {\n        date\n        count\n      }\n    }\n  }\n": types.FestivalCalendarDocument,
    "\n  fragment CommentFields on Comment {\n    id\n    authorName\n    content\n    rating\n    createdAt\n    isEdited\n  }\n": types.CommentFieldsFragmentDoc,
    "\n  fragment CommentWithLikes on Comment {\n    ...CommentFields\n    isLiked\n    likeCount\n  }\n": types.CommentWithLikesFragmentDoc,
    "\n  fragment CommentWithItemFields on CommentWithItem {\n    id\n    authorName\n    content\n    rating\n    createdAt\n    isEdited\n    item {\n      id\n      type\n      name\n    }\n  }\n": types.CommentWithItemFieldsFragmentDoc,
    "\n  query Comments($itemId: Int!, $after: String, $language: Language!) {\n    comments(itemId: $itemId, after: $after, language: $language) {\n      nextCursor\n      comments {\n        ...CommentWithLikes\n      }\n    }\n  }\n": types.CommentsDocument,
    "\n  query MyComment($itemId: Int!, $language: Language!) {\n    myComment(itemId: $itemId, language: $language) {\n      ...CommentWithLikes\n    }\n  }\n": types.MyCommentDocument,
    "\n  query MyComments($after: String, $language: Language!) {\n    myComments(after: $after, language: $language) {\n      totalCount\n      nextCursor\n      comments {\n        ...CommentWithItemFields\n      }\n    }\n  }\n": types.MyCommentsDocument,
    "\n  query RecentComments($language: Language!) {\n    recentComments(language: $language) {\n      ...CommentWithItemFields\n    }\n  }\n": types.RecentCommentsDocument,
    "\n  mutation CreateComment(\n    $itemId: Int!\n    $rating: Int!\n    $content: String!\n    $language: Language!\n  ) {\n    createComment(\n      itemId: $itemId\n      rating: $rating\n      content: $content\n      language: $language\n    ) {\n      id\n    }\n  }\n": types.CreateCommentDocument,
    "\n  mutation UpdateComment($id: Int!, $rating: Int!, $content: String!) {\n    updateComment(id: $id, rating: $rating, content: $content) {\n      id\n    }\n  }\n": types.UpdateCommentDocument,
    "\n  mutation DeleteComment($id: Int!) {\n    deleteComment(id: $id)\n  }\n": types.DeleteCommentDocument,
    "\n  fragment ItemSummary on Item {\n    id\n    type\n    name\n    nameKo\n    region\n    regionCode\n    description\n    imageUrl\n    startDate\n    endDate\n    status\n  }\n": types.ItemSummaryFragmentDoc,
    "\n  fragment ItemWithLikes on Item {\n    ...ItemSummary\n    isLiked\n    likeCount\n  }\n": types.ItemWithLikesFragmentDoc,
    "\n  query Festivals(\n    $language: Language!\n    $search: String\n    $status: FestivalStatus\n    $regions: [String!]\n    $from: String\n    $to: String\n    $page: Int!\n    $pageSize: Int!\n  ) {\n    festivals(\n      language: $language\n      search: $search\n      status: $status\n      regions: $regions\n      from: $from\n      to: $to\n      page: $page\n      pageSize: $pageSize\n    ) {\n      totalCount\n      page\n      totalPages\n      items {\n        ...ItemWithLikes\n      }\n    }\n  }\n": types.FestivalsDocument,
    "\n  query Attractions(\n    $language: Language!\n    $search: String\n    $regions: [String!]\n    $page: Int!\n    $pageSize: Int!\n  ) {\n    attractions(\n      language: $language\n      search: $search\n      regions: $regions\n      page: $page\n      pageSize: $pageSize\n    ) {\n      totalCount\n      page\n      totalPages\n      items {\n        ...ItemWithLikes\n      }\n    }\n  }\n": types.AttractionsDocument,
    "\n  query LikedItems(\n    $type: ItemType!\n    $language: Language!\n    $page: Int!\n    $pageSize: Int!\n  ) {\n    likedItems(\n      type: $type\n      language: $language\n      page: $page\n      pageSize: $pageSize\n    ) {\n      totalCount\n      page\n      totalPages\n      items {\n        ...ItemWithLikes\n      }\n    }\n  }\n": types.LikedItemsDocument,
    "\n  query Item($id: Int!, $language: Language!) {\n    item(id: $id, language: $language) {\n      ...ItemSummary\n    }\n  }\n": types.ItemDocument,
    "\n  query ItemDetail($id: Int!, $language: Language!, $withOriginal: Boolean!) {\n    item(id: $id, language: $language) {\n      ...ItemWithLikes\n      address\n      homepageUrl\n      latitude\n      longitude\n      averageRating\n      commentCount\n      visitInfo {\n        label\n        text\n      }\n      photos {\n        url\n        copyright\n      }\n    }\n    original: item(id: $id, language: KO) @include(if: $withOriginal) {\n      description\n    }\n  }\n": types.ItemDetailDocument,
    "\n  query FestivalRegionCounts(\n    $language: Language!\n    $search: String\n    $status: FestivalStatus\n    $from: String\n    $to: String\n  ) {\n    festivalRegionCounts(\n      language: $language\n      search: $search\n      status: $status\n      from: $from\n      to: $to\n    ) {\n      code\n      count\n    }\n  }\n": types.FestivalRegionCountsDocument,
    "\n  query AttractionRegionCounts($language: Language!, $search: String) {\n    attractionRegionCounts(language: $language, search: $search) {\n      code\n      count\n    }\n  }\n": types.AttractionRegionCountsDocument,
    "\n  query NearbyPlaces($itemId: Int!, $language: Language!) {\n    nearbyPlaces(itemId: $itemId, language: $language) {\n      places {\n        id\n        type\n        name\n        nameKo\n        imageUrl\n        distance\n      }\n    }\n  }\n": types.NearbyPlacesDocument,
    "\n  query OngoingFestivalSpots(\n    $language: Language!\n    $page: Int!\n    $pageSize: Int!\n  ) {\n    festivals(\n      language: $language\n      status: ONGOING\n      page: $page\n      pageSize: $pageSize\n    ) {\n      totalPages\n      items {\n        id\n        name\n        regionCode\n        latitude\n        longitude\n      }\n    }\n  }\n": types.OngoingFestivalSpotsDocument,
    "\n  query FestivalIds($language: Language!, $page: Int!, $pageSize: Int!) {\n    festivals(language: $language, page: $page, pageSize: $pageSize) {\n      totalPages\n      items {\n        id\n      }\n    }\n  }\n": types.FestivalIdsDocument,
    "\n  query AttractionIds($language: Language!, $page: Int!, $pageSize: Int!) {\n    attractions(language: $language, page: $page, pageSize: $pageSize) {\n      totalPages\n      items {\n        id\n      }\n    }\n  }\n": types.AttractionIdsDocument,
    "\n  mutation SetItemLike($itemId: Int!, $liked: Boolean!, $language: Language!) {\n    setItemLike(itemId: $itemId, liked: $liked, language: $language) {\n      isLiked\n      likeCount\n    }\n  }\n": types.SetItemLikeDocument,
    "\n  mutation SetCommentLike($commentId: Int!, $liked: Boolean!) {\n    setCommentLike(commentId: $commentId, liked: $liked) {\n      isLiked\n      likeCount\n    }\n  }\n": types.SetCommentLikeDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = graphql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function graphql(source: string): unknown;

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Me {\n    me {\n      id\n      name\n    }\n  }\n"): (typeof documents)["\n  query Me {\n    me {\n      id\n      name\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation LoginWithGoogleCode($code: String!, $redirectUri: String!) {\n    loginWithGoogleCode(code: $code, redirectUri: $redirectUri) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation LoginWithGoogleCode($code: String!, $redirectUri: String!) {\n    loginWithGoogleCode(code: $code, redirectUri: $redirectUri) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation Logout {\n    logout\n  }\n"): (typeof documents)["\n  mutation Logout {\n    logout\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateMyName($name: String!) {\n    updateMyName(name: $name) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateMyName($name: String!) {\n    updateMyName(name: $name) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteMyAccount {\n    deleteMyAccount\n  }\n"): (typeof documents)["\n  mutation DeleteMyAccount {\n    deleteMyAccount\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query FestivalCalendar($month: String!, $language: Language!) {\n    festivalCalendar(month: $month, language: $language) {\n      ongoingCount\n      days {\n        date\n        count\n      }\n    }\n  }\n"): (typeof documents)["\n  query FestivalCalendar($month: String!, $language: Language!) {\n    festivalCalendar(month: $month, language: $language) {\n      ongoingCount\n      days {\n        date\n        count\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment CommentFields on Comment {\n    id\n    authorName\n    content\n    rating\n    createdAt\n    isEdited\n  }\n"): (typeof documents)["\n  fragment CommentFields on Comment {\n    id\n    authorName\n    content\n    rating\n    createdAt\n    isEdited\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment CommentWithLikes on Comment {\n    ...CommentFields\n    isLiked\n    likeCount\n  }\n"): (typeof documents)["\n  fragment CommentWithLikes on Comment {\n    ...CommentFields\n    isLiked\n    likeCount\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment CommentWithItemFields on CommentWithItem {\n    id\n    authorName\n    content\n    rating\n    createdAt\n    isEdited\n    item {\n      id\n      type\n      name\n    }\n  }\n"): (typeof documents)["\n  fragment CommentWithItemFields on CommentWithItem {\n    id\n    authorName\n    content\n    rating\n    createdAt\n    isEdited\n    item {\n      id\n      type\n      name\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Comments($itemId: Int!, $after: String, $language: Language!) {\n    comments(itemId: $itemId, after: $after, language: $language) {\n      nextCursor\n      comments {\n        ...CommentWithLikes\n      }\n    }\n  }\n"): (typeof documents)["\n  query Comments($itemId: Int!, $after: String, $language: Language!) {\n    comments(itemId: $itemId, after: $after, language: $language) {\n      nextCursor\n      comments {\n        ...CommentWithLikes\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query MyComment($itemId: Int!, $language: Language!) {\n    myComment(itemId: $itemId, language: $language) {\n      ...CommentWithLikes\n    }\n  }\n"): (typeof documents)["\n  query MyComment($itemId: Int!, $language: Language!) {\n    myComment(itemId: $itemId, language: $language) {\n      ...CommentWithLikes\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query MyComments($after: String, $language: Language!) {\n    myComments(after: $after, language: $language) {\n      totalCount\n      nextCursor\n      comments {\n        ...CommentWithItemFields\n      }\n    }\n  }\n"): (typeof documents)["\n  query MyComments($after: String, $language: Language!) {\n    myComments(after: $after, language: $language) {\n      totalCount\n      nextCursor\n      comments {\n        ...CommentWithItemFields\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query RecentComments($language: Language!) {\n    recentComments(language: $language) {\n      ...CommentWithItemFields\n    }\n  }\n"): (typeof documents)["\n  query RecentComments($language: Language!) {\n    recentComments(language: $language) {\n      ...CommentWithItemFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateComment(\n    $itemId: Int!\n    $rating: Int!\n    $content: String!\n    $language: Language!\n  ) {\n    createComment(\n      itemId: $itemId\n      rating: $rating\n      content: $content\n      language: $language\n    ) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateComment(\n    $itemId: Int!\n    $rating: Int!\n    $content: String!\n    $language: Language!\n  ) {\n    createComment(\n      itemId: $itemId\n      rating: $rating\n      content: $content\n      language: $language\n    ) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateComment($id: Int!, $rating: Int!, $content: String!) {\n    updateComment(id: $id, rating: $rating, content: $content) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateComment($id: Int!, $rating: Int!, $content: String!) {\n    updateComment(id: $id, rating: $rating, content: $content) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteComment($id: Int!) {\n    deleteComment(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteComment($id: Int!) {\n    deleteComment(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment ItemSummary on Item {\n    id\n    type\n    name\n    nameKo\n    region\n    regionCode\n    description\n    imageUrl\n    startDate\n    endDate\n    status\n  }\n"): (typeof documents)["\n  fragment ItemSummary on Item {\n    id\n    type\n    name\n    nameKo\n    region\n    regionCode\n    description\n    imageUrl\n    startDate\n    endDate\n    status\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment ItemWithLikes on Item {\n    ...ItemSummary\n    isLiked\n    likeCount\n  }\n"): (typeof documents)["\n  fragment ItemWithLikes on Item {\n    ...ItemSummary\n    isLiked\n    likeCount\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Festivals(\n    $language: Language!\n    $search: String\n    $status: FestivalStatus\n    $regions: [String!]\n    $from: String\n    $to: String\n    $page: Int!\n    $pageSize: Int!\n  ) {\n    festivals(\n      language: $language\n      search: $search\n      status: $status\n      regions: $regions\n      from: $from\n      to: $to\n      page: $page\n      pageSize: $pageSize\n    ) {\n      totalCount\n      page\n      totalPages\n      items {\n        ...ItemWithLikes\n      }\n    }\n  }\n"): (typeof documents)["\n  query Festivals(\n    $language: Language!\n    $search: String\n    $status: FestivalStatus\n    $regions: [String!]\n    $from: String\n    $to: String\n    $page: Int!\n    $pageSize: Int!\n  ) {\n    festivals(\n      language: $language\n      search: $search\n      status: $status\n      regions: $regions\n      from: $from\n      to: $to\n      page: $page\n      pageSize: $pageSize\n    ) {\n      totalCount\n      page\n      totalPages\n      items {\n        ...ItemWithLikes\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Attractions(\n    $language: Language!\n    $search: String\n    $regions: [String!]\n    $page: Int!\n    $pageSize: Int!\n  ) {\n    attractions(\n      language: $language\n      search: $search\n      regions: $regions\n      page: $page\n      pageSize: $pageSize\n    ) {\n      totalCount\n      page\n      totalPages\n      items {\n        ...ItemWithLikes\n      }\n    }\n  }\n"): (typeof documents)["\n  query Attractions(\n    $language: Language!\n    $search: String\n    $regions: [String!]\n    $page: Int!\n    $pageSize: Int!\n  ) {\n    attractions(\n      language: $language\n      search: $search\n      regions: $regions\n      page: $page\n      pageSize: $pageSize\n    ) {\n      totalCount\n      page\n      totalPages\n      items {\n        ...ItemWithLikes\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query LikedItems(\n    $type: ItemType!\n    $language: Language!\n    $page: Int!\n    $pageSize: Int!\n  ) {\n    likedItems(\n      type: $type\n      language: $language\n      page: $page\n      pageSize: $pageSize\n    ) {\n      totalCount\n      page\n      totalPages\n      items {\n        ...ItemWithLikes\n      }\n    }\n  }\n"): (typeof documents)["\n  query LikedItems(\n    $type: ItemType!\n    $language: Language!\n    $page: Int!\n    $pageSize: Int!\n  ) {\n    likedItems(\n      type: $type\n      language: $language\n      page: $page\n      pageSize: $pageSize\n    ) {\n      totalCount\n      page\n      totalPages\n      items {\n        ...ItemWithLikes\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Item($id: Int!, $language: Language!) {\n    item(id: $id, language: $language) {\n      ...ItemSummary\n    }\n  }\n"): (typeof documents)["\n  query Item($id: Int!, $language: Language!) {\n    item(id: $id, language: $language) {\n      ...ItemSummary\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query ItemDetail($id: Int!, $language: Language!, $withOriginal: Boolean!) {\n    item(id: $id, language: $language) {\n      ...ItemWithLikes\n      address\n      homepageUrl\n      latitude\n      longitude\n      averageRating\n      commentCount\n      visitInfo {\n        label\n        text\n      }\n      photos {\n        url\n        copyright\n      }\n    }\n    original: item(id: $id, language: KO) @include(if: $withOriginal) {\n      description\n    }\n  }\n"): (typeof documents)["\n  query ItemDetail($id: Int!, $language: Language!, $withOriginal: Boolean!) {\n    item(id: $id, language: $language) {\n      ...ItemWithLikes\n      address\n      homepageUrl\n      latitude\n      longitude\n      averageRating\n      commentCount\n      visitInfo {\n        label\n        text\n      }\n      photos {\n        url\n        copyright\n      }\n    }\n    original: item(id: $id, language: KO) @include(if: $withOriginal) {\n      description\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query FestivalRegionCounts(\n    $language: Language!\n    $search: String\n    $status: FestivalStatus\n    $from: String\n    $to: String\n  ) {\n    festivalRegionCounts(\n      language: $language\n      search: $search\n      status: $status\n      from: $from\n      to: $to\n    ) {\n      code\n      count\n    }\n  }\n"): (typeof documents)["\n  query FestivalRegionCounts(\n    $language: Language!\n    $search: String\n    $status: FestivalStatus\n    $from: String\n    $to: String\n  ) {\n    festivalRegionCounts(\n      language: $language\n      search: $search\n      status: $status\n      from: $from\n      to: $to\n    ) {\n      code\n      count\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query AttractionRegionCounts($language: Language!, $search: String) {\n    attractionRegionCounts(language: $language, search: $search) {\n      code\n      count\n    }\n  }\n"): (typeof documents)["\n  query AttractionRegionCounts($language: Language!, $search: String) {\n    attractionRegionCounts(language: $language, search: $search) {\n      code\n      count\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query NearbyPlaces($itemId: Int!, $language: Language!) {\n    nearbyPlaces(itemId: $itemId, language: $language) {\n      places {\n        id\n        type\n        name\n        nameKo\n        imageUrl\n        distance\n      }\n    }\n  }\n"): (typeof documents)["\n  query NearbyPlaces($itemId: Int!, $language: Language!) {\n    nearbyPlaces(itemId: $itemId, language: $language) {\n      places {\n        id\n        type\n        name\n        nameKo\n        imageUrl\n        distance\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query OngoingFestivalSpots(\n    $language: Language!\n    $page: Int!\n    $pageSize: Int!\n  ) {\n    festivals(\n      language: $language\n      status: ONGOING\n      page: $page\n      pageSize: $pageSize\n    ) {\n      totalPages\n      items {\n        id\n        name\n        regionCode\n        latitude\n        longitude\n      }\n    }\n  }\n"): (typeof documents)["\n  query OngoingFestivalSpots(\n    $language: Language!\n    $page: Int!\n    $pageSize: Int!\n  ) {\n    festivals(\n      language: $language\n      status: ONGOING\n      page: $page\n      pageSize: $pageSize\n    ) {\n      totalPages\n      items {\n        id\n        name\n        regionCode\n        latitude\n        longitude\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query FestivalIds($language: Language!, $page: Int!, $pageSize: Int!) {\n    festivals(language: $language, page: $page, pageSize: $pageSize) {\n      totalPages\n      items {\n        id\n      }\n    }\n  }\n"): (typeof documents)["\n  query FestivalIds($language: Language!, $page: Int!, $pageSize: Int!) {\n    festivals(language: $language, page: $page, pageSize: $pageSize) {\n      totalPages\n      items {\n        id\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query AttractionIds($language: Language!, $page: Int!, $pageSize: Int!) {\n    attractions(language: $language, page: $page, pageSize: $pageSize) {\n      totalPages\n      items {\n        id\n      }\n    }\n  }\n"): (typeof documents)["\n  query AttractionIds($language: Language!, $page: Int!, $pageSize: Int!) {\n    attractions(language: $language, page: $page, pageSize: $pageSize) {\n      totalPages\n      items {\n        id\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SetItemLike($itemId: Int!, $liked: Boolean!, $language: Language!) {\n    setItemLike(itemId: $itemId, liked: $liked, language: $language) {\n      isLiked\n      likeCount\n    }\n  }\n"): (typeof documents)["\n  mutation SetItemLike($itemId: Int!, $liked: Boolean!, $language: Language!) {\n    setItemLike(itemId: $itemId, liked: $liked, language: $language) {\n      isLiked\n      likeCount\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SetCommentLike($commentId: Int!, $liked: Boolean!) {\n    setCommentLike(commentId: $commentId, liked: $liked) {\n      isLiked\n      likeCount\n    }\n  }\n"): (typeof documents)["\n  mutation SetCommentLike($commentId: Int!, $liked: Boolean!) {\n    setCommentLike(commentId: $commentId, liked: $liked) {\n      isLiked\n      likeCount\n    }\n  }\n"];

export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;