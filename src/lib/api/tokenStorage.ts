// 앱 백엔드 로그인 토큰 보관. 앱의 TokenStorage 에 해당한다.

const ACCESS_TOKEN_KEY = "tt_access_token";
const REFRESH_TOKEN_KEY = "tt_refresh_token";

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    // 저장소를 쓸 수 없는 환경(사생활 보호 모드 등)에서는 로그인하지 않은 것으로 본다.
    return null;
  }
}

export const tokenStorage = {
  get accessToken(): string | null {
    return read(ACCESS_TOKEN_KEY);
  },

  get refreshToken(): string | null {
    return read(REFRESH_TOKEN_KEY);
  },

  save(tokens: AuthTokens): void {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    window.localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
  },

  clear(): void {
    try {
      window.localStorage.removeItem(ACCESS_TOKEN_KEY);
      window.localStorage.removeItem(REFRESH_TOKEN_KEY);
    } catch {
      // 지울 저장소가 없으면 할 일이 없다.
    }
  },
};
