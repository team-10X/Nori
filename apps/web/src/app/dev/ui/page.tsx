import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Gallery } from './Gallery';

export const metadata: Metadata = {
  title: 'UI',
  robots: { index: false, follow: false },
};

// 공통 부품을 한눈에 보는 개발용 화면. 운영 빌드에서는 없는 주소가 된다. API를 부르지 않는다.
export default function DevUiPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <Gallery />;
}
