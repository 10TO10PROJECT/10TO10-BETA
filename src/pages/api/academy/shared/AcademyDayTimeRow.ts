// 앱 widgets/academy_day_time_row.dart + core/utils/time_of_day_format.dart
// 앱은 줄을 직접 고치지만(mutable) 여기서는 새 줄을 돌려준다.
import { academyDayCode, academyDayLabel } from "@/lib/api/academyValueLabels";

/** 운영시간·강좌 시간표 한 줄(앱 AcademySchedule 과 같은 모양). 요일은 `MON`~`SUN`, 시간은 `HH:mm`. */
export interface AcademyScheduleLike {
  dayOfWeek: string;
  startTime: string;
  endTime: string;
}

/** 요일 묶음 + 시작/종료 시간 한 줄. 운영시간·강좌 시간표·예약 가능 시간 편집 화면이 같은 모양으로 쓴다. */
export interface AcademyDayTimeRow {
  /** 요일 라벨(월~일) */
  days: ReadonlySet<string>;
  startTime: string;
  endTime: string;
}

/** 요일별 일정을 같은 시간끼리 한 줄로 묶는다(처음 나온 순서 유지). 앱 AcademyDayTimeRow.group */
export function groupAcademyDayTimeRows(schedules: Iterable<AcademyScheduleLike>): AcademyDayTimeRow[] {
  let rows: AcademyDayTimeRow[] = [];
  for (const schedule of schedules) {
    const day = academyDayLabel(schedule.dayOfWeek);
    const index = rows.findIndex(
      (row) => row.startTime === schedule.startTime && row.endTime === schedule.endTime,
    );
    rows =
      index >= 0
        ? rows.map((row, i) => (i === index ? { ...row, days: new Set([...row.days, day]) } : row))
        : [...rows, { days: new Set([day]), startTime: schedule.startTime, endTime: schedule.endTime }];
  }
  return rows;
}

/** isStart 면 시작, 아니면 종료 시간을 바꾼 새 줄. 앱 AcademyDayTimeRow.setTime */
export function withAcademyDayTimeRowTime(
  row: AcademyDayTimeRow,
  time: string,
  { isStart }: { isStart: boolean },
): AcademyDayTimeRow {
  return isStart ? { ...row, startTime: time } : { ...row, endTime: time };
}

/** day 가 있으면 빼고 없으면 넣은 새 요일 묶음 (요일 원 토글용) */
export function toggleAcademyDay(days: ReadonlySet<string>, day: string): ReadonlySet<string> {
  const next = new Set(days);
  if (!next.delete(day)) next.add(day);
  return next;
}

/** 화면이 다루는 요일 코드(월~일)인지 */
export function isKnownAcademyDay(code: string): boolean {
  return academyDayCode(academyDayLabel(code)) !== null;
}

export interface HourMinute {
  /** 0~23 */
  hour: number;
  /** 0~59 */
  minute: number;
}

const twoDigits = (value: number): string => String(value).padStart(2, "0");

/** Dart int.tryParse 처럼 정수만 읽는다. */
function tryParseInt(value: string | undefined): number | null {
  return value !== undefined && /^\s*[+-]?\d+\s*$/.test(value) ? Number.parseInt(value, 10) : null;
}

/** API·입력값 형식 `HH:mm` */
export function formatHourMinute(time: HourMinute): string {
  return `${twoDigits(time.hour)}:${twoDigits(time.minute)}`;
}

/** `HH:mm`(초가 붙어도 됨)을 읽는다. 시를 못 읽으면 fallbackHour, 분은 0. */
export function parseHourMinute(value: string, { fallbackHour = 0 }: { fallbackHour?: number } = {}): HourMinute {
  const parts = value.split(":");
  return { hour: tryParseInt(parts[0]) ?? fallbackHour, minute: tryParseInt(parts[1]) ?? 0 };
}
