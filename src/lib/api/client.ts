// 앱 백엔드 호출 공통 처리. 앱의 DioClient + AuthInterceptor + ApiException 에 해당한다.
//  - 모든 요청에 accessToken 을 붙인다.
//  - 401 이면 refreshToken 으로 한 번만 갱신한 뒤 다시 보낸다. 동시에 여러 요청이 401 을 받아도 갱신은 한 번이다.
//  - 갱신까지 실패하면 토큰을 지우고 세션 만료 이벤트를 알린다.
import { z } from "zod";
import { API_ORIGIN } from "./config";
import { tokenStorage, type AuthTokens } from "./tokenStorage";

export const SESSION_EXPIRED_EVENT = "tt-session-expired";

const REFRESH_PATH = "/api/auth/refresh";
const HTTP_UNAUTHORIZED = 401;
const HTTP_NO_CONTENT = 204;

const NETWORK_ERROR_MESSAGE = "네트워크 연결을 확인해주세요.";

function defaultMessageFor(status: number): string {
  if (status === 400) return "잘못된 요청입니다.";
  if (status === HTTP_UNAUTHORIZED) return "로그인이 필요합니다.";
  if (status === 403) return "접근 권한이 없습니다.";
  if (status === 404) return "요청한 정보를 찾을 수 없습니다.";
  if (status === 409) return "이미 처리된 요청입니다.";
  if (status >= 500) return "서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.";
  return "오류가 발생했습니다.";
}

export class ApiError extends Error {
  /** HTTP 상태 코드. 네트워크 오류면 null. */
  readonly status: number | null;

  constructor(message: string, status: number | null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** 화면에 보여 줄 오류 문구. ApiError 가 아니면 fallback 을 쓴다. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

/** 서버 오류 응답의 message 는 문자열이거나 문자열 배열이다. */
function extractMessage(data: unknown): string | null {
  if (typeof data !== "object" || data === null || !("message" in data)) return null;
  const { message } = data as { message: unknown };
  if (typeof message === "string" && message.length > 0) return message;
  if (Array.isArray(message) && message.length > 0) return String(message[0]);
  return null;
}

type QueryValue = string | number | null | undefined;

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Record<string, QueryValue>;
  body?: unknown;
  /** false 면 토큰 없이 보낸다 (로그인 전 호출). */
  auth?: boolean;
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== null && value !== undefined && value !== "") search.set(key, String(value));
  }
  const queryString = search.toString();
  return `${API_ORIGIN}${path}${queryString ? `?${queryString}` : ""}`;
}

async function send(path: string, options: ApiRequestOptions, accessToken: string | null): Promise<Response> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  try {
    return await fetch(buildUrl(path, options.query), {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(NETWORK_ERROR_MESSAGE, null);
  }
}

const tokensSchema = z.object({ accessToken: z.string().min(1), refreshToken: z.string().min(1) });

let refreshInFlight: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = tokenStorage.refreshToken;
  if (!refreshToken) return null;
  const response = await send(REFRESH_PATH, { method: "POST", body: { refreshToken } }, null);
  if (!response.ok) return null;
  const parsed = tokensSchema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) return null;
  const tokens: AuthTokens = { accessToken: parsed.data.accessToken, refreshToken: parsed.data.refreshToken };
  tokenStorage.save(tokens);
  return tokens.accessToken;
}

/** 갱신은 한 번만 수행하고, 그동안 들어온 요청은 같은 결과를 기다린다. */
function refreshOnce(): Promise<string | null> {
  refreshInFlight ??= refreshAccessToken()
    .catch(() => null)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

function expireSession(): void {
  tokenStorage.clear();
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
}

/**
 * 앱 백엔드에 요청을 보내고 응답 JSON 을 돌려준다. 본문이 없는 응답은 null 이다.
 * 응답 모양 검증은 호출하는 쪽에서 스키마로 한다.
 */
export async function apiRequest(path: string, options: ApiRequestOptions = {}): Promise<unknown> {
  const useAuth = options.auth !== false;
  let response = await send(path, options, useAuth ? tokenStorage.accessToken : null);

  if (response.status === HTTP_UNAUTHORIZED && useAuth) {
    const refreshed = await refreshOnce();
    if (!refreshed) {
      expireSession();
      throw new ApiError(defaultMessageFor(HTTP_UNAUTHORIZED), HTTP_UNAUTHORIZED);
    }
    response = await send(path, options, refreshed);
    if (response.status === HTTP_UNAUTHORIZED) {
      expireSession();
    }
  }

  if (response.status === HTTP_NO_CONTENT) return null;
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(extractMessage(data) ?? defaultMessageFor(response.status), response.status);
  }
  return data;
}
