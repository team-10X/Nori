import type { CodegenConfig } from '@graphql-codegen/cli';

// 켜져 있는 API가 아니라 커밋된 스키마를 읽는다. API가 없어도 같은 결과가 나온다.
const config: CodegenConfig = {
  schema: '../../packages/graphql/schema.graphql',
  documents: ['src/**/*.{ts,tsx}', '!src/gql/**/*'],
  ignoreNoDocuments: true,
  generates: {
    './src/gql/': {
      preset: 'client',
      // 조각(fragment)의 값을 감추지 않는다. 화면 타입으로는 api.ts에서 바꾼다.
      presetConfig: { fragmentMasking: false },
      config: {
        useTypeImports: true,
        scalars: { DateTime: 'string' },
      },
    },
  },
};

export default config;
