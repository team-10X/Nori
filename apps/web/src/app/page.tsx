import { FirstTimeGuide } from '@/features/home/FirstTimeGuide';
import { Reviews } from '@/features/home/Reviews';
import { Landing } from '@/features/landing/Landing';

// 메인 페이지: 스크롤로 서비스를 보여 주는 랜딩 → 리뷰(최근 댓글) → 처음 한국에 왔다면(가이드).
// 배너·베스트·사진 띠·추천 지역은 목록을 줄이려고 뺐다. 코드는 features/home에 남아 있다.
export default function HomePage() {
  return (
    <>
      <Landing />
      <Reviews />
      <FirstTimeGuide />
    </>
  );
}
