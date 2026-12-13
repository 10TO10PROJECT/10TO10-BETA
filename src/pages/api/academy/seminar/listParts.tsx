// 앱 academy_seminar_page.dart 의 위젯: 상태 필터 줄 · 월별 타임라인(날짜 열 + 세로선 + 카드)
import clockIcon from "@/assets/app/common/clock.png";
import locationIcon from "@/assets/app/common/location.png";
import { weekdayLabels } from "@/lib/api/academyValueLabels";
import type { AcademySeminar } from "@/lib/api/academySeminar";
import {
  AcademyFilterChip,
  AcademyPalette,
  AcademyTintedIcon,
  AppColors,
  acaText,
} from "@/pages/api/academy/shared";
import {
  SEMINAR_FILTERS,
  SEMINAR_FILTER_ALL_LABEL,
  SEMINAR_STATUS_LABELS,
  formatKoreanTime,
  mondayFirstWeekdayIndex,
  type SeminarItem,
  type SeminarMonthGroup,
  type SeminarStatus,
} from "./listModel";

/** 앱 AppPalette.secondary80 / AppColors.blue (진행 중 배지) */
const ONGOING_BADGE_BG = "#DFF5FF";
const ONGOING_BADGE_FG = "#15BDFF";

const STATUS_BADGE_COLORS: Record<SeminarStatus, { background: string; foreground: string }> = {
  ongoing: { background: ONGOING_BADGE_BG, foreground: ONGOING_BADGE_FG },
  upcoming: { background: AppColors.mint, foreground: AppColors.green2 },
  closed: { background: AppColors.gray50, foreground: AcademyPalette.textMuted },
};

const TIMELINE_TEXT_LINE_HEIGHT = 1.2;
const CARD_TITLE_LINE_HEIGHT = 1.35;

interface SeminarFilterBarProps {
  filter: SeminarStatus | null;
  onSelect: (filter: SeminarStatus | null) => void;
}

/** 전체 / 진행 중 / 예정 / 종료 필터 칩 줄 */
export const SeminarFilterBar = ({ filter, onSelect }: SeminarFilterBarProps) => (
  <div className="flex gap-2">
    {SEMINAR_FILTERS.map((option) => (
      <AcademyFilterChip
        key={option ?? "all"}
        label={option === null ? SEMINAR_FILTER_ALL_LABEL : SEMINAR_STATUS_LABELS[option]}
        isSelected={filter === option}
        onTap={() => onSelect(option)}
      />
    ))}
  </div>
);

const InfoLine = ({ asset, text }: { asset: string; text: string }) => (
  <div className="flex items-center gap-1.5">
    <AcademyTintedIcon asset={asset} size={14} color={AcademyPalette.textMuted} />
    <span className="min-w-0 flex-1 truncate" style={acaText(12.5, 400, AcademyPalette.textSub)}>
      {text}
    </span>
  </div>
);

interface SeminarCardProps {
  item: SeminarItem;
  onTap: () => void;
}

/** 설명회 카드 — 누르면 액션시트 */
const SeminarCard = ({ item, onTap }: SeminarCardProps) => {
  const { seminar, status } = item;
  const badge = STATUS_BADGE_COLORS[status];

  return (
    <button
      type="button"
      onClick={onTap}
      className="flex w-full flex-col items-start rounded-xl border border-app-gray-100 bg-white p-3.5 text-left"
    >
      <span
        className="inline-flex h-5 items-center justify-center rounded-full px-2"
        style={{ backgroundColor: badge.background }}
      >
        <span style={acaText(10.5, 700, badge.foreground)}>{SEMINAR_STATUS_LABELS[status]}</span>
      </span>
      <span className="mt-2" style={acaText(15, 700, AcademyPalette.text, { height: CARD_TITLE_LINE_HEIGHT })}>
        {seminar.title}
      </span>
      <span className="mt-1.5" style={acaText(13, 500, AcademyPalette.text)}>
        {`${seminar.applicationCount} / ${seminar.capacity}명 신청`}
      </span>
      <div className="mt-2.5 w-full">
        <InfoLine asset={clockIcon} text={formatKoreanTime(seminar.scheduledAt)} />
      </div>
      {seminar.location.length > 0 && (
        <div className="mt-1.5 w-full">
          <InfoLine asset={locationIcon} text={seminar.location} />
        </div>
      )}
    </button>
  );
};

interface TimelineRowProps extends SeminarCardProps {
  isLast: boolean;
}

/** 날짜 열(일 · 요일 · 세로선) + 카드 */
const TimelineRow = ({ item, isLast, onTap }: TimelineRowProps) => {
  const at = item.seminar.scheduledAt;
  return (
    <div className="flex items-stretch gap-2.5">
      <div className="flex w-9 shrink-0 flex-col items-center">
        <span
          style={{ ...acaText(14, 600, AppColors.gray900, { height: TIMELINE_TEXT_LINE_HEIGHT }) }}
        >
          {at.getDate()}
        </span>
        <span style={acaText(12, 500, AppColors.gray700, { height: TIMELINE_TEXT_LINE_HEIGHT })}>
          {weekdayLabels[mondayFirstWeekdayIndex(at)]}
        </span>
        {!isLast && <div className="mt-1.5 w-px flex-1 bg-app-gray-100" />}
      </div>
      <div className="min-w-0 flex-1">
        <SeminarCard item={item} onTap={onTap} />
      </div>
    </div>
  );
};

interface SeminarTimelineProps {
  groups: readonly SeminarMonthGroup[];
  onTap: (seminar: AcademySeminar) => void;
}

/** 월별로 묶은 설명회 타임라인 */
export const SeminarTimeline = ({ groups, onTap }: SeminarTimelineProps) => (
  <div className="flex flex-col items-stretch">
    {groups.map((group, groupIndex) => (
      <section key={group.label} className={groupIndex > 0 ? "mt-7" : undefined}>
        <h2 style={acaText(16, 700, AcademyPalette.text)}>{group.label}</h2>
        <div className="mt-3.5 flex flex-col gap-3">
          {group.items.map((item, index) => (
            <TimelineRow
              key={item.seminar.id}
              item={item}
              isLast={index === group.items.length - 1}
              onTap={() => onTap(item.seminar)}
            />
          ))}
        </div>
      </section>
    ))}
  </div>
);
