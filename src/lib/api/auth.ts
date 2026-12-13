// 앱 백엔드 인증·사용자 API. 앱의 AuthApi / UsersApi / SchoolsApi 중 로그인·가입에 쓰는 호출이다.
import { z } from "zod";
import { apiRequest } from "./client";
import { tokenStorage } from "./tokenStorage";

/** 본인인증용 통신사 목록. 서버 SendOtpDto.carrier 값과 같다. */
export const IDENTITY_CARRIERS = ["SKT", "KT", "LG U+", "SKT 알뜰폰", "KT 알뜰폰", "LG U+ 알뜰폰"] as const;
export type IdentityCarrier = (typeof IDENTITY_CARRIERS)[number];

export type ApiUserType = "STUDENT" | "PARENT" | "ACADEMY_STAFF" | "SERVICE_ADMIN";

export interface IdentityInfo {
  name: string;
  /** 생년월일 6자리 (YYMMDD) */
  birthDate: string;
  /** 주민등록번호 뒷자리 첫 숫자 */
  genderDigit: string;
}

export interface SendOtpParams extends Partial<IdentityInfo> {
  /** 숫자만 */
  phone: string;
  carrier?: IdentityCarrier;
}

export interface VerifyOtpParams extends Partial<IdentityInfo> {
  phone: string;
  code: string;
  userType?: ApiUserType;
  termsOfService?: boolean;
  privacyPolicy?: boolean;
  marketingAgreed?: boolean;
}

const verifyOtpSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  isNew: z.boolean(),
});

const schoolSchema = z.object({
  id: z.number(),
  name: z.string(),
  address: z.string().catch(""),
  type: z.string().catch(""),
});
export type School = z.infer<typeof schoolSchema>;

const userMeSchema = z.object({
  id: z.number(),
  phone: z.string().catch(""),
  userType: z.string().catch(""),
  name: z.string().nullish(),
  nickname: z.string().nullish(),
  profileImageUrl: z.string().nullish(),
  childGrade: z.string().nullish(),
  childSchool: schoolSchema.nullish(),
});
export type UserMe = z.infer<typeof userMeSchema>;

/** 정의되지 않은 값은 보내지 않는다 (앱의 includeIfNull: false). */
function compact(body: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(body).filter(([, value]) => value !== undefined && value !== null));
}

export async function sendOtp(params: SendOtpParams): Promise<void> {
  await apiRequest("/api/auth/otp/send", { method: "POST", auth: false, body: compact({ ...params }) });
}

/** 인증번호를 확인하고 받은 토큰을 저장한다. 처음 보는 번호면 isNew 가 true 다. */
export async function verifyOtp(params: VerifyOtpParams): Promise<{ isNew: boolean }> {
  const data = await apiRequest("/api/auth/otp/verify", { method: "POST", auth: false, body: compact({ ...params }) });
  const result = verifyOtpSchema.parse(data);
  tokenStorage.save({ accessToken: result.accessToken, refreshToken: result.refreshToken });
  return { isNew: result.isNew };
}

/** 서버에 로그아웃을 알리고 토큰을 지운다. 서버 호출이 실패해도 이 기기의 토큰은 지운다. */
export async function signOutApi(): Promise<void> {
  try {
    if (tokenStorage.accessToken) await apiRequest("/api/auth/sign-out", { method: "POST" });
  } finally {
    tokenStorage.clear();
  }
}

export async function fetchMe(): Promise<UserMe> {
  return userMeSchema.parse(await apiRequest("/api/users/me"));
}

export async function checkNicknameAvailable(nickname: string): Promise<boolean> {
  const data = await apiRequest("/api/users/nickname/check", { query: { nickname } });
  return z.object({ available: z.boolean() }).parse(data).available;
}

export async function setNickname(nickname: string): Promise<void> {
  await apiRequest("/api/users/me/nickname", { method: "PATCH", body: { nickname } });
}

export async function searchSchools(query: string): Promise<School[]> {
  return z.array(schoolSchema).parse(await apiRequest("/api/schools", { query: { query } }));
}

export async function setChildInfo(childGrade: string, childSchoolId: number): Promise<void> {
  await apiRequest("/api/users/me/child", { method: "POST", body: { childGrade, childSchoolId } });
}
