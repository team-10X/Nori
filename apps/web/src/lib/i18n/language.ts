import type { Language } from '@/gql/graphql';
import type { Lang } from './core';

// 화면 언어를 API의 언어 값으로 바꾼다. 거의 모든 조회에 함께 보낸다.
export const toLanguage = (lang: Lang): Language =>
  lang === 'ko' ? 'KO' : 'EN';
