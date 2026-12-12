// 앱 features/academy/data/academy_consultation_api.dart · models/academy_consultation.dart 와 같은 호출.
//   GET   /api/academy/consultations?branchId=        상담 예약 목록 (예약일 오름차순)
//   PATCH /api/academy/consultations/{id}/confirm     예약 승인 (PENDING → CONFIRMED)
//   PATCH /api/academy/consultations/{id}/reject      예약 거절 (PENDING → CANCELLED)
//   GET   /api/academy/consultations/settings?branchId=  예약 설정 조회
//   PATCH /api/academy/consultations/settings         예약 설정 저장 (기존 슬롯 전체 재산출)
// 승인·거절·설정 저장은 TEACHER 403. 쓰기 응답 본문은 쓰지 않는다(성공 후 다시 불러온다).
import { z } from "zod";
import { academyDayLabel, weekdayCodes } from "./academyValueLabels";
import { apiRequest } from "./client";
import { count, flag, optionalText, stringList, text } from "./myModels";

/** 상담 예약 상태 코드 */
export const ACADEMY_CONSULTATION_PENDING = "PENDING";
export const ACADEMY_CONSULTATION_CONFIRMED = "CONFIRMED";

const DEFAULT_SLOT_DURATION_MINUTES = 30;
const HHMM_LENGTH = 5;
const HHMM_PATTERN = /^\d{2}:\d{2}/;

/** `HH:mm:ss` 처럼 초가 붙어 와도 `HH:mm` 으로 맞춘다. 형식이 다르면 그대로 둔다. */
const timeText = optionalText.transform((time) =>
  time == null ? null : HHMM_PATTERN.test(time) ? time.slice(0, HHMM_LENGTH) : time,
);

const branchRefSchema = z
  .object({ id: z.number().nullish().catch(null), name: text })
  .nullish()
  .catch(null);

const summarySchema = z.object({ total: count, pending: count, confirmed: count, cancelled: count });
export type AcademyConsultationSummary = z.infer<typeof summarySchema>;

const EMPTY_SUMMARY: AcademyConsultationSummary = { total: 0, pending: 0, confirmed: 0, cancelled: 0 };

const guardianSchema = z.object({ name: text, phone: text });

/** 앱 `DateTime.parse(...).toLocal()`: 읽을 수 없는 시각이면 응답 전체를 오류로 본다. */
const scheduledAtSchema = z
  .string()
  .transform((value) => new Date(value))
  .refine((date) => !Number.isNaN(date.getTime()), "scheduledAt 을 읽을 수 없어요");

/** 상담 예약 한 건. scheduledAt 은 로컬 시간이다. */
const consultationSchema = z
  .object({
    id: z.number(),
    type: text,
    status: text,
    scheduledAt: scheduledAtSchema,
    studentName: text,
    /** 학년 코드 (`MIDDLE_2` 등). 없으면 빈 문자열 */
    studentGrade: text,
    notes: text,
    user: guardianSchema.nullish().catch(null),
    branch: branchRefSchema,
  })
  .transform(({ user, branch, ...rest }) => ({
    ...rest,
    guardianName: user?.name ?? "",
    guardianPhone: user?.phone ?? "",
    branchId: branch?.id ?? null,
    branchName: branch?.name ?? "",
  }));
export type AcademyConsultation = z.infer<typeof consultationSchema>;

export function isConsultationPending(consultation: AcademyConsultation): boolean {
  return consultation.status === ACADEMY_CONSULTATION_PENDING;
}

export function isConsultationConfirmed(consultation: AcademyConsultation): boolean {
  return consultation.status === ACADEMY_CONSULTATION_CONFIRMED;
}

/** `GET /api/academy/consultations` 응답 */
const consultationListSchema = z.object({
  summary: summarySchema.nullish().transform((summary) => summary ?? EMPTY_SUMMARY),
  reservations: z
    .array(consultationSchema)
    .nullish()
    .transform((reservations) => reservations ?? []),
});
export type AcademyConsultationList = z.infer<typeof consultationListSchema>;

const dayScheduleSchema = z.object({
  dayOfWeek: text,
  isActive: flag,
  startTime: timeText,
  endTime: timeText,
});
export type AcademyConsultationDaySchedule = z.infer<typeof dayScheduleSchema>;

/** `GET /api/academy/consultations/settings` 응답 */
const settingsSchema = z
  .object({
    branch: branchRefSchema,
    hasSettings: flag,
    startTime: timeText,
    endTime: timeText,
    /** 예약 단위(분). 30 또는 60 */
    slotDuration: z.number().catch(DEFAULT_SLOT_DURATION_MINUTES),
    /** 정기 휴무 요일 코드 */
    regularClosedDays: stringList,
    tempClosureCount: count,
    daySchedules: z
      .array(dayScheduleSchema)
      .nullish()
      .transform((schedules) => schedules ?? []),
  })
  .transform(({ branch, ...rest }) => ({
    ...rest,
    branchId: branch?.id ?? null,
    branchName: branch?.name ?? "",
  }));
export type AcademyConsultationSettings = z.infer<typeof settingsSchema>;

