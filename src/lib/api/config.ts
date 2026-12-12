// 앱 백엔드(api.10to10.ai.kr) 연결 설정.

const PRODUCTION_API_ORIGIN = "https://api.10to10.ai.kr";

/**
 * 로그인을 앱 백엔드의 휴대폰 인증으로 할지 여부.
 * `VITE_AUTH_PROVIDER=api` 일 때만 켜진다. 기본값은 기존 방식(Supabase)이다.
 * 화면들의 데이터 호출을 앱 백엔드로 옮기는 동안 두 방식을 함께 둔다.
 */
export const isApiAuthEnabled: boolean = import.meta.env.VITE_AUTH_PROVIDER === "api";

/**
 * API 주소. 개발 서버에서는 CORS 를 피하려고 Vite 프록시(`/api` → 앱 백엔드)를 쓰므로 빈 값이다.
 */
export const API_ORIGIN: string = (
  import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? "" : PRODUCTION_API_ORIGIN)
).replace(/\/$/, "");
