// 화면의 시·도 16곳. 주소 앞부분과 샘플 장소를 놓을 도심의 좌표다.
export const REGIONS = {
  '11': ['서울특별시 종로구', 'Jongno-gu, Seoul', 37.5729, 126.9794],
  '26': ['부산광역시 해운대구', 'Haeundae-gu, Busan', 35.1631, 129.1636],
  '27': ['대구광역시 중구', 'Jung-gu, Daegu', 35.8714, 128.6014],
  '28': ['인천광역시 연수구', 'Yeonsu-gu, Incheon', 37.41, 126.6783],
  '30': ['대전광역시 유성구', 'Yuseong-gu, Daejeon', 36.3622, 127.3561],
  '31': ['울산광역시 남구', 'Nam-gu, Ulsan', 35.5438, 129.33],
  '36110': [
    '세종특별자치시 한누리대로',
    'Hannuri-daero, Sejong',
    36.48,
    127.289,
  ],
  '41': ['경기도 수원시', 'Suwon-si, Gyeonggi-do', 37.2636, 127.0286],
  '51': [
    '강원특별자치도 강릉시',
    'Gangneung-si, Gangwon-do',
    37.7519,
    128.8761,
  ],
  '43': ['충청북도 청주시', 'Cheongju-si, Chungcheongbuk-do', 36.6424, 127.489],
  '44': ['충청남도 공주시', 'Gongju-si, Chungcheongnam-do', 36.4465, 127.119],
  '52': ['전북특별자치도 전주시', 'Jeonju-si, Jeonbuk-do', 35.8242, 127.148],
  '12': [
    '전남광주통합특별시 여수시',
    'Yeosu-si, Jeonnam-Gwangju',
    34.7604,
    127.6622,
  ],
  '47': ['경상북도 경주시', 'Gyeongju-si, Gyeongsangbuk-do', 35.8562, 129.2247],
  '48': [
    '경상남도 통영시',
    'Tongyeong-si, Gyeongsangnam-do',
    34.8544,
    128.4331,
  ],
  '50': ['제주특별자치도 제주시', 'Jeju-si, Jeju-do', 33.4996, 126.5312],
} as const satisfies Record<string, readonly [string, string, number, number]>;

export type RegionCode = keyof typeof REGIONS;
