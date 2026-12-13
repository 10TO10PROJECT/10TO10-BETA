// 앱 AcademySeminarApi · AcademySeminarRepository 중 신청자·설문 응답·참석자 혜택 부분과 그 모델(models/academy_seminar.dart).
//   GET   /api/academy/seminars/{id}                              설명회 단건 (이 영역은 제목·체크인 코드만 읽는다)
//   GET   /api/academy/seminars/{id}/applications                 신청자 목록 (신청일 오름차순)
//   PATCH /api/academy/seminars/{id}/applications/{appId}/confirm 신청자 참석 확정
//   GET   /api/academy/seminars/{id}/applications/{appId}         신청자 설문 응답
//   GET   /api/academy/seminars/{id}/benefits                     혜택 템플릿
//   PATCH /api/academy/seminars/{id}/benefits                     혜택 템플릿 저장 (전체 교체)
// 쓰기는 TEACHER 403. 쓰기 응답 본문은 쓰지 않는다(성공 후 목록을 다시 불러온다).
// 신청자 CSV 내보내기는 academySeminarApplicantsExport.ts.
import { z } from "zod";
import { apiRequest } from "./client";
import { count, objectList, optionalText, stringList, text } from "./myModels";

/** 신청 상태 코드 */
export const ACADEMY_SEMINAR_APPLICATION_PENDING = "PENDING";
export const ACADEMY_SEMINAR_APPLICATION_CONFIRMED = "CONFIRMED";

/** 신청 설문 항목 형식 */
export const ACADEMY_SEMINAR_FIELD_SINGLE_CHOICE = "SINGLE_CHOICE";
export const ACADEMY_SEMINAR_FIELD_FILE = "FILE";

const INTEGER_PATTERN = /^[+-]?\d+$/;

/** 앱 readInt: 숫자 또는 숫자 문자열을 정수로 읽는다. 그 밖에는 null. */
const looseInt = z.preprocess((value) => {
  if (typeof value === "number") return Math.trunc(value);
  if (value === null || value === undefined) return null;
  const raw = String(value);
  return INTEGER_PATTERN.test(raw) ? Number.parseInt(raw, 10) : null;
}, z.number().nullable());

/** 앱 readLocalDateTime: 해석할 수 없으면 null. */
const localDateTime = z.preprocess((value) => {
  if (value === null || value === undefined) return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}, z.date().nullable());

const DEFAULT_ATTENDEE_COUNT = 1;

/** 설명회 신청 한 건 */
const applicationSchema = z
  .object({
    id: z.number(),
    status: text,
    studentName: text,
    /** 학년 코드(`MIDDLE_1` 등). 없으면 빈 문자열 */
    studentGrade: text,
    attendeeCount: z.number().catch(DEFAULT_ATTENDEE_COUNT),
    createdAt: localDateTime,
    user: z.object({ name: text, phone: text }).nullish().catch(null),
  })
  .transform(({ user, ...application }) => ({
    ...application,
    guardianName: user?.name ?? "",
    guardianPhone: user?.phone ?? "",
  }));
export type AcademySeminarApplication = z.infer<typeof applicationSchema>;

export function isApplicationPending(application: AcademySeminarApplication): boolean {
  return application.status === ACADEMY_SEMINAR_APPLICATION_PENDING;
}

export function isApplicationConfirmed(application: AcademySeminarApplication): boolean {
  return application.status === ACADEMY_SEMINAR_APPLICATION_CONFIRMED;
}

/** `GET /api/academy/seminars/{id}/applications` 응답 */
const applicationsSchema = z
  .object({
    seminar: z
      .object({
        title: text,
        scheduledAt: localDateTime,
        capacity: count,
        branch: z.object({ name: text }).nullish().catch(null),
      })
      .nullish()
      .catch(null),
    applications: objectList(applicationSchema),
  })
  .transform(({ seminar, applications }) => ({
    seminarTitle: seminar?.title ?? "",
    scheduledAt: seminar?.scheduledAt ?? null,
    capacity: seminar?.capacity ?? 0,
    branchName: seminar?.branch?.name ?? "",
    applications,
  }));
export type AcademySeminarApplications = z.infer<typeof applicationsSchema>;

/** 커스텀 설문 항목 응답 한 건 */
const answerSchema = z
  .object({
    field: z.object({ type: text, question: text, displayOrder: looseInt }).nullish().catch(null),
    textValue: optionalText,
    selectedOption: optionalText,
    fileUrls: stringList,
  })
  .transform(({ field, textValue, selectedOption, fileUrls }) => ({
    /** `TEXT` · `SINGLE_CHOICE` · `FILE` */
    type: field?.type ?? "",
    question: field?.question ?? "",
    displayOrder: field?.displayOrder ?? 0,
    textValue: textValue ?? null,
    selectedOption: selectedOption ?? null,
    fileUrls,
  }));
