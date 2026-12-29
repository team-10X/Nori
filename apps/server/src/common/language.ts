import { ArgsType, Field, registerEnumType } from '@nestjs/graphql';

export enum Language {
  EN = 'EN',
  KO = 'KO',
}

registerEnumType(Language, {
  name: 'Language',
  valuesMap: {
    EN: { description: '영어. 영어 번역이 있는 아이템만 보여준다.' },
    KO: {
      description: '한국어 원문. 영어 번역이 없는 아이템도 보여준다.',
    },
  },
});

// language 값을 받는 모든 쿼리와 뮤테이션이 함께 쓴다.
export const LANGUAGE_OPTIONS = {
  nullable: true,
  defaultValue: Language.EN,
  description: '화면의 언어. 보여줄 아이템과 글의 언어를 정한다.',
};

@ArgsType()
export class LanguageArgs {
  @Field(() => Language, LANGUAGE_OPTIONS)
  language?: Language | null;
}
