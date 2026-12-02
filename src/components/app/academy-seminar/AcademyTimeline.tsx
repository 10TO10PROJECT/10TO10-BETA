import type { ReactNode } from "react";

const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"] as const;

export interface MonthGroup<T> {
  label: string;
  items: T[];
}

/** 앱 _groupByMonth: 받은 순서를 유지한 채 "N월 설명회"(올해가 아니면 연도 포함)로 묶는다. */
export function groupByMonth<T>(items: readonly T[], getDate: (item: T) => Date): MonthGroup<T>[] {
  const thisYear = new Date().getFullYear();
  return items.reduce<MonthGroup<T>[]>((groups, item) => {
    const at = getDate(item);
    const label =
      at.getFullYear() === thisYear
        ? `${at.getMonth() + 1}월 설명회`
        : `${at.getFullYear()}년 ${at.getMonth() + 1}월 설명회`;
    const existing = groups.find((group) => group.label === label);
    if (!existing) return [...groups, { label, items: [item] }];
    return groups.map((group) => (group === existing ? { ...group, items: [...group.items, item] } : group));
  }, []);
}

/** 앱 formatKoreanTime: "오후 2:00" 형태의 시각. */
export function formatKoreanTime(date: Date): string {
  return date.toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit", hour12: true });
}

interface AcademyTimelineProps<T> {
  groups: MonthGroup<T>[];
  getDate: (item: T) => Date;
  getKey: (item: T) => string;
  renderCard: (item: T) => ReactNode;
}

/** 앱 월별 타임라인: 월 제목(16px Bold) 아래에 날짜 열(36px) + 세로선 + 카드. */
const AcademyTimeline = <T,>({ groups, getDate, getKey, renderCard }: AcademyTimelineProps<T>) => (
  <div className="space-y-7">
    {groups.map((group) => (
      <section key={group.label}>
        <h2 className="text-[16px] font-bold leading-[22px] text-app-text">{group.label}</h2>
        <div className="mt-3.5 space-y-3">
          {group.items.map((item, index) => {
            const at = getDate(item);
            const isLast = index === group.items.length - 1;
            return (
              <div key={getKey(item)} className="flex items-stretch gap-2.5">
                <div className="flex w-9 shrink-0 flex-col items-center">
                  <span className="text-[14px] font-semibold leading-[1.2] text-app-gray-900">{at.getDate()}</span>
                  <span className="text-[12px] font-medium leading-[1.2] text-app-gray-700">
                    {WEEKDAY_LABELS[at.getDay()]}
                  </span>
                  {!isLast && <span className="mt-1.5 w-px flex-1 bg-app-gray-100" />}
                </div>
                <div className="min-w-0 flex-1">{renderCard(item)}</div>
              </div>
            );
          })}
        </div>
      </section>
    ))}
  </div>
);

interface AcademySeminarCardProps {
  onClick: () => void;
  children: ReactNode;
}

/** 앱 _SeminarCard 틀: radius 12 · #ECEEF0 테두리 · 14px 패딩. */
export const AcademySeminarCard = ({ onClick, children }: AcademySeminarCardProps) => (
  <button
    type="button"
    onClick={onClick}
    className="block w-full rounded-xl border border-app-gray-100 bg-white p-3.5 text-left active:bg-app-gray-50"
  >
    {children}
  </button>
);

export default AcademyTimeline;
