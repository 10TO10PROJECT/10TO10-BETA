// 앱 academy_seminar_page.dart 의 목록 가공(정렬·상태 필터·월별 묶음)과 표시 형식.
import {
  academySeminarDisplayStatus,
  type AcademySeminar,
  type AcademySeminarDisplayStatus,
} from "@/lib/api/academySeminar";

/** 설명회 진행 상태 (배지·상태 칩) */
export type SeminarStatus = AcademySeminarDisplayStatus;

export const SEMINAR_STATUS_LABELS: Record<SeminarStatus, string> = {
  ongoing: "진행 중",
  upcoming: "예정",
  closed: "종료",
};

/** 상태 필터 칩 순서. null 은 '전체' */
export const SEMINAR_FILTERS: readonly (SeminarStatus | null)[] = [null, "ongoing", "upcoming", "closed"];

export const SEMINAR_FILTER_ALL_LABEL = "전체";

/** 카드 한 장에 필요한 설명회와 표시 상태 */
export interface SeminarItem {
  seminar: AcademySeminar;
  status: SeminarStatus;
}

export interface SeminarMonthGroup {
  label: string;
  items: SeminarItem[];
}

/** scheduledAt 내림차순으로 정렬하고 상태 칩으로 거른다. */
export function visibleSeminarItems(
  seminars: readonly AcademySeminar[],
  filter: SeminarStatus | null,
  now: Date,
): SeminarItem[] {
  const items = seminars
    .map((seminar): SeminarItem => ({ seminar, status: academySeminarDisplayStatus(seminar, now) }))
    .sort((a, b) => b.seminar.scheduledAt.getTime() - a.seminar.scheduledAt.getTime());
  return filter === null ? items : items.filter((item) => item.status === filter);
}

/** 월 라벨(예: 2월 설명회)로 묶는다. 올해가 아니면 연도를 붙인다. */
export function groupSeminarsByMonth(items: readonly SeminarItem[], now: Date): SeminarMonthGroup[] {
  const thisYear = now.getFullYear();
  const groups = new Map<string, SeminarItem[]>();
  for (const item of items) {
    const at = item.seminar.scheduledAt;
    const month = at.getMonth() + 1;
    const label = at.getFullYear() === thisYear ? `${month}월 설명회` : `${at.getFullYear()}년 ${month}월 설명회`;
    groups.set(label, [...(groups.get(label) ?? []), item]);
  }
  return Array.from(groups, ([label, groupItems]) => ({ label, items: groupItems }));
}

const HOURS_PER_HALF_DAY = 12;
const TWO_DIGITS = 2;

export function twoDigits(value: number): string {
  return String(value).padStart(TWO_DIGITS, "0");
}

/** 앱 formatKoreanTime: `오후 2:05` */
export function formatKoreanTime(time: Date): string {
  const hour24 = time.getHours();
  const hour12 = hour24 % HOURS_PER_HALF_DAY === 0 ? HOURS_PER_HALF_DAY : hour24 % HOURS_PER_HALF_DAY;
  return `${hour24 < HOURS_PER_HALF_DAY ? "오전" : "오후"} ${hour12}:${twoDigits(time.getMinutes())}`;
}

const DAYS_PER_WEEK = 7;
const MONDAY_OFFSET = 6;

/** 월요일부터 시작하는 요일 목록(weekdayLabels)에서의 자리 */
export function mondayFirstWeekdayIndex(date: Date): number {
  return (date.getDay() + MONDAY_OFFSET) % DAYS_PER_WEEK;
}

/** 경로의 `:seminarId` 등을 양의 정수로 읽는다. 아니면 null */
export function parseSeminarRouteId(value: string | undefined | null): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const id = Number.parseInt(value, 10);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