export type AcademySeminarAnswer = z.infer<typeof answerSchema>;

/** `GET /api/academy/seminars/{id}/applications/{appId}` 응답. 신청 정보는 본문 최상위에 있다. */
export interface AcademySeminarApplicationDetail {
  application: AcademySeminarApplication;
  /** 항목 `displayOrder` 오름차순 (같은 순서면 받은 순서) */
  answers: AcademySeminarAnswer[];
}

const applicationAnswersSchema = z.object({ answers: objectList(answerSchema) });

function parseApplicationDetail(data: unknown): AcademySeminarApplicationDetail {
  const application = applicationSchema.parse(data);
  const { answers } = applicationAnswersSchema.parse(data);
  // Array.prototype.sort 는 안정 정렬이라 같은 순서면 받은 순서를 지킨다.
  return { application, answers: [...answers].sort((a, b) => a.displayOrder - b.displayOrder) };
}

/** 참석자 혜택 한 건 */
const benefitSchema = z
  .object({
    id: looseInt,
    badgeLabel: text,
    badgeValue: text,
    title: text,
    validDays: looseInt,
    maxIssuable: looseInt,
    conditions: text,
    displayOrder: looseInt,
  })
  .transform((benefit) => ({
    ...benefit,
    /** 유효 기간(일) */
    validDays: benefit.validDays ?? 0,
    displayOrder: benefit.displayOrder ?? 0,
  }));
/** id 는 서버 혜택 id(새로 만든 혜택은 null), maxIssuable 이 null 이면 무제한이다. */
export type AcademySeminarBenefit = z.infer<typeof benefitSchema>;

const benefitsResponseSchema = z.object({ benefits: objectList(benefitSchema) });

/** 앱 AcademySeminarBenefit.toJson: 무제한(maxIssuable null)과 빈 사용 조건은 보내지 않는다. */
export function benefitToJson(benefit: AcademySeminarBenefit): Record<string, string | number> {
  return {
    badgeLabel: benefit.badgeLabel,
    badgeValue: benefit.badgeValue,
    title: benefit.title,
    validDays: benefit.validDays,
    ...(benefit.maxIssuable !== null ? { maxIssuable: benefit.maxIssuable } : {}),
    ...(benefit.conditions.length > 0 ? { conditions: benefit.conditions } : {}),
  };
}

/** 이 영역 화면이 쓰는 설명회 기본 정보 (`GET /api/academy/seminars/{id}` 의 일부) */
const seminarSummarySchema = z.object({ title: text, checkInCode: text });
export type AcademySeminarSummary = z.infer<typeof seminarSummarySchema>;

const seminarPath = (seminarId: number) => `/api/academy/seminars/${seminarId}`;

/** 설명회 제목·체크인 코드. 앱은 목록 화면이 넘겨 주지만 웹은 새로고침에 대비해 id 로 다시 읽는다. */
export async function fetchAcademySeminarSummary(seminarId: number): Promise<AcademySeminarSummary> {
  return seminarSummarySchema.parse(await apiRequest(seminarPath(seminarId)));
}

export async function fetchAcademySeminarApplications(seminarId: number): Promise<AcademySeminarApplications> {
  return applicationsSchema.parse(await apiRequest(`${seminarPath(seminarId)}/applications`));
}

export async function confirmAcademySeminarApplication(seminarId: number, applicationId: number): Promise<void> {
  await apiRequest(`${seminarPath(seminarId)}/applications/${applicationId}/confirm`, { method: "PATCH" });
}

export async function fetchAcademySeminarApplication(
  seminarId: number,
  applicationId: number,
): Promise<AcademySeminarApplicationDetail> {
  return parseApplicationDetail(await apiRequest(`${seminarPath(seminarId)}/applications/${applicationId}`));
}

/** `displayOrder` 오름차순 */
export async function fetchAcademySeminarBenefits(seminarId: number): Promise<AcademySeminarBenefit[]> {
  const { benefits } = benefitsResponseSchema.parse(await apiRequest(`${seminarPath(seminarId)}/benefits`));
  return [...benefits].sort((a, b) => a.displayOrder - b.displayOrder);
}

/** 혜택 전체를 바꾼다. */
export async function saveAcademySeminarBenefits(
  seminarId: number,
  benefits: readonly AcademySeminarBenefit[],
): Promise<void> {
  await apiRequest(`${seminarPath(seminarId)}/benefits`, {
    method: "PATCH",
    body: { benefits: benefits.map(benefitToJson) },
  });
}
