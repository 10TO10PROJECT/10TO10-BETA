// 상담 예약 화면들이 같이 쓰는 경로·쿼리 키·날짜 계산.
// 날짜 계산은 앱 academy_reservation_page.dart 의 주간 달력 로직과 core/utils/date_format.dart 를 옮긴 것이다.
import { academyKeys } from "../shared";

export const RESERVATION_SETTING_PATH = "/admin/reservations/settings";
export const RESERVATION_TIME_EDIT_PATH = "/admin/reservations/settings/time";
/** 설정·시간 변경 화면에 지점을 넘기는 쿼리 이름 */
export const BRANCH_ID_PARAM = "branchId";

/** 지점별 상담 예약 목록 키 (앱 academyConsultationsProvider) */
export const consultationsKey = (branchId: number | null) => [...academyKeys.all, "consultations", branchId] as const;
/** 지점별 예약 설정 키 (앱 academyConsultationSettingsProvider) */
export const consultationSettingsKey = (branchId: number | null) =>
  [...academyKeys.all, "consultationSettings", branchId] as const;

/** 지점 id 를 쿼리로 붙인 경로. null 이면 붙이지 않는다. */
export function pathWithBranch(path: string, branchId: number | null): string {
  return branchId === null ? path : `${path}?${BRANCH_ID_PARAM}=${branchId}`;
}

/** 쿼리의 지점 id. 없거나 숫자가 아니면 null */
export function branchIdFromParams(params: URLSearchParams): number | null {
  const raw = params.get(BRANCH_ID_PARAM);
  return raw !== null && /^\d+$/.test(raw) ? Number(raw) : null;
}

export const DAYS_PER_WEEK = 7;
const NOON_HOUR = 12;

/** 일요일부터 시작하는 요일 한 글자 (Date.getDay() 순서) */
export const sundayFirstWeekdayLabels: readonly string[] = ["일", "월", "화", "수", "목", "금", "토"];

/** 시간을 뗀 로컬 날짜 */
export function dateOnly(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** date 가 속한 주의 일요일 */
export function weekStartOf(date: Date): Date {
  return addDays(dateOnly(date), -date.getDay());
}

/** weekStart 부터 7일 */
export function weekDaysFrom(weekStart: Date): Date[] {
  return Array.from({ length: DAYS_PER_WEEK }, (_, index) => addDays(weekStart, index));
}

/** 주를 옮겼을 때 고를 날짜: 그 주에 오늘이 있으면 오늘, 없으면 그 주의 일요일 */
export function defaultSelectedDate(weekStart: Date, today: Date): Date {
  const weekEnd = addDays(weekStart, DAYS_PER_WEEK);
  const hasToday = today.getTime() >= weekStart.getTime() && today.getTime() < weekEnd.getTime();
  return hasToday ? today : weekStart;
}

/** `오후 2:05` (앱 formatKoreanTime). 0시·12시는 12. */
export function formatKoreanTime(time: Date): string {
  const hour24 = time.getHours();
  const hour12 = hour24 % NOON_HOUR === 0 ? NOON_HOUR : hour24 % NOON_HOUR;
  const period = hour24 < NOON_HOUR ? "오전" : "오후";
  return `${period} ${hour12}:${String(time.getMinutes()).padStart(2, "0")}`;
}
