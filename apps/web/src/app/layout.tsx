import type { Metadata } from 'next';
import { Suspense, type ReactNode } from 'react';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '@/styles/global.css';
import { HeaderWithViewer } from '@/components/HeaderWithViewer';
import { Footer } from '@/components/Footer';
import { ToastProvider } from '@/components/Toast';
import { checkViewer } from '@/features/auth/api';
import { ChatBot } from '@/features/chat/ChatBot';
import { LikesProvider } from '@/features/likes/LikesProvider';
import { LangProvider } from '@/lib/i18n/client';
import { getLang, getT } from '@/lib/i18n/server';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  const description = t(SITE_DESCRIPTION);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
    description,
    openGraph: {
      siteName: SITE_NAME,
      type: 'website',
      locale: t.lang === 'ko' ? 'ko_KR' : 'en_US',
      title: SITE_NAME,
      description,
    },
    twitter: { card: 'summary_large_image' },
  };
}

// 화면이 함께 쓰는 요청 시점 값(언어, 회원)을 넘긴다.
async function RequestProviders({ children }: { children: ReactNode }) {
  const lang = await getLang();
  return (
    <LangProvider lang={lang}>
      {/* 회원은 기다리지 않는다. */}
      <LikesProvider viewer={checkViewer()}>{children}</LikesProvider>
    </LangProvider>
  );
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en">
      <body>
        {/* 고른 언어(쿠키)는 요청 시점 값이라 화면 전체를 Suspense 안에 둔다. */}
        <Suspense fallback={null}>
          <RequestProviders>
            <ToastProvider>
              {/* usePathname과 로그인 쿠키는 요청 시점 정보를 쓰므로 Suspense로 감싼다. */}
              <Suspense fallback={null}>
                <HeaderWithViewer />
              </Suspense>
              {children}
              <Suspense fallback={null}>
                <Footer />
              </Suspense>
              <Suspense fallback={null}>
                <ChatBot />
              </Suspense>
            </ToastProvider>
          </RequestProviders>
        </Suspense>
      </body>
    </html>
  );
}
