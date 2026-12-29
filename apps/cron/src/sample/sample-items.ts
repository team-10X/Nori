import type { RegionCode } from './sample-regions.js';

// 화면에서 확인할 변형
export type Variant =
  // 영어 번역이 없다. 영어 화면에서는 숨고 한국어 화면에서는 보인다.
  | 'untranslated'
  | 'noPhoto'
  | 'hidden'
  // 주소, 설명, 방문 정보가 비어 있다.
  | 'blank'
  | 'longName'
  | 'manyPhotos';

type Names = readonly [
  region: RegionCode,
  nameKo: string,
  nameEn: string,
  topicKo: string,
  topicEn: string,
];

// 시작일과 종료일은 실행하는 날부터 센 날수다.
export type SampleFestival = readonly [
  ...Names,
  start: number,
  end: number,
  variant?: Variant,
];

export type SampleAttraction = readonly [
  ...Names,
  category: 'HS' | 'NA' | 'VE' | 'EX',
  variant?: Variant,
];

// 번호는 적은 순서대로 매긴다. 진행 중 14곳, 예정 16곳, 종료 9곳, 숨김 1곳이다.
// prettier-ignore
export const FESTIVALS: readonly SampleFestival[] = [
  ['11', '서울 겨울빛 축제', 'Seoul Winter Light Festival', '도심의 조명 거리를', 'illuminated downtown streets', -10, 20, 'manyPhotos'],
  ['26', '해운대 모래빛 축제', 'Haeundae Sand Light Festival', '해변의 모래 조형물을', 'sand sculptures on the beach', -5, 12],
  ['50', '제주 귤빛 마을 축제', 'Jeju Tangerine Village Festival', '귤 따기와 마을 장터를', 'tangerine picking and a village market', -6, 9],
  ['41', '수원 성곽 야행', 'Suwon Fortress Night Walk', '성곽을 따라 걷는 밤 산책을', 'a night walk along the fortress wall', -20, 45],
  ['51', '강릉 커피 향기 축제', 'Gangneung Coffee Aroma Festival', '동네 로스터리의 커피를', 'coffee from neighborhood roasters', -3, 4],
  ['52', '전주 골목 맛 축제', 'Jeonju Alley Food Festival', '골목 음식을', 'alley food', -7, 0],
  ['27', '대구 골목 음악제', 'Daegu Alley Music Festival', '거리 공연을', 'street performances', -4, 30, 'noPhoto'],
  ['12', '여수 밤바다 불꽃 마당', 'Yeosu Night Sea Fireworks', '바다 위 불꽃놀이를', 'fireworks over the sea', -8, 3],
  ['47', '경주 달빛 고분 산책', 'Gyeongju Moonlight Tomb Walk', '달빛 아래 옛 무덤길을', 'old tomb paths under the moon', -12, 6],
  ['44', '공주 군밤 축제', 'Gongju Roasted Chestnut Festival', '갓 구운 군밤을', 'freshly roasted chestnuts', -30, 60],
  ['43', '청주 책과 종이 축제', 'Cheongju Books and Paper Festival', '활자와 종이 공예를', 'printing type and paper craft', -15, 7, 'untranslated'],
  ['28', '송도 바람 연 축제', 'Songdo Wind and Kite Festival', '연날리기를', 'kite flying', -3, 15],
  ['48', '통영 굴 향토 축제', 'Tongyeong Oyster Harvest Festival', '제철 굴 요리를', 'seasonal oyster dishes', -5, 2],
  ['31', '울산 고래 이야기 축제 그리고 태화강을 따라 이어지는 겨울밤 빛 조형물 전시와 시민 합창 공연', 'Ulsan Whale Story Festival and Taehwa River Winter Night Light Sculpture Exhibition with Citizen Choir Performances', '고래 이야기와 빛 조형물을', 'whale stories and light sculptures', -14, 25, 'longName'],
  ['30', '대전 과학 놀이 한마당', 'Daejeon Science Play Fair', '체험형 과학 놀이를', 'hands-on science games', 1, 3],
  ['36110', '세종 호수 불빛 축제', 'Sejong Lake Lantern Festival', '호수의 등불을', 'lanterns on the lake', 2, 8],
  ['11', '북촌 한옥 차 축제', 'Bukchon Hanok Tea Festival', '한옥에서 마시는 차를', 'tea in traditional hanok houses', 4, 6],
  ['26', '광안리 새해 빛 축제', 'Gwangalli New Year Light Festival', '새해맞이 빛 공연을', 'a new year light show', 6, 12],
  ['51', '평창풍 눈꽃 마을 축제', 'Snow Blossom Village Festival', '눈 조각과 썰매를', 'snow carving and sledding', 9, 28, 'manyPhotos'],
  ['41', '가평풍 얼음낚시 축제', 'Frozen Lake Ice Fishing Festival', '얼음낚시를', 'ice fishing', 12, 20],
  ['50', '서귀포 겨울 동백 축제', 'Seogwipo Winter Camellia Festival', '동백꽃길을', 'camellia flower paths', 15, 40],
  ['47', '안동풍 탈놀이 겨울 마당', 'Winter Mask Dance Stage', '탈춤 공연을', 'mask dance performances', 18, 25, 'untranslated'],
  ['52', '전주 한지 공예 축제', 'Jeonju Hanji Craft Festival', '한지 공예를', 'hanji paper craft', 22, 24],
  ['44', '보령 겨울 바다 축제', 'Boryeong Winter Sea Festival', '겨울 바다 산책을', 'winter seaside walks', 28, 40, 'noPhoto'],
  ['43', '충주풍 사과 나눔 축제', 'Apple Sharing Festival', '사과 요리를', 'apple dishes', 33, 35],
  ['48', '진해풍 이른 봄꽃 축제', 'Early Spring Blossom Festival', '이른 봄꽃을', 'early spring blossoms', 38, 45],
  ['27', '대구 약령 향기 축제', 'Daegu Herb Market Aroma Festival', '약초 향 체험을', 'herbal aroma experiences', 45, 47, 'blank'],
  ['28', '인천 개항장 거리 축제', 'Incheon Open Port Street Festival', '근대 거리 공연을', 'performances on a historic street', 55, 70],
  ['12', '광양풍 매화 마을 축제', 'Plum Blossom Village Festival', '매화 마을 산책을', 'a plum blossom village walk', 75, 80],
  ['31', '울산 봄 정원 축제', 'Ulsan Spring Garden Festival', '강변 정원을', 'riverside gardens', 110, 115],
  ['11', '한강 가을 달빛 축제', 'Han River Autumn Moonlight Festival', '강변 야외 공연을', 'outdoor shows by the river', -40, -33],
  ['26', '부산 골목 영화 축제', 'Busan Alley Film Festival', '야외 영화 상영을', 'open-air film screenings', -12, -3],
  ['41', '파주풍 갈대 음악 축제', 'Silver Grass Music Festival', '갈대밭 음악회를', 'concerts in a silver grass field', -25, -18],
  ['51', '춘천풍 호수 마임 축제', 'Lakeside Mime Festival', '마임 공연을', 'mime performances', -55, -50, 'noPhoto'],
  ['50', '제주 억새 오름 축제', 'Jeju Silver Grass Hill Festival', '억새 오름길을', 'hill trails covered in silver grass', -70, -60],
  ['47', '포항풍 과메기 축제', 'Dried Herring Harvest Festival', '바닷바람에 말린 별미를', 'sea-wind dried delicacies', -95, -90],
  ['52', '김제풍 들녘 축제', 'Golden Field Festival', '가을 들녘 체험을', 'autumn field activities', -130, -120],
  ['44', '부여풍 연꽃 축제', 'Lotus Pond Festival', '연꽃 정원을', 'lotus gardens', -180, -170],
  ['36110', '세종 여름 물놀이 축제', 'Sejong Summer Water Festival', '물놀이를', 'water play', -240, -235],
  ['30', '숨김 처리한 시험 축제', 'Hidden Test Festival', '숨김 동작을', 'the hidden flag', -2, 10, 'hidden'],
];

