/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** "api" 면 앱 백엔드의 휴대폰 로그인을 쓴다. 없으면 기존 방식(Supabase). */
  readonly VITE_AUTH_PROVIDER?: string;
  /** 앱 백엔드 주소. 없으면 운영 주소(개발 서버에서는 프록시)를 쓴다. */
  readonly VITE_API_BASE_URL?: string;
}
