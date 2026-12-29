'use client';

import Link from 'next/link';
import { useRef, useState, type ReactNode } from 'react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { TextArea, TextField } from '@/components/Field';
import { PillTabPanel, PillTabs } from '@/components/PillTabs';
import { Popover } from '@/components/Popover';
import {
  RatingInput,
  RatingStars,
  RatingSummary,
  type Score,
} from '@/components/Rating';
import {
  SkeletonBlock,
  SkeletonCard,
  SkeletonText,
} from '@/components/Skeleton';
import { StateMessage } from '@/components/StateMessage';
import { useToast } from '@/components/Toast';
import {
  buttonDanger,
  buttonInk,
  buttonOutline,
  buttonPill,
  buttonPrimary,
  buttonSecondary,
} from '@/components/ui.css';
import { useT } from '@/lib/i18n/client';
import * as styles from './page.css';

const NEARBY = [
  '전체',
  '음식',
  '쇼핑',
  '숙박',
  '관광지',
  '문화',
  '레포츠',
] as const;
const NAME_LIMIT = 30;
const COMMENT_LIMIT = 1000;
const LONG_TEXT =
  '겨울 빛축제부터 새해 해맞이까지, 전국의 축제와 행사를 둘러보세요. 지역과 날짜로 골라 여행에 맞는 행사를 찾을 수 있습니다.';

function Section({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{name}</h2>
      {children}
    </section>
  );
}

function Case({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div>
      <p className={styles.caption}>{caption}</p>
      {children}
    </div>
  );
}

export function Gallery() {
  const t = useT();
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t('공통 부품')}</h1>
      <Buttons />
      <Dialogs />
      <StateMessages />
      <Popovers />
      <Ratings />
      <Fields />
      <Tabs />
      <Skeletons />
      <Toasts />
      <Section name="calendarLow · calendarMid · calendarHigh">
        <div className={styles.row}>
          <span className={styles.calendarDay.low}>2</span>
          <span className={styles.calendarDay.mid}>8</span>
          <span className={styles.calendarDay.high}>21</span>
        </div>
      </Section>
    </main>
  );
}

function Buttons() {
  const t = useT();
  const buttons = [
    [buttonPrimary, '행사 목록으로'],
    [buttonInk, '등록'],
    [buttonSecondary, '취소'],
    [buttonOutline, '자세히 보기'],
    [buttonDanger, '삭제'],
    [buttonPill, '다시 시도'],
  ] as const;
  return (
    <Section name="ui.css">
      <Case caption={t('기본')}>
        <div className={styles.row}>
          {buttons.map(([className, label]) => (
            <button key={label} type="button" className={className}>
              {t(label)}
            </button>
          ))}
        </div>
      </Case>
      <br />
      <Case caption={t('비활성')}>
        <div className={styles.row}>
          {buttons.map(([className, label]) => (
            <button key={label} type="button" className={className} disabled>
              {t(label)}
            </button>
          ))}
        </div>
      </Case>
    </Section>
  );
}

type DialogName = 'default' | 'danger' | 'failed' | 'account';

function Dialogs() {
  const t = useT();
  const toast = useToast();
  const [opened, setOpened] = useState<DialogName | null>(null);
  const [pending, setPending] = useState(false);
  const close = () => setOpened(null);

  // 서버에 다녀오는 시간을 흉내 낸다.
  const remove = () => {
    setPending(true);
    setTimeout(() => {
      setPending(false);
      close();
      toast(t('댓글을 삭제했습니다.'));
    }, 3000);
  };

  return (
    <Section name="ConfirmDialog">
      <div className={styles.row}>
        <button
          type="button"
          className={buttonPill}
          onClick={() => setOpened('default')}
        >
          {t('기본')}
        </button>
        <button
          type="button"
          className={buttonPill}
          onClick={() => setOpened('danger')}
        >
          {t('삭제')}
        </button>
        <button
          type="button"
          className={buttonPill}
          onClick={() => setOpened('failed')}
        >
          {t('실패한 상태')}
        </button>
        <button
          type="button"
          className={buttonPill}
          onClick={() => setOpened('account')}
        >
          {t('긴 글')}
        </button>
      </div>

      <ConfirmDialog
        open={opened === 'default'}
        title={t('저장하지 않고 나갈까요?')}
        confirmLabel={t('확인')}
        onConfirm={close}
        onClose={close}
      />
      <ConfirmDialog
        open={opened === 'danger' || opened === 'failed'}
        tone="danger"
        title={t('이 댓글을 삭제할까요?')}
        confirmLabel={pending ? t('삭제하는 중…') : t('삭제')}
        pending={pending}
        error={
          opened === 'failed' && !pending
            ? t('댓글을 삭제하지 못했습니다. 다시 시도해 주세요.')
            : null
        }
        onConfirm={remove}
        onClose={close}
      >
        {t('되돌릴 수 없습니다.')}
      </ConfirmDialog>
      <ConfirmDialog
        open={opened === 'account'}
        tone="danger"
        title={t('정말 탈퇴할까요?')}
        confirmLabel={t('탈퇴하기')}
        onConfirm={close}
        onClose={close}
      >
        <p>{t('탈퇴하면 아래 내용이 모두 지워지고 되돌릴 수 없습니다.')}</p>
        <ul>
          <li>{t('이름과 이메일')}</li>
          <li>{t('댓글과 별점')}</li>
          <li>{t('하트를 누른 축제와 여행지')}</li>
        </ul>
      </ConfirmDialog>
    </Section>
  );
}

