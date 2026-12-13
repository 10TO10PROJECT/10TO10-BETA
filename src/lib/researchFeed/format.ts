// 앱(10TO10-FE)의 시간·날짜 표기 규칙을 그대로 옮긴 것.
// core/utils/time_ago.dart, features/explore/presentation/seminar_format.dart,
// features/research/presentation/research_dates.dart

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;
const KST_OFFSET_MS = 9 * MS_PER_HOUR;

function parseDate(value: string | null): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "3일 전" / "5시간 전" / "12분 전" / "방금 전" */
export function formatTimeAgo(value: string | null, now: Date = new Date()): string {
  const date = parseDate(value);
  if (!date) return "";
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / MS_PER_DAY);
  if (days > 0) return `${days}일 전`;
  const hours = Math.floor(diff / MS_PER_HOUR);
  if (hours > 0) return `${hours}시간 전`;
  const minutes = Math.floor(diff / MS_PER_MINUTE);
  if (minutes > 0) return `${minutes}분 전`;
  return "방금 전";
}

/** 설명회 D-day. 기기 시간대와 무관하게 한국 날짜끼리 비교한다. */
export function seminarDDay(value: string | null, now: Date = new Date()): number | null {
  const date = parseDate(value);
  if (!date) return null;
  const koreanDay = (instant: Date) => Math.floor((instant.getTime() + KST_OFFSET_MS) / MS_PER_DAY);
  return koreanDay(date) - koreanDay(now);
}

/** "D-3" / "D-Day" / "종료" */
export function seminarDDayLabel(dDay: number | null): string {
  if (dDay === null) return "";
  if (dDay > 0) return `D-${dDay}`;
  if (dDay === 0) return "D-Day";
  return "종료";
}

/** "10월 9일 오후 7시" / "10월 9일 오후 7:30" */
export function formatSeminarDate(value: string | null): string {
  const date = parseDate(value);
  if (!date) return "";
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const period = hours < 12 ? "오전" : "오후";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  const time =
    minutes === 0 ? `${period} ${hour12}시` : `${period} ${hour12}:${String(minutes).padStart(2, "0")}`;
  return `${date.getMonth() + 1}월 ${date.getDate()}일 ${time}`;
}
