'use client';

import { useRouter } from 'next/navigation';
import { startTransition, useEffect, useState, useTransition } from 'react';
import { useToast } from '@/components/Toast';
import { LoginLink } from '@/features/auth/LoginLink';
import {
  button as moreButton,
  footer as moreFooter,
} from '@/features/contents/ContentList.css';
import { moreArrow } from '@/features/contents/FilterLayout.css';
import type { CommentPage, LikableComment } from '@/interfaces/comment';
import type { Result } from '@/interfaces/result';
import { errorMessage, noResponse, type ErrorCode } from '@/lib/api-error';
import { useT } from '@/lib/i18n/client';
import {
  editComment,
  loadMoreComments,
  removeComment,
  submitComment,
} from './actions';
import { CommentCard } from './CommentCard';
import { CommentForm, type SaveFailure } from './CommentForm';
import { clearDraft, storeDraft, takeDraft } from './draft-storage';
import { MyComment } from './MyComment';
import type { CommentDraft, CommentInput } from './rules';
import { useMoreComments } from './use-more-comments';
import * as styles from './CommentSection.css';

const EMPTY_DRAFT: CommentDraft = { rating: null, content: '' };

type Props = {
  contentId: number;
  total: number;
  // 다른 사람의 댓글 첫 쪽
  firstPage: CommentPage;
  myComment: LikableComment | null;
  // 로그인한 회원의 번호. 비회원이면 null
  viewerId: number | null;
  // 아직 시작하지 않은 축제에는 댓글을 쓸 수 없다.
  isUpcoming: boolean;
};

// 댓글 목록과 쓰는 칸. 저장하거나 지우면 화면을 다시 받아 평균 별점과 개수까지 맞춘다.
export function CommentList({
  contentId,
  total,
  firstPage,
  myComment,
  viewerId,
  isUpcoming,
}: Props) {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const more = useMoreComments(firstPage, (after) =>
    loadMoreComments(contentId, after, t.lang),
  );
  const [editing, setEditing] = useState(false);
  // 저장하지 못한 글. 그사이 내 댓글이 생기거나 사라져 쓰던 칸이 없어져도 다음 칸에서 이어 쓴다.
  const [draft, setDraft] = useState<CommentDraft | null>(null);
  const [failure, setFailure] = useState<SaveFailure | null>(null);
  const [removeFailure, setRemoveFailure] = useState<ErrorCode | null>(null);
  const [saving, startSaving] = useTransition();

  // 로그인이 풀려 남겨 둔 글이 있으면 다시 로그인하고 돌아왔을 때 이어 쓴다.
  // 브라우저에만 있는 값이라 화면이 뜬 뒤에 읽는다.
  const isEditable = myComment !== null;
  useEffect(() => {
    if (viewerId === null) return;
    const stored = takeDraft(contentId, viewerId);
    if (!stored) return;
    // oxlint-disable-next-line react/set-state-in-effect -- 서버가 그린 화면과 같은 모습으로 시작한 뒤 한 번만 채운다.
    setDraft(stored.draft);
    setEditing(stored.editing && isEditable);
  }, [contentId, viewerId, isEditable]);

  const keepDraft = (next: CommentDraft, wasEditing: boolean) => {
    if (viewerId === null) return;
    storeDraft(contentId, { viewerId, editing: wasEditing, draft: next });
  };

  // 새 화면과 함께 바꾼다. 먼저 칸을 닫으면 고치기 전 글이 잠깐 보인다.
  const refresh = (nextDraft: CommentDraft | null) =>
    startTransition(() => {
      setDraft(nextDraft);
      setEditing(false);
      router.refresh();
    });

  const save = (
    input: CommentInput,
    task: SaveFailure['task'],
    send: (input: CommentInput) => Promise<Result<void>>,
  ) => {
    setFailure(null);
    startSaving(async () => {
      const result = await send(input).catch(noResponse);
      if (result.ok) {
        clearDraft(contentId);
        toast(t('저장했습니다.'));
        return refresh(null);
      }
      const { code } = result;
      setFailure({ code, task });
      // 이미 쓴 댓글이 있거나 고치던 댓글이 사라졌으면 지금 상태를 다시 받는다.
      if (
        code === 'CONFLICT' ||
        (code === 'NOT_FOUND' && task === 'changeComment')
      ) {
        refresh(input);
      }
    });
  };

  const remove = (id: number) => {
    setRemoveFailure(null);
    startSaving(async () => {
      const result = await removeComment(id).catch(noResponse);
      // 다른 곳에서 이미 지웠으면 지운 것과 같다.
      if (!result.ok && result.code !== 'NOT_FOUND') {
        return setRemoveFailure(result.code);
      }
      toast(t('댓글을 삭제했습니다.'));
      refresh(null);
    });
  };
  return (
    <>
      <h2 className={styles.title}>{t('댓글 ({n})', { n: total })}</h2>

      {!myComment && more.comments.length === 0 ? (
        <p className={styles.empty}>{t('아직 댓글이 없습니다.')}</p>
      ) : (
        <ul className={styles.list}>
          {myComment && (
            <MyComment
              comment={myComment}
              draft={draft}
              pending={saving}
              failure={failure}
              removeFailure={removeFailure}
              editing={editing}
              onEdit={(next) => {
                setFailure(null);
                setEditing(next);
                if (next) return;
                setDraft(null);
                clearDraft(contentId);
              }}
              onSave={(input) =>
                save(input, 'changeComment', (value) =>
                  editComment(myComment.id, value),
                )
              }
              onLoggedOut={(next) => keepDraft(next, true)}
              onAskDelete={() => setRemoveFailure(null)}
              onDelete={() => remove(myComment.id)}
            />
          )}
          {more.comments.map((comment) => (
            <CommentCard key={comment.id} comment={comment} />
          ))}
        </ul>
      )}

      {myComment && !editing && failure?.code === 'CONFLICT' && (
        <p className={styles.error} role="alert">
          {t(errorMessage(failure.code, failure.task))}
        </p>
      )}

      {more.hasMore && (
        <div className={moreFooter}>
          <button
            type="button"
            className={moreButton}
            onClick={more.loadMore}
            disabled={more.pending}
          >
            {more.pending ? t('불러오는 중…') : t('더 보기')}
            <span className={moreArrow} aria-hidden />
          </button>
        </div>
      )}
      {more.failure && (
        <p className={styles.error} role="alert">
          {t(errorMessage(more.failure))}
        </p>
      )}

      {!myComment && (
        <div className={styles.form}>
          {isUpcoming ? (
            <p className={styles.notice}>
              {t('축제가 시작하면 댓글을 쓸 수 있습니다.')}
            </p>
          ) : viewerId !== null ? (
            <CommentForm
              // 남겨 둔 글을 찾으면 그 글로 칸을 새로 채운다.
              key={draft ? 'draft' : 'empty'}
              initial={draft ?? EMPTY_DRAFT}
              submitLabel={t('등록')}
              pending={saving}
              failure={failure}
              onSubmit={(input) =>
                save(input, 'createComment', (value) =>
                  submitComment(contentId, value, t.lang),
                )
              }
              onLoggedOut={(next) => keepDraft(next, false)}
            />
          ) : (
            <p className={styles.notice}>
              {t('다녀오셨나요? 로그인하고 별점과 후기를 남겨 보세요.')}{' '}
              <LoginLink className={styles.inlineLink}>{t('로그인')}</LoginLink>
            </p>
          )}
        </div>
      )}
    </>
  );
}
