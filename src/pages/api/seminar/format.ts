// 앱 `core/utils/date_format.dart`, `seminar_format.dart`, 예약·이벤트 모델의 날짜 표기를 옮긴 것.

const MONDAY_FIRST_WEEKDAY_LABELS = ["월", "화", "수", "목", "금", "토", "일"] as const;
const DAYS_PER_WEEK = 7;
const MS_PER_DAY = 86_400_000;
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * ISO 시각 문자열을 기기 시간대의 Date 로 읽는다. 비었거나 해석할 수 없으면 null.
 * 날짜만 있는 값은 앱(Dart)처럼 로컬 자정으로 본다.
 */
export function parseLocalDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(DATE_ONLY_PATTERN.test(value) ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime()) ? null : date;
}

const twoDigits = (value: number): string => String(value).padStart(2, "0");

/** `오후 2:05`. hourOnlyWhenZeroMinute 면 정각은 `오후 2시`. */
export function formatKoreanTime(date: Date, hourOnlyWhenZeroMinute = false): string {
  const hours = date.getHours();
  const period = hours < 12 ? "오전" : "오후";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  if (hourOnlyWhenZeroMinute && date.getMinutes() === 0) return `${period} ${hour12}시`;
  return `${period} ${hour12}:${twoDigits(date.getMinutes())}`;
}

/** 설명회 상세용 `2026년 7월 1일 오후 2시`. */
export function formatSeminarDateWithYear(value: string | null): string {
  const date = parseLocalDate(value);
  if (!date) return "";
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 ${formatKoreanTime(date, true)}`;
}

/** 예: `2026. 2. 24. (화)` */
export function formatReservationDateLabel(date: Date): string {
  const weekday = MONDAY_FIRST_WEEKDAY_LABELS[(date.getDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK];
  return `${date.getFullYear()}. ${date.getMonth() + 1}. ${date.getDate()}. (${weekday})`;
}

/** 예약 상세의 일정 `2026. 2. 24. (화) 오후 2:30`. 시각이 없으면 빈 문자열. */
export function formatReservationSchedule(value: string | null): string {
  const date = parseLocalDate(value);
  return date ? `${formatReservationDateLabel(date)} ${formatKoreanTime(date)}` : "";
}

/** `2026. 07. 01` */
function formatSpacedDotDate(date: Date): string {
  return [String(date.getFullYear()).padStart(4, "0"), twoDigits(date.getMonth() + 1), twoDigits(date.getDate())].join(
    ". ",
  );
}

/** 예: `2026. 07. 01 ~ 2026. 07. 15`. 해석할 수 없는 날짜는 빈 칸으로 둔다. */
export function formatEventDateRange(startAt: string, endAt: string): string {
  const start = parseLocalDate(startAt);
  const end = parseLocalDate(endAt);
  return `${start ? formatSpacedDotDate(start) : ""} ~ ${end ? formatSpacedDotDate(end) : ""}`;
}

const startOfDay = (date: Date): number => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** 이벤트 종료일 기준 D-day (오늘이면 0, 지났어도 0). */
export function eventDDay(endAt: string, now: Date = new Date()): number {
  const end = parseLocalDate(endAt);
  if (!end) return 0;
  const days = Math.round((startOfDay(end) - startOfDay(now)) / MS_PER_DAY);
  return Math.max(days, 0);
}
