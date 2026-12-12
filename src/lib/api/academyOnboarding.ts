// 앱 AcademyOnboardingApi · AcademyOnboardingRepository · models/academy_onboarding.dart 와 같은 호출.
//   POST /api/onboarding/academy/register          새 학원 등록 신청 (403: 학원 스태프 계정 아님, 409: 이미 등록한 학원 있음)
//   POST /api/onboarding/academy/join/verify-code  초대코드 확인 { code } (400: 없는·만료된 코드 또는 미승인 학원)
//   POST /api/onboarding/academy/join              초대코드로 참여 신청 { code } (400: 유효하지 않은 코드, 409: 이미 신청 중이거나 소속)
// 서류 이미지는 `@/lib/api/files` 의 uploadImage(`POST /api/files/upload` → 저장소 PUT)로 올린 주소를 넣는다.
import { z } from "zod";
import { ApiError, apiRequest } from "./client";

const HTTP_CONFLICT = 409;
const HTTP_CLIENT_ERROR_MIN = 400;
const HTTP_SERVER_ERROR_MIN = 500;

/** client.ts 가 서버 메시지 없는 409 에 붙이는 기본 문구(앱 ApiException.defaultMessageFor(409)). */
const DEFAULT_CONFLICT_MESSAGE = "이미 처리된 요청입니다.";
const CONFLICT_FALLBACK_MESSAGE = "이미 신청한 학원이 있어요. 승인을 기다려 주세요.";

/** 학원 정보 입력 화면에서 서류 첨부 화면으로 넘기는 입력값 (앱 AcademyInfoDraft). */
export const academyInfoDraftSchema = z.object({
  name: z.string().trim().min(1),
  representativeName: z.string().trim().min(1),
  phone: z.string().nullish(),
  address: z.string().nullish(),
});
export type AcademyInfoDraft = z.infer<typeof academyInfoDraftSchema>;

export interface RegisterAcademyRequest {
  name: string;
  representativeName: string;
  phone?: string;
  address?: string;
  /** 사업자등록증(또는 학원설립운영등록증) 이미지 주소 */
  verificationImageUrl: string;
}

/** 올린 서류 이미지 주소를 붙여 등록 요청으로 만든다. 비었거나 공백뿐인 선택값(전화·주소)은 보내지 않는다. */
export function toRegisterAcademyRequest(draft: AcademyInfoDraft, verificationImageUrl: string): RegisterAcademyRequest {
  const phone = draft.phone?.trim();
  const address = draft.address?.trim();
  return {
    name: draft.name,
    representativeName: draft.representativeName,
    ...(phone ? { phone } : {}),
    ...(address ? { address } : {}),
    verificationImageUrl,
  };
}

/** 초대코드 확인 결과로 보여 줄 학원·지점 정보. 못 읽은 값은 null. */
export interface AcademyJoinPreview {
  organizationName: string | null;
  branchName: string | null;
  address: string | null;
}

const EMPTY_JOIN_PREVIEW: AcademyJoinPreview = { organizationName: null, branchName: null, address: null };

const looseRecordSchema = z.record(z.unknown());
type LooseRecord = z.infer<typeof looseRecordSchema>;

function asRecord(value: unknown): LooseRecord | null {
  const parsed = looseRecordSchema.safeParse(value);
  return parsed.success && !Array.isArray(value) ? parsed.data : null;
}

/** 처음으로 비어 있지 않은 문자열. 없으면 null. */
function firstText(candidates: readonly unknown[]): string | null {
  for (const value of candidates) {
    if (typeof value === "string" && value.trim().length > 0) return value.trim();
  }
  return null;
}

/** 응답 형식 명세가 없어 앱과 같이 여러 키 후보에서 읽는다(`data` 로 감싼 응답 포함). */
export function parseAcademyJoinPreview(json: unknown): AcademyJoinPreview {
  const body = asRecord(json);
  if (body === null) return EMPTY_JOIN_PREVIEW;
  const root = asRecord(body.data) ?? body;
  const organization = asRecord(root.organization) ?? asRecord(root.academy);
  const branch = asRecord(root.branch);
  return {
    organizationName: firstText([organization?.name, root.organizationName, root.academyName, root.name]),
    branchName: firstText([branch?.name, root.branchName]),
    address: firstText([branch?.address, organization?.address, root.address]),
  };
}

/** 새 학원 등록 신청. */
export async function registerAcademy(request: RegisterAcademyRequest): Promise<void> {
  await apiRequest("/api/onboarding/academy/register", { method: "POST", body: request });
}

/** 초대코드 확인. 코드는 앞뒤 공백만 지운다(대소문자는 그대로 보낸다). */
export async function verifyAcademyJoinCode(code: string): Promise<AcademyJoinPreview> {
  const data = await apiRequest("/api/onboarding/academy/join/verify-code", {
    method: "POST",
    body: { code: code.trim() },
  });
  return parseAcademyJoinPreview(data);
}

/** 초대코드로 참여 신청. */
export async function joinAcademy(code: string): Promise<void> {
  await apiRequest("/api/onboarding/academy/join", { method: "POST", body: { code: code.trim() } });
}

/**
 * 409(이미 등록·신청했거나 소속)면 보여 줄 안내 문구, 아니면 null (앱 handleAcademyOnboardingConflict 의 판정 부분).
 * 서버가 준 메시지가 있으면 그것을, 없으면 기본 안내를 쓴다.
 */
export function academyOnboardingConflictMessage(error: unknown): string | null {
  if (!(error instanceof ApiError) || error.status !== HTTP_CONFLICT) return null;
  return error.message !== DEFAULT_CONFLICT_MESSAGE ? error.message : CONFLICT_FALLBACK_MESSAGE;
}

/**
 * 등록 실패 뒤 서류를 다시 올려야 하는지. 409 외 4xx 는 요청(이미지 포함)을 고쳐야 할 수 있어 다시 올리고,
 * 5xx·네트워크 오류는 올린 이미지를 그대로 쓴다.
 */
export function shouldReuploadVerificationImage(error: unknown): boolean {
  if (!(error instanceof ApiError) || error.status === null) return false;
  return error.status >= HTTP_CLIENT_ERROR_MIN && error.status < HTTP_SERVER_ERROR_MIN && error.status !== HTTP_CONFLICT;
}
