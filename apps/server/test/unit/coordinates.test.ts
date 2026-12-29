import { koreanCoordinates } from '#src/places/coordinates.js';

describe('한국 안의 좌표', () => {
  test.each([
    ['경복궁', 37.5796, 126.977],
    ['마라도', 33.1175, 126.267],
    ['백령도', 37.9675, 124.6305],
    ['독도', 37.2411, 131.8644],
  ])('%s의 좌표는 그대로 돌려준다', (_, latitude, longitude) => {
    expect(koreanCoordinates(latitude, longitude)).toEqual({
      latitude,
      longitude,
    });
  });

  test.each([
    ['좌표가 없음', null, null],
    ['위도만 있음', 37.5, null],
    ['경도만 있음', null, 127],
    ['TourAPI의 잘못된 좌표', 19.6944770849, 117.9926027319],
    ['위도만 한국 밖', 32.9, 127],
    ['경도만 한국 밖', 37.5, 132.1],
  ])('%s: null이다', (_, latitude, longitude) => {
    expect(koreanCoordinates(latitude, longitude)).toBeNull();
  });
});
