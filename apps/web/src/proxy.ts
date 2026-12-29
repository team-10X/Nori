import { NextResponse, type NextRequest } from 'next/server';
import { isClosedPath } from '@/lib/closed-path';

// 화면은 조각조각 보내기 때문에, 그리는 도중에 notFound()를 불러도 상태 코드는 200이다.
// 처음부터 없는 주소로 넘겨서 404 화면과 404 상태 코드를 함께 돌려준다.
export function proxy(request: NextRequest) {
  const isProduction = process.env.NODE_ENV === 'production';
  return isClosedPath(request.nextUrl.pathname, { isProduction })
    ? NextResponse.rewrite(new URL('/closed', request.url))
    : NextResponse.next();
}

export const config = {
  matcher: ['/dev/:path*', '/food/:path*'],
};
