'use client';

import { useEffect, useState } from 'react';
import { useT } from '@/lib/i18n/client';

// 404 화면에 둔다. Next.js는 주소가 바뀌어야 404를 거두어서, 같은 주소에서 언어만 바꾸면
// 그 언어로 볼 수 있는 콘텐츠도 404로 남는다. 언어가 바뀌면 화면을 처음부터 다시 연다.
export function ReloadOnLangChange() {
  const { lang } = useT();
  const [initial] = useState(lang);

  useEffect(() => {
    if (lang !== initial) window.location.reload();
  }, [lang, initial]);

  return null;
}
