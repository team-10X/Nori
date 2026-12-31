import Link from 'next/link';
import type { CSSProperties } from 'react';
import { Glyph, type GlyphName } from '@/components/Glyph';
import { fetchContents } from '@/features/contents/api';
import { pickText } from '@/features/contents/format';
import { photosFirst } from '@/features/contents/mapper';
import type { LikableContent } from '@/interfaces/content';
import { contentPath } from '@/lib/content-path';
import { getT } from '@/lib/i18n/server';
import { Bowl, Lantern, Peak } from './Clay';
import { Mascot } from './Mascot';
import { Scene } from './Scene';
import { scatter } from './scatter';
import * as styles from './Flood.css';
import * as shared from './shared.css';

// 여행을 준비하며 찾게 되는 말들. 실제 장소 이름이 아니다.
const WORDS = [
  '벚꽃 명소',
  '야시장',
  '한옥 카페',
  '비 오는 날 갈 곳',
  '국밥 맛집',
  '바다 전망',
  '등불 축제',
  '막차 시간',
  '혼밥',
  '전통 시장',
  '예약 필요?',
  '포토 스팟',
  '영어 메뉴판',
  '단풍 산책길',
  '디저트',
  '근처 화장실',
  '아이와 함께',
  '야경',
];

// 실제 장소 사진 사이에 섞는 색 조각
const TILES: { glyph: GlyphName; back: string; ink: string }[] = [
  { glyph: 'lantern', back: '#e2473a', ink: '#ffe3b0' },
  { glyph: 'cup', back: '#ffffff', ink: '#7a4a2a' },
  { glyph: 'mountain', back: '#2f8f83', ink: '#dff5e6' },
  { glyph: 'skewer', back: '#ff9d5c', ink: '#6e1f14' },
  { glyph: 'hanok', back: '#3d5a9c', ink: '#f6f1dc' },
  { glyph: 'cake', back: '#ffc9cf', ink: '#a32c48' },
  { glyph: 'wave', back: '#8fd0e8', ink: '#1c4f7a' },
  { glyph: 'grill', back: '#5a2a3c', ink: '#ff9d84' },
  { glyph: 'tea', back: '#cfe3b4', ink: '#3b6034' },
];

type Piece =
  | { kind: 'photo'; text: string; imageUrl: string | null }
  | { kind: 'tile'; tile: (typeof TILES)[number] }
  | { kind: 'word'; text: string };

const PIECE_COUNT = 44;

const SPOTS = scatter(PIECE_COUNT);

const PICK_COUNT = 3;

const ART = { EVENT: Lantern, PLACE: Peak, FOOD: Bowl };

// 2. 검색 결과처럼 쏟아지던 것들을 노리가 거둬들이고 셋만 내민다.
export async function Flood() {
  const t = await getT();
  const load = (category: 'EVENT' | 'PLACE') =>
    fetchContents({
      category,
      lang: t.lang,
      status: category === 'EVENT' ? 'ONGOING' : undefined,
    })
      .then(({ items }) => photosFirst(items))
      // 목록을 못 받아도 이야기는 말 조각만으로 이어진다.
      .catch((): LikableContent[] => []);
  const [events, places] = await Promise.all([load('EVENT'), load('PLACE')]);

  // 축제, 여행지, 축제 순서. 되도록 사진이 겹치지 않게 고른다.
  const picks: LikableContent[] = [];
  for (const list of [events, places, events]) {
    const left = list.filter((item) => !picks.includes(item));
    const pick =
      left.find(
        ({ imageUrl }) => !picks.some((other) => other.imageUrl === imageUrl),
      ) ?? left[0];
    if (pick) picks.push(pick);
  }
  const photos = [...events, ...places].filter((item) => !picks.includes(item));
  // 넷 중 하나는 사진, 하나는 색 조각, 둘은 말
  const pieces = SPOTS.map((_, i): Piece => {
    const photo = i % 4 === 0 ? photos[i / 4] : undefined;
    if (photo) {
      return {
        kind: 'photo',
        text: pickText(photo.titleEn, photo.titleKo, t.lang) ?? photo.titleKo,
        imageUrl: photo.imageUrl,
      };
    }
    if (i % 4 === 2) {
      return { kind: 'tile', tile: TILES[((i - 2) / 4) % TILES.length]! };
    }
    return { kind: 'word', text: t(WORDS[(i >> 1) % WORDS.length]!) };
  });

  return (
    <Scene
      className={styles.scene}
      lateAt={0.7}
      aria-labelledby="landing-picks"
    >
      <div className={`${shared.stage} ${styles.stage}`} data-stage>
        <div className={styles.space} aria-hidden>
          {pieces.map((piece, i) => {
            const { x, y, tilt } = SPOTS[i]!;
            return (
              <span
                key={i}
                className={styles.piece[piece.kind]}
                style={
                  {
                    '--x': x,
                    '--y': y,
                    '--tilt': tilt,
                    // 가까운 조각일수록 빨리 다가와 깊이가 생긴다.
                    '--z': ((i * 5) % 7) * 90,
                    '--in': ((i * 7) % PIECE_COUNT) * 0.0036,
                    '--out': 0.47 + ((i * 11) % PIECE_COUNT) * 0.0025,
                    ...(piece.kind === 'tile' && {
                      background: piece.tile.back,
                      color: piece.tile.ink,
                      '--glyph-line': piece.tile.back,
                    }),
                  } as CSSProperties
                }
              >
                {piece.kind === 'photo' && piece.imageUrl && (
                  // oxlint-disable-next-line nextjs/no-img-element
                  <img
                    src={piece.imageUrl}
                    alt=""
                    className={styles.piecePhoto}
                  />
                )}
                {piece.kind === 'tile' ? (
                  <Glyph name={piece.tile.glyph} />
                ) : (
                  piece.text
                )}
              </span>
            );
          })}
        </div>

        <p className={`${shared.headline} ${styles.first}`}>
          {t('갈 곳은 정말 많은데')}
        </p>
        <p className={`${shared.headline} ${styles.second}`}>
          {t('하나씩 찾다 보면 여행 전에 지쳐요')}
        </p>

        <div className={styles.result}>
          <h2
            id="landing-picks"
            className={`${shared.headline} ${styles.title}`}
          >
            {t('찾는 일은 노리가 할게요')}
          </h2>
          {picks.length === PICK_COUNT && (
            <ul className={styles.picks}>
              {picks.map((item, i) => {
                const Art = ART[item.category];
                return (
                  <li
                    key={item.id}
                    className={styles.pick}
                    style={{ '--i': i - 1 } as CSSProperties}
                  >
                    <Link
                      href={contentPath(item.category, item.id)}
                      className={styles.pickLink}
                    >
                      {item.imageUrl ? (
                        // oxlint-disable-next-line nextjs/no-img-element
                        <img
                          src={item.imageUrl}
                          alt=""
                          className={styles.pickPhoto}
                        />
                      ) : (
                        <span
                          className={styles.pickArt}
                          data-category={item.category}
                        >
                          <Art />
                        </span>
                      )}
                      <span className={styles.pickKind}>
                        {item.category === 'EVENT' ? t('축제') : t('여행지')}
                      </span>
                      <strong className={styles.pickTitle}>
                        {pickText(item.titleEn, item.titleKo, t.lang)}
                      </strong>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className={styles.mascot}>
          <Mascot mood="happy" />
        </div>
      </div>
    </Scene>
  );
}
