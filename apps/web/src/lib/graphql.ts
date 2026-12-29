import { GraphQLClient } from 'graphql-request';

// API_URL은 서버가 실행할 때 읽는 값이다. NEXT_PUBLIC_ 값은 빌드할 때 박혀서
// 컨테이너처럼 서버에서 보는 API 주소가 다르면 API_URL을 준다.
export const GRAPHQL_ENDPOINT =
  process.env.API_URL ||
  (process.env.NEXT_PUBLIC_GRAPHQL_URL ?? 'http://localhost:4000/api/graphql');

export const graphqlClient = new GraphQLClient(GRAPHQL_ENDPOINT);
