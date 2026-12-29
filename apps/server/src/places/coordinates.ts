type Coordinates = { latitude: number; longitude: number };

// 좌표가 없거나 한국 밖이면 null을 돌려준다.
// TourAPI의 좌표 가운데 남쪽 먼 바다를 가리키는 잘못된 값이 있다.
export function koreanCoordinates(
  latitude: number | null,
  longitude: number | null,
): Coordinates | null {
  if (latitude === null || longitude === null) return null;
  const isInKorea =
    latitude >= 33 && latitude <= 39 && longitude >= 124 && longitude <= 132;
  return isInKorea ? { latitude, longitude } : null;
}
