import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ContentCard } from '@/components/ContentCard';
import { FEATURES } from '@/constants/features';
import { fetchMe } from '@/features/auth/api';
import { firstLetter } from '@/features/auth/rules';
import { fetchMyComments } from '@/features/comments/api';
import {
  fetchContents,
  fetchLikedContents,
  MAX_PAGE_SIZE,
} from '@/features/contents/api';
import { fetchMyStamps } from '@/features/stamps/api';
import { StampBoard } from '@/features/stamps/StampBoard';
import type { ContentPage, LikableContent } from '@/interfaces/content';
import type { Lang } from '@/lib/i18n/core';
import { getT } from '@/lib/i18n/server';
import { DeleteAccount } from './DeleteAccount';
import { MyCommentList } from './MyCommentList';
import { ProfileName } from './ProfileName';
import { savedTotal } from './saved-page';
import { SavedSection } from './SavedSection';
import { Schedule } from './Schedule';
import { SidebarMenu } from './SidebarMenu';
import * as styles from './MyPage.css';

// 내 일정에 보여 줄 가장 많은 쪽 수. 최근에 하트를 누른 240개까지다.
const MAX_SCHEDULE_PAGES = 10;

// 내 일정에는 하트를 누른 축제가 모두 필요하다. 이미 받은 첫 쪽 뒤의 것을 마저 받는다.
async function fetchAllLikedFestivals(
  first: ContentPage | null,
  lang: Lang,
): Promise<LikableContent[] | null> {
  if (!first) return null;
  const pageCount = Math.min(
    Math.ceil(first.totalCount / MAX_PAGE_SIZE),
    MAX_SCHEDULE_PAGES,
  );
  try {
    const rest = await Promise.all(
      Array.from({ length: Math.max(pageCount - 1, 0) }, (_, i) =>
        fetchLikedContents('EVENT', lang, i + 2),
      ),
    );
    return [first, ...rest].flatMap(({ items }) => items);
  } catch {
    return null;
  }
}

// 마이페이지: 왼쪽에 프로필·메뉴, 오른쪽에 카드형 칸(활동 요약, 저장한 곳, 추천 축제, 내 댓글, 여행지 안내).
// 로그인한 회원만 볼 수 있다.
export async function MyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = await getT();
  // 회원 조회에 실패하면 예외를 그대로 던져 오류 화면(다시 시도 버튼)이 뜨게 한다. 로그인 화면으로 보내지 않는다.
  const me = await fetchMe();
  if (!me) redirect('/login?returnTo=%2Fmypage');

  const [comments, savedFestivals, savedPlaces, festivals, stamps] =
    await Promise.all([
      fetchMyComments(t.lang).catch(() => null),
      fetchLikedContents('EVENT', t.lang).catch(() => null),
      fetchLikedContents('PLACE', t.lang).catch(() => null),
      fetchContents({
        category: 'EVENT',
        status: 'ONGOING',
        lang: t.lang,
        pageSize: 4,
      }).catch(() => null),
      FEATURES.stamps ? fetchMyStamps().catch(() => null) : null,
    ]);
  // 왼쪽 메뉴의 "내 일정"(?tab=schedule), "내 도장"(?tab=stamps)이면 오른쪽에 그 화면만 보여 준다.
  const rawTab = (await searchParams).tab;
  const tab =
    rawTab === 'schedule' || (rawTab === 'stamps' && FEATURES.stamps)
      ? rawTab
      : 'activity';
  const commentCount = comments?.totalCount ?? null;
  const recommended = festivals?.items ?? [];

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <div className={`${styles.sideCard} ${styles.profile}`}>
          <span className={styles.avatar} aria-hidden="true">
            {firstLetter(me.displayName)}
          </span>
          <ProfileName name={me.displayName} />
        </div>
        <SidebarMenu
          savedCount={savedTotal(savedFestivals, savedPlaces)}
          commentCount={commentCount}
          stampCount={stamps?.length ?? 0}
          tab={tab}
        />
        <Link href="/events" className={styles.banner}>
          <strong>{t('오늘 뭐 하지?')}</strong>
          <span>{t('진행 중인 축제 보기 ›')}</span>
        </Link>
      </aside>

      <div className={styles.main}>
        {tab === 'schedule' ? (
          <Schedule
            items={await fetchAllLikedFestivals(savedFestivals, t.lang)}
            totalCount={savedFestivals?.totalCount ?? 0}
          />
        ) : tab === 'stamps' ? (
          <StampBoard />
        ) : (
          <>
            <SavedSection
              festivals={savedFestivals}
              places={savedPlaces}
              pageSize={MAX_PAGE_SIZE}
              commentCount={commentCount}
            />

            {recommended.length > 0 && (
              <section className={styles.card} aria-labelledby="recommended">
                <h2 id="recommended" className={styles.cardTitle}>
                  {t('추천 축제')}
                </h2>
                <ul className={styles.grid}>
                  {recommended.map((item) => (
                    <li key={item.id}>
                      <ContentCard item={item} />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section
              id="comments"
              className={styles.card}
              aria-labelledby="comments-title"
            >
              <h2 id="comments-title" className={styles.cardTitle}>
                {t('내 댓글')}
              </h2>
              {!comments ? (
                <p className={styles.empty} role="alert">
                  {t('댓글을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.')}
                </p>
              ) : comments.comments.length === 0 ? (
                <p className={styles.empty}>
                  {t('아직 남긴 댓글이 없습니다.')}
                </p>
              ) : (
                <MyCommentList key={t.lang} firstPage={comments} />
              )}
            </section>

            <section className={styles.card} aria-labelledby="explore">
              <h2 id="explore" className={styles.cardTitle}>
                {t('여행지 둘러보기')}
              </h2>
              <p className={styles.sub}>
                {t('언제든 떠날 수 있는 전국의 여행지를 찾아보세요.')}
              </p>
              <div className={styles.cardFoot}>
                <Link href="/places" className={styles.outlineButton}>
                  {t('여행지 보기')}
                </Link>
              </div>
            </section>
          </>
        )}
        <DeleteAccount />
      </div>
    </div>
  );
}
