import { graphql } from '@/gql';

export const MeDocument = graphql(`
  query Me {
    me {
      id
      name
    }
  }
`);

export const LoginWithGoogleCodeDocument = graphql(`
  mutation LoginWithGoogleCode($code: String!, $redirectUri: String!) {
    loginWithGoogleCode(code: $code, redirectUri: $redirectUri) {
      id
    }
  }
`);

export const LogoutDocument = graphql(`
  mutation Logout {
    logout
  }
`);

export const UpdateMyNameDocument = graphql(`
  mutation UpdateMyName($name: String!) {
    updateMyName(name: $name) {
      id
    }
  }
`);

export const DeleteMyAccountDocument = graphql(`
  mutation DeleteMyAccount {
    deleteMyAccount
  }
`);
