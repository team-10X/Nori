import { FEATURES } from '@/constants/features';

const isUnder = (pathname: string, base: string) =>
  pathname === base || pathname.startsWith(`${base}/`);

// 지금 열려 있지 않은 주소. 개발용 화면은 운영에서, 맛집은 기능을 켜기 전까지 닫는다.
export function isClosedPath(
  pathname: string,
  {
    isProduction,
    food = FEATURES.food,
  }: { isProduction: boolean; food?: boolean },
): boolean {
  return (
    (isProduction && isUnder(pathname, '/dev')) ||
    (!food && isUnder(pathname, '/food'))
  );
}
