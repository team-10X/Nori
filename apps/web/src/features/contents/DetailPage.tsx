import { CATEGORY_NOUN, contentPath, LIST_PATH } from '@/lib/content-path';
import { notFound } from 'next/navigation';
import { Fragment, Suspense } from 'react';
import { RatingSummary } from '@/components/Rating';
import { FEATURES } from '@/constants/features';
import type { ContentCategory } from '@/interfaces/content';
import { CommentSection } from '@/features/comments/CommentSection';
import { getT } from '@/lib/i18n/server';
import { fetchContentDetail } from './api';
import {
  STATUS_LABEL,
  formatDateRange,
  pickRegionShort,
  pickText,
} from './format';
import { badge } from '@/components/ui.css';
import { BackButton } from './BackButton';
import { ImageGallery } from './ImageGallery';
import { ShareActions } from './ShareActions';
import { LocationMap } from './LocationMap';
import { isKoreanCoordinate } from './map-url';
import { NearbyPlaces } from './NearbyPlaces';
import { WeatherForecast } from './WeatherForecast';
import { StampSlot } from '@/features/stamps/StampSlot';
import * as styles from './DetailPage.css';

type Props = {
  category: ContentCategory;
  params: Promise<{ id: string }>;
};

export async function DetailPage(props: Props) {
  const t = await getT();
  return (
    <main className={styles.page}>
      <Suspense
        fallback={<p className={styles.missing}>{t('불러오는 중…')}</p>}
      >
        <DetailContent {...props} />
      </Suspense>
    </main>
  );
}

// 링크에 보여 줄 짧은 이름: "www." 뗀 도메인
function websiteLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

async function DetailContent({ category, params }: Props) {
  const t = await getT();
  const { id: rawId } = await params;
  if (!/^\d{1,9}$/.test(rawId)) notFound();

  // 조회에 실패하면 예외를 그대로 던져 오류 화면(app/error.tsx, 다시 시도 버튼)이 뜨게 한다.
  const content = await fetchContentDetail(Number(rawId), t.lang);
  // 없는 ID, 비공개 콘텐츠, 고른 언어로 볼 수 없는 콘텐츠, 다른 카테고리의 ID는 모두 404로 처리한다.
  if (!content || content.category !== category) notFound();

  const title = pickText(content.titleEn, content.titleKo, t.lang) ?? '';
  // 영어 화면에서는 현지에서 찾기 쉽게 국문 이름을 함께 보여 준다.
  const subtitle = t.lang === 'en' && content.titleEn ? content.titleKo : null;
  const { overview, overviewOriginal, address, visitInfo } = content;
  const region = pickRegionShort(content.regionEn, content.regionKo, t.lang);
  const dates = formatDateRange(content.startDate, content.endDate);

  return (
    <>
      <div className={styles.layout}>
        <div className={styles.media}>
          <BackButton
            listPath={LIST_PATH[category]}
            label={
              category === 'EVENT'
                ? t('축제 목록으로')
                : t(`${CATEGORY_NOUN[category]} 목록으로`)
            }
          />
          <ImageGallery images={content.photos} title={title} />
        </div>

        <div className={styles.side}>
          <div className={styles.head}>
            {/* 상태 뱃지(왼쪽)와 공유·하트 버튼(오른쪽 끝) */}
            <div className={styles.topRow}>
              {content.status && (
                <span className={badge[content.status]}>
                  {t(STATUS_LABEL[content.status])}
                </span>
              )}
              <ShareActions
                contentId={content.id}
                title={title}
                likes={content.likes}
                path={contentPath(category, content.id)}
              />
            </div>
            <h1 className={styles.title}>{title}</h1>
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
            <RatingSummary
              average={content.averageRating}
              count={content.commentCount}
            />
          </div>

          <dl
            className={`${styles.info} ${visitInfo.length > 0 ? '' : styles.infoNoNote}`}
          >
            {dates && (
              <>
                <dt className={styles.label}>{t('기간')}</dt>
                <dd className={styles.value}>{dates}</dd>
              </>
            )}
            {region && (
              <>
                <dt className={styles.label}>{t('지역')}</dt>
                <dd className={styles.value}>{region}</dd>
              </>
            )}
            {address && (
              <>
                <dt className={styles.label}>{t('주소')}</dt>
                <dd className={styles.value}>{address}</dd>
              </>
            )}
            {visitInfo.map(({ label, text }) => (
              <Fragment key={label}>
                <dt className={styles.label}>{label}</dt>
                <dd className={styles.valueText}>{text}</dd>
              </Fragment>
            ))}
            {content.homepage && (
              <>
                <dt className={styles.label}>{t('홈페이지')}</dt>
                <dd className={styles.value}>
                  <a
                    href={content.homepage}
                    className={styles.websiteLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {websiteLabel(content.homepage)}
                  </a>
                </dd>
              </>
            )}
          </dl>

          {visitInfo.length > 0 && (
            <p className={styles.note}>
              {t(
                '이용 시간이나 요금 같은 방문 정보는 달라질 수 있으니 방문 전에 확인해 주세요.',
              )}
            </p>
          )}
          {FEATURES.stamps && (
            <Suspense fallback={null}>
              <StampSlot
                contentId={content.id}
                category={content.category}
                status={content.status}
              />
            </Suspense>
          )}

          {overview && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>{t('소개')}</h2>
              <p className={styles.text}>{overview}</p>
              {/* 영문 설명에는 자동 번역한 것이 섞여 있어 안내하고, 국문 원문을 펼쳐 볼 수 있게 한다. */}
              {overviewOriginal && (
                <>
                  <p className={styles.translationNote}>
                    {t(
                      '한국어를 자동 번역한 설명에는 오류가 있을 수 있습니다.',
                    )}
                  </p>
                  <details className={styles.original}>
                    <summary className={styles.originalSummary}>
                      {t('원문 보기(한국어)')}
                    </summary>
                    <p className={`${styles.text} ${styles.originalText}`}>
                      {overviewOriginal}
                    </p>
                  </details>
                </>
              )}
            </section>
          )}
        </div>
      </div>

      {content.latitude !== null &&
        content.longitude !== null &&
        isKoreanCoordinate(content.latitude, content.longitude) && (
          // 구분선과 위 여백은 묶음에 둔다(날씨를 못 가져와도 선이 남게).
          <div className={styles.location}>
            <Suspense fallback={null}>
              <WeatherForecast
                latitude={content.latitude}
                longitude={content.longitude}
              />
            </Suspense>
            <LocationMap
              latitude={content.latitude}
              longitude={content.longitude}
              title={title}
            />
          </div>
        )}

      <Suspense fallback={null}>
        <NearbyPlaces contentId={content.id} />
      </Suspense>

      <div className={styles.comments}>
        <Suspense
          fallback={
            <p className={styles.missing}>{t('댓글을 불러오는 중…')}</p>
          }
        >
          <CommentSection
            contentId={content.id}
            total={content.commentCount}
            isUpcoming={content.status === 'UPCOMING'}
          />
        </Suspense>
      </div>
    </>
  );
}