// prettier-ignore
export const ATTRACTIONS: readonly SampleAttraction[] = [
  ['11', '종로 옛 궁담길', 'Jongno Old Palace Wall Path', '궁궐 담장을 따라 걷는 길을', 'a walk beside palace walls', 'HS', 'manyPhotos'],
  ['26', '해운대 솔숲 전망대', 'Haeundae Pine Grove Lookout', '솔숲과 바다 전망을', 'views over pines and sea', 'NA'],
  ['50', '제주 돌담 올레길', 'Jeju Stone Wall Trail', '돌담 마을길을', 'village lanes lined with stone walls', 'NA'],
  ['11', '북악 작은 미술 마당', 'Bugak Little Art Yard', '작은 야외 전시를', 'small outdoor exhibitions', 'VE'],
  ['11', '인사동풍 도장 공방 거리', 'Seal Carving Workshop Street', '도장 새기기 체험을', 'seal carving classes', 'EX'],
  ['26', '영도 등대 언덕', 'Yeongdo Lighthouse Hill', '등대와 항구 풍경을', 'a lighthouse and harbor scenery', 'NA'],
  ['26', '부산 피란길 기억 마당', 'Busan Refugee Road Memorial Yard', '근현대사 이야기를', 'stories from modern history', 'HS'],
  ['27', '대구 근대 골목 쉼터', 'Daegu Modern Alley Rest Stop', '근대 건축 골목을', 'alleys of early modern buildings', 'HS'],
  ['27', '팔공 자락 숲길', 'Palgong Foothill Forest Trail', '완만한 숲길을', 'a gentle forest trail', 'NA', 'noPhoto'],
  ['28', '월미 바람 산책로', 'Wolmi Breeze Promenade', '바닷가 산책로를', 'a seaside promenade', 'NA'],
  ['28', '개항장 창고 문화관 마당', 'Open Port Warehouse Courtyard', '옛 창고의 전시를', 'exhibits in old warehouses', 'VE'],
  ['30', '유성 족욕 정원', 'Yuseong Foot Bath Garden', '야외 족욕을', 'an open-air foot bath', 'EX'],
  ['30', '갑천 억새 둔치', 'Gapcheon Reed Riverside', '강가 억새밭을', 'reed fields along the stream', 'NA'],
  ['31', '태화 대나무 쉼길', 'Taehwa Bamboo Path', '대나무 숲길을', 'a path through bamboo', 'NA'],
  ['31', '장생포풍 고래 이야기 골목', 'Whale Story Alley', '벽화 골목을', 'an alley of murals', 'VE'],
  ['36110', '세종 옥상 하늘 정원', 'Sejong Rooftop Sky Garden', '옥상 정원 산책을', 'a rooftop garden walk', 'NA'],
  ['41', '수원 화성길 쉼터', 'Suwon Fortress Road Shelter', '성곽 옆 쉼터를', 'a rest spot by the fortress', 'HS'],
  ['41', '행궁 앞 활쏘기 마당', 'Palace Gate Archery Yard', '전통 활쏘기를', 'traditional archery', 'EX'],
  ['41', '광교풍 호수 둘레길', 'Lakeside Loop Trail', '호수 둘레길을', 'a loop around the lake', 'NA'],
  ['51', '경포풍 솔향 해변길', 'Pine Scent Beach Road', '해변 솔숲길을', 'a pine road along the beach', 'NA'],
  ['51', '오죽 마을 옛집', 'Black Bamboo Village Old House', '옛집과 정원을', 'an old house and garden', 'HS'],
  ['43', '청주 인쇄 골목', 'Cheongju Printing Alley', '활판 인쇄 체험을', 'letterpress printing', 'EX'],
  ['43', '상당풍 산성 둘레길', 'Hilltop Fortress Loop', '산성 둘레길을', 'a loop along mountain walls', 'HS'],
  ['44', '공산 성벽 노을길', 'Gongsan Rampart Sunset Path', '성벽 위 노을을', 'sunsets from the rampart', 'HS'],
  ['44', '금강 물빛 쉼터', 'Geumgang Waterside Rest Area', '강변 풍경을', 'river scenery', 'NA', 'untranslated'],
  ['52', '전주 한옥 골목 마루', 'Jeonju Hanok Alley Porch', '한옥 골목을', 'lanes of hanok houses', 'HS'],
  ['52', '부채 만들기 공방 마당', 'Folding Fan Workshop Yard', '부채 만들기를', 'fan making', 'EX'],
  ['12', '여수 돌산 노을 언덕', 'Yeosu Dolsan Sunset Hill', '다도해 노을을', 'sunsets over the islands', 'NA'],
  ['12', '섬마을 작은 갤러리', 'Island Village Little Gallery', '주민 작품 전시를', 'art made by residents', 'VE', 'untranslated'],
  ['47', '경주 첨성 들판길', 'Gyeongju Observatory Field Path', '유적 사이 들판길을', 'fields between ancient sites', 'HS'],
  ['47', '신라 기와 체험장', 'Silla Roof Tile Studio', '기와 무늬 찍기를', 'roof tile pattern printing', 'EX', 'noPhoto'],
  ['48', '동피랑풍 벽화 언덕', 'Mural Hill Village', '언덕 위 벽화를', 'murals on a hillside', 'VE'],
  ['48', '통영 케이블 전망 쉼터', 'Tongyeong Ropeway Lookout', '섬이 보이는 전망을', 'a view of the islands', 'NA'],
  ['50', '성산풍 일출 들판', 'Sunrise Meadow', '일출 풍경을', 'sunrise views', 'NA'],
  ['50', '제주 해녀 이야기 마당', 'Jeju Haenyeo Story Yard', '해녀 생활 이야기를', 'stories of women divers', 'VE'],
  ['11', '서울 성곽 낙산 구간의 해 질 무렵 풍경이 아름다운 긴 언덕길과 작은 마을 쉼터', 'Naksan Section of the Seoul City Wall Long Hillside Path with Beautiful Dusk Scenery and a Small Village Rest Area', '성곽과 마을 풍경을', 'views of the wall and village', 'HS', 'longName'],
  ['28', '강화풍 갯벌 체험 마당', 'Tidal Flat Experience Yard', '갯벌 체험을', 'tidal flat activities', 'EX', 'untranslated'],
  ['51', '정선풍 산골 장터길', 'Mountain Market Road', '산골 장터를', 'a mountain village market', 'VE', 'noPhoto'],
  ['43', '이름만 있는 시험 관광지', 'Name Only Test Attraction', '빈 항목을', 'empty fields', 'NA', 'blank'],
  ['26', '숨김 처리한 시험 관광지', 'Hidden Test Attraction', '숨김 동작을', 'the hidden flag', 'NA', 'hidden'],
];