function StateMessages() {
  const t = useT();
  const [pending, setPending] = useState(false);
  const retry = () => {
    setPending(true);
    setTimeout(() => setPending(false), 1500);
  };
  return (
    <Section name="StateMessage">
      <div className={styles.grid}>
        <Case caption={t('빈 상태')}>
          <StateMessage
            kind="empty"
            message={t('하트를 누르면 여기에 모입니다.')}
            action={{ label: t('행사 목록으로'), href: '/events' }}
          />
        </Case>
        <Case caption={t('오류')}>
          <StateMessage
            kind="error"
            message={t('불러오지 못했습니다. 잠시 후 다시 시도해 주세요.')}
            action={{
              label: pending ? t('불러오는 중…') : t('다시 시도'),
              onClick: retry,
              pending,
            }}
          />
        </Case>
      </div>
      <Case caption={t('화면')}>
        <StateMessage
          kind="error"
          size="page"
          title={t('문제가 발생했습니다')}
          message={t(
            '페이지를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.',
          )}
          action={{ label: t('다시 시도'), onClick: retry, pending }}
        />
      </Case>
    </Section>
  );
}

function Popovers() {
  const t = useT();
  const [opened, setOpened] = useState<string | null>(null);
  const close = () => setOpened(null);
  const popover = (label: string, align: 'start' | 'end') => (
    <Popover
      open={opened === label}
      onClose={close}
      align={align}
      trigger={
        <button
          type="button"
          className={buttonPill}
          aria-expanded={opened === label}
          onClick={() => setOpened(opened === label ? null : label)}
        >
          {label}
        </button>
      }
      action={
        <Link
          href="/login?returnTo=%2Fdev%2Fui"
          className={buttonInk}
          onClick={close}
        >
          {t('로그인')}
        </Link>
      }
    >
      {t(
        '저장하면 로그인한 모든 기기에서 볼 수 있습니다. 하트를 누르려면 로그인해 주세요.',
      )}
    </Popover>
  );
  return (
    <Section name="Popover">
      <div className={styles.spaceBetween}>
        {popover('start', 'start')}
        {popover('end', 'end')}
        {/* 오른쪽 끝에서 start로 맞추면 넘치므로 안쪽으로 밀린다(좁은 화면). */}
        {popover('start →', 'start')}
      </div>
    </Section>
  );
}

function Ratings() {
  const t = useT();
  const [value, setValue] = useState<Score | null>(null);
  const [checked, setChecked] = useState(false);
  const firstRef = useRef<HTMLInputElement>(null);
  const error = checked && value === null ? t('별점을 골라 주세요.') : null;
  const submit = () => {
    setChecked(true);
    if (value === null) firstRef.current?.focus();
  };
  return (
    <Section name="RatingInput · RatingStars · RatingSummary">
      <div className={styles.grid}>
        <Case caption={t('기본')}>
          <RatingInput
            ref={firstRef}
            label={t('별점')}
            value={value}
            onChange={setValue}
            error={error}
            required
          />
          <br />
          <div className={styles.row}>
            <button type="button" className={buttonInk} onClick={submit}>
              {t('등록')}
            </button>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => {
                setValue(null);
                setChecked(false);
              }}
            >
              {t('지우기')}
            </button>
          </div>
        </Case>
        <Case caption={t('비활성')}>
          <RatingInput
            label={t('별점')}
            value={3}
            onChange={setValue}
            disabled
          />
        </Case>
      </div>
      <br />
      <div className={styles.row}>
        <RatingStars value={5} />
        <RatingStars value={4} />
        <RatingStars value={1} />
      </div>
      <br />
      <div className={styles.row}>
        <RatingSummary average={4.3} count={12} />
        <RatingSummary average={5} count={1} />
        <RatingSummary average={3.86} count={1204} />
        <RatingSummary average={null} count={0} />
      </div>
    </Section>
  );
}

