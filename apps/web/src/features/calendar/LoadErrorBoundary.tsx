'use client';

import { catchError, type ErrorInfo } from 'next/error';
import { StateMessage } from '@/components/StateMessage';

type Props = { message: string; retryLabel: string };

// 안쪽을 불러오지 못하면 그 자리에만 안내와 다시 시도 버튼을 보여 준다.
export const LoadErrorBoundary = catchError(
  ({ message, retryLabel }: Props, { retry }: ErrorInfo) => (
    <StateMessage
      kind="error"
      message={message}
      action={{ label: retryLabel, onClick: () => retry() }}
    />
  ),
);
