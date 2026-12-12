// 요일·시간 표기 유틸. 앱의 core/utils/weekday.dart, time_of_day_format.dart, date_format.dart 와
// 시간표 그리드 계산(timetable_page.dart), 수업 시간 문구(parent_my_class.dart)에 해당한다.
import type { ClassSchedule, DayOfWeek } from "@/lib/api/myClass";

/** 월요일부터 시작하는 요일 한 글자 */
export const WEEKDAY_LABELS = ["월", "화", "수", "목", "금", "토", "일"] as const;
/** WEEKDAY_LABELS 와 같은 순서의 API 요일 코드 */
export const WEEKDAY_CODES = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const;
/** WEEKDAY_LABELS 와 같은 순서의 요일 전체 이름 */
export const WEEKDAY_FULL_NAMES = ["월요일", "화요일", "수요일", "목요일", "금요일", "토요일", "일요일"] as const;

const MINUTES_PER_HOUR = 60;
const HOURS_PER_HALF_DAY = 12;
const HOURS_PER_DAY = 24;

export interface TimeValue {
  /** 0~23 */
  hour: number;
  /** 0~59 */
  minute: number;
}

export function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

/** API·입력값 형식 `HH:mm` */
export function formatHourMinute(time: TimeValue): string {
  return `${twoDigits(time.hour)}:${twoDigits(time.minute)}`;
}

function parseIntOrNull(text: string | undefined): number | null {
  if (text === undefined || !/^\s*[+-]?\d+\s*$/.test(text)) return null;
  return Number.parseInt(text, 10);
}

/** `HH:mm`(초가 붙어도 됨)을 읽는다. 시·분을 못 읽으면 null. */
export function parseTimeValue(hhmm: string): TimeValue | null {
  const parts = hhmm.split(":");
  if (parts.length < 2) return null;
  const hour = parseIntOrNull(parts[0]);
  const minute = parseIntOrNull(parts[1]);
  if (hour === null || minute === null) return null;
  return { hour, minute };
}

export function toMinutes(time: TimeValue): number {
  return time.hour * MINUTES_PER_HOUR + time.minute;
}

/** 월=0 … 일=6. 알 수 없는 요일 코드면 null. */
export function weekdayColumnIndex(dayOfWeek: string): number | null {
  const index = (WEEKDAY_CODES as readonly string[]).indexOf(dayOfWeek);
  return index < 0 ? null : index;
}

/** 24시간제 시를 (오전|오후, 12시간제 시)로 나눈다. 0시·12시는 12. */
export function koreanHour(hour24: number): { period: "오전" | "오후"; hour12: number } {
  const remainder = hour24 % HOURS_PER_HALF_DAY;
  return {
    period: hour24 < HOURS_PER_HALF_DAY ? "오전" : "오후",
    hour12: remainder === 0 ? HOURS_PER_HALF_DAY : remainder,
  };
}

/** 시간표 그리드 시작 시각(09:00)과 행 수(9시~자정) */
export const GRID_START_HOUR = 9;
export const GRID_HOUR_COUNT = 16;
export const GRID_TOTAL_MINUTES = GRID_HOUR_COUNT * MINUTES_PER_HOUR;

/** 그리드 시작(09:00)부터의 분. 자정(00:xx)은 24시로 본다. */
export function minutesFromGridStart(hhmm: string): number | null {
  const time = parseTimeValue(hhmm);
  if (time === null) return null;
  const total = time.hour === 0 ? HOURS_PER_DAY * MINUTES_PER_HOUR + time.minute : toMinutes(time);
  return total - GRID_START_HOUR * MINUTES_PER_HOUR;
}

const DAY_SHORT_LABELS: Record<DayOfWeek, string> = {
  MON: "월",
  TUE: "화",
  WED: "수",
  THU: "목",
  FRI: "금",
  SAT: "토",
  SUN: "일",
};

/** `(오전|오후, h:mm)`. 시를 못 읽으면 null. */
function parseKoreanTime(hhmm: string): { period: string; text: string } | null {
  const parts = hhmm.split(":");
  if (parts.length < 2) return null;
  const hour = parseIntOrNull(parts[0]);
  if (hour === null) return null;
  const { period, hour12 } = koreanHour(hour);
  return { period, text: `${hour12}:${parts[1]}` };
}

function formatTimeRange(start: string, end: string): string {
  const startTime = parseKoreanTime(start);
  const endTime = parseKoreanTime(end);
  if (startTime === null || endTime === null) return `${start} - ${end}`;
  if (startTime.period === endTime.period) return `${startTime.period} ${startTime.text} - ${endTime.text}`;
  return `${startTime.period} ${startTime.text} - ${endTime.period} ${endTime.text}`;
}

/** 예: `화·목 | 오후 4:00 - 5:30`. 같은 시간대의 요일끼리 묶는다. */
export function formatClassSchedules(schedules: readonly ClassSchedule[]): string {
  const groups = schedules.reduce<Map<string, DayOfWeek[]>>((acc, schedule) => {
    const key = `${schedule.startTime}|${schedule.endTime}`;
    return new Map(acc).set(key, [...(acc.get(key) ?? []), schedule.dayOfWeek]);
  }, new Map());

  return [...groups.entries()]
    .map(([key, days]) => {
      const [start, end] = key.split("|");
      const dayText = days.map((day) => DAY_SHORT_LABELS[day]).join("·");
      return `${dayText} | ${formatTimeRange(start, end)}`;
    })
    .join(", ");
}