/** 예약 가능 시간대 한 묶음 (요일 코드 + 시작·종료 `HH:mm`) */
export interface AcademyConsultationTimeRange {
  days: readonly string[];
  startTime: string;
  endTime: string;
}

/** `PATCH /api/academy/consultations/settings` 요청 */
export interface UpdateConsultationSettingsRequest {
  /** null 이면 branchId 없이 저장한다. */
  branchId: number | null;
  timeRanges: readonly AcademyConsultationTimeRange[];
  slotDuration: number;
  regularClosedDays: readonly string[];
}

/** branchId 가 null 이면 branchId 없이 조회한다. */
export async function fetchAcademyConsultations(branchId: number | null): Promise<AcademyConsultationList> {
  const json = await apiRequest("/api/academy/consultations", { query: { branchId } });
  return consultationListSchema.parse(json);
}

export async function confirmAcademyConsultation(id: number): Promise<void> {
  await apiRequest(`/api/academy/consultations/${id}/confirm`, { method: "PATCH" });
}

export async function rejectAcademyConsultation(id: number): Promise<void> {
  await apiRequest(`/api/academy/consultations/${id}/reject`, { method: "PATCH" });
}

/** branchId 가 null 이면 branchId 없이 조회한다. */
export async function fetchAcademyConsultationSettings(branchId: number | null): Promise<AcademyConsultationSettings> {
  const json = await apiRequest("/api/academy/consultations/settings", { query: { branchId } });
  return settingsSchema.parse(json);
}

export async function updateAcademyConsultationSettings(request: UpdateConsultationSettingsRequest): Promise<void> {
  const { branchId, timeRanges, slotDuration, regularClosedDays } = request;
  await apiRequest("/api/academy/consultations/settings", {
    method: "PATCH",
    body: {
      ...(branchId === null ? {} : { branchId }),
      timeRanges: timeRanges.map(({ days, startTime, endTime }) => ({ days, startTime, endTime })),
      slotDuration,
      regularClosedDays,
    },
  });
}

/** 월→일 순서의 위치. 모르는 코드는 맨 뒤. */
function dayIndex(code: string): number {
  const index = weekdayCodes.indexOf(code);
  return index < 0 ? weekdayCodes.length : index;
}

/**
 * 설정의 요일별 시간을 (시작, 종료)가 같은 것끼리 묶는다.
 * 각 묶음의 요일과 묶음 순서는 월→일. daySchedules 가 비어 있으면
 * 정기 휴무가 아닌 모든 요일을 startTime~endTime 한 묶음으로 본다.
 */
export function academyConsultationTimeRanges(settings: AcademyConsultationSettings): AcademyConsultationTimeRange[] {
  if (settings.daySchedules.length === 0) {
    const { startTime, endTime } = settings;
    if (startTime === null || endTime === null) return [];
    const days = weekdayCodes.filter((code) => !settings.regularClosedDays.includes(code));
    return days.length === 0 ? [] : [{ days, startTime, endTime }];
  }

  const active = settings.daySchedules
    .flatMap(({ dayOfWeek, isActive, startTime, endTime }) =>
      isActive && startTime !== null && endTime !== null && weekdayCodes.includes(dayOfWeek)
        ? [{ dayOfWeek, startTime, endTime }]
        : [],
    )
    .sort((a, b) => dayIndex(a.dayOfWeek) - dayIndex(b.dayOfWeek));

  return active.reduce<AcademyConsultationTimeRange[]>((ranges, day) => {
    const index = ranges.findIndex((range) => range.startTime === day.startTime && range.endTime === day.endTime);
    if (index < 0) return [...ranges, { days: [day.dayOfWeek], startTime: day.startTime, endTime: day.endTime }];
    return ranges.map((range, i) => (i === index ? { ...range, days: [...range.days, day.dayOfWeek] } : range));
  }, []);
}

/** 물결로 잇는 최소 연속 일수 */
const MIN_RANGE_RUN_DAYS = 3;

/**
 * 요일 코드 목록을 `월~금`, `월·수`, `월~수·토` 처럼 표기한다.
 * 연속 3일 이상은 물결, 그 외는 가운뎃점으로 잇는다.
 */
export function academyDayRangeLabel(codes: readonly string[]): string {
  const sorted = [...new Set(codes)].sort((a, b) => dayIndex(a) - dayIndex(b));
  // 이어지는 요일끼리 묶는다(모르는 코드는 잇지 않는다).
  const runs = sorted.reduce<string[][]>((groups, code) => {
    const last = groups[groups.length - 1];
    const previous = last?.[last.length - 1];
    const continues =
      previous !== undefined && dayIndex(code) === dayIndex(previous) + 1 && dayIndex(code) < weekdayCodes.length;
    return continues ? [...groups.slice(0, -1), [...last, code]] : [...groups, [code]];
  }, []);
  return runs
    .flatMap((run) =>
      run.length >= MIN_RANGE_RUN_DAYS
        ? [`${academyDayLabel(run[0])}~${academyDayLabel(run[run.length - 1])}`]
        : run.map(academyDayLabel),
    )
    .join("·");
}