function Fields() {
  const t = useT();
  const [name, setName] = useState('');
  const [emptyName, setEmptyName] = useState('');
  const [comment, setComment] = useState('');
  const [longComment, setLongComment] = useState(() =>
    Array.from({ length: 16 }, () => t(LONG_TEXT)).join(' '),
  );
  return (
    <Section name="TextField · TextArea">
      <div className={styles.grid}>
        <Case caption={t('기본')}>
          <TextField
            label={t('이름#field')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            help={t('30자 이하로 입력해 주세요.')}
            limit={NAME_LIMIT}
            error={
              name.length > NAME_LIMIT ? t('30자 이하로 입력해 주세요.') : null
            }
          />
        </Case>
        <Case caption={t('오류')}>
          <TextField
            label={t('이름#field')}
            value={emptyName}
            onChange={(e) => setEmptyName(e.target.value)}
            error={emptyName.trim() ? null : t('이름을 입력해 주세요.')}
            limit={NAME_LIMIT}
          />
        </Case>
        <Case caption={t('기본')}>
          <TextArea
            label={t('댓글 작성')}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={t('팁을 나누거나 질문해 보세요…')}
            help={t('한 장소에 댓글은 하나만 남길 수 있습니다.')}
            limit={COMMENT_LIMIT}
          />
        </Case>
        <Case caption={t('긴 글')}>
          <TextArea
            label={t('댓글 작성')}
            value={longComment}
            onChange={(e) => setLongComment(e.target.value)}
            help={t('한 장소에 댓글은 하나만 남길 수 있습니다.')}
            error={
              longComment.length > COMMENT_LIMIT
                ? t('댓글은 1,000자 이하로 입력해 주세요.')
                : null
            }
            limit={COMMENT_LIMIT}
          />
        </Case>
        <Case caption={t('비활성')}>
          <TextField label={t('이름#field')} value="Nori" readOnly disabled />
        </Case>
      </div>
    </Section>
  );
}

function Tabs() {
  const t = useT();
  const [selected, setSelected] = useState<(typeof NEARBY)[number]>('전체');
  return (
    <Section name="PillTabs">
      <Case caption="onChange">
        <PillTabs
          id="nearby"
          label={t('주변 장소 종류')}
          selected={selected}
          tabs={NEARBY.map((key) => ({ key, label: t(key) }))}
          onChange={setSelected}
        />
        <PillTabPanel id="nearby" selected={selected}>
          <p className={styles.panel}>{t(selected)}</p>
        </PillTabPanel>
      </Case>
      <Case caption="href">
        <PillTabs
          label={t('주요 카테고리')}
          selected="events"
          tabs={[
            { key: 'events', label: t('축제'), href: '/dev/ui' },
            { key: 'places', label: t('여행지'), href: '/places' },
            { key: 'food', label: t('맛집'), href: '/food' },
          ]}
        />
      </Case>
    </Section>
  );
}

function Skeletons() {
  return (
    <Section name="SkeletonBlock · SkeletonText · SkeletonCard">
      <div className={styles.grid}>
        <div>
          <SkeletonBlock />
          <br />
          <SkeletonText />
        </div>
        <SkeletonCard />
      </div>
    </Section>
  );
}

function Toasts() {
  const t = useT();
  const toast = useToast();
  return (
    <Section name="useToast">
      <div className={styles.row}>
        <button
          type="button"
          className={buttonPill}
          onClick={() => toast(t('저장했습니다.'))}
        >
          {t('기본')}
        </button>
        <button
          type="button"
          className={buttonPill}
          onClick={() => toast(t(LONG_TEXT), { duration: 6000 })}
        >
          {t('긴 글')}
        </button>
      </div>
    </Section>
  );
}
