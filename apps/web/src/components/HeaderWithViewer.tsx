import { fetchMe } from '@/features/auth/api';
import { Header } from './Header';

// 현재 회원은 요청 시점 값이라 이 서버 컴포넌트가 읽어서 헤더(클라이언트)에 넘긴다.
export async function HeaderWithViewer() {
  // 조회에 실패해도 헤더는 보여 준다. 로그인 아이콘을 눌러도 세션이 살아 있으면 원래 화면으로 돌아온다.
  const me = await fetchMe().catch(() => null);
  return <Header me={me && { displayName: me.displayName }} />;
}
