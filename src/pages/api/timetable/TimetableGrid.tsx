// 시간표 그리드. 가로: 월~일, 세로: 9시~자정, 행 높이 고정.
import { isPendingCourse, type TimetableEnrolledCourse, type TimetableEntry, type TimetableResponse } from "@/lib/api/timetable";
import { cn } from "@/lib/utils";
import {
  GRID_START_HOUR,
  GRID_TOTAL_MINUTES,
  WEEKDAY_LABELS,
  minutesFromGridStart,
  weekdayColumnIndex,
} from "./timeUtils";

const ROW_HEIGHT_PX = 48;
const MIN_BLOCK_HEIGHT_PX = 8;
const MINUTES_PER_HOUR = 60;
const NOON = 12;
const COLUMN_COUNT = WEEKDAY_LABELS.length;
const DEFAULT_PENDING_LABEL = "승인 대기";

/** 9시 ~ 12시(자정)까지 시간 라벨 (9, 10, 11, 12, 1, 2, ..., 12) */
const TIME_LABELS: readonly string[] = [
  ...Array.from({ length: NOON - GRID_START_HOUR + 1 }, (_, index) => String(GRID_START_HOUR + index)),
  ...Array.from({ length: NOON }, (_, index) => String(index + 1)),
];

interface BlockSpec {
  key: string;
  title: string;
  organizationName: string | null | undefined;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  /** 있으면 승인 대기 블록으로 그린다. */
  pendingLabel: string | null;
  onTap: () => void;
}

interface BlockRect {
  column: number;
  topPx: number;
  heightPx: number;
}

/** 블록 위치. 요일·시간을 못 읽거나 그리드 밖이면 null. */
function blockRect(spec: BlockSpec): BlockRect | null {
  const column = weekdayColumnIndex(spec.dayOfWeek);
  const startOffset = minutesFromGridStart(spec.startTime);
  const endOffset = minutesFromGridStart(spec.endTime);
  if (column === null || startOffset === null || endOffset === null) return null;
  if (endOffset <= startOffset) return null;

  const clippedStart = Math.min(Math.max(startOffset, 0), GRID_TOTAL_MINUTES);
  const clippedEnd = Math.min(Math.max(endOffset, 0), GRID_TOTAL_MINUTES);
  if (clippedEnd <= clippedStart) return null;

  const heightPx = ((clippedEnd - clippedStart) / MINUTES_PER_HOUR) * ROW_HEIGHT_PX;
  if (heightPx < MIN_BLOCK_HEIGHT_PX) return null;
  return { column, topPx: (clippedStart / MINUTES_PER_HOUR) * ROW_HEIGHT_PX, heightPx };
}

const TimetableBlock = ({ spec }: { spec: BlockSpec }) => {
  const rect = blockRect(spec);
  if (rect === null) return null;
  const academy = spec.organizationName?.trim() ?? "";
  const hasAcademy = academy !== "";
  const isPending = spec.pendingLabel !== null;

  return (
    <button
      type="button"
      onClick={spec.onTap}
      className={cn(
        "absolute flex flex-col items-stretch overflow-hidden p-1 text-left text-caption-ss",
        isPending ? "border border-app-green2 bg-white" : "bg-app-mint",
      )}
      style={{
        left: `${(rect.column / COLUMN_COUNT) * 100}%`,
        width: `${100 / COLUMN_COUNT}%`,
        top: rect.topPx,
        height: rect.heightPx,
      }}
    >
      {isPending && <span className="shrink-0 truncate font-semibold leading-[1.2] text-app-green2">{spec.pendingLabel}</span>}
      <span className="min-h-0 flex-1 overflow-hidden">
        <span
          className={cn(
            "break-all font-semibold leading-[1.25] text-app-gray-800",
            hasAcademy ? "line-clamp-3" : "line-clamp-4",
          )}
        >
          {spec.title}
        </span>
      </span>
      {hasAcademy && <span className="line-clamp-2 shrink-0 break-all font-normal leading-[1.2] text-app-gray-600">{academy}</span>}
    </button>
  );
};

interface TimetableGridProps {
  data: TimetableResponse;
  onEntryTap: (entry: TimetableEntry) => void;
  onCourseTap: (course: TimetableEnrolledCourse) => void;
}

function toBlockSpecs({ data, onEntryTap, onCourseTap }: TimetableGridProps): BlockSpec[] {
  const entryBlocks = data.entries.flatMap((entry) =>
    entry.schedules.map((slot, index) => ({
      dayOfWeek: slot.dayOfWeek,
      startTime: slot.startTime,
      endTime: slot.endTime,
      key: `entry-${entry.id}-${index}`,
      title: entry.title,
      organizationName: entry.organizationName,
      pendingLabel: null,
      onTap: () => onEntryTap(entry),
    })),
  );
  const courseBlocks = data.enrolledCourses.flatMap((course) =>
    course.schedules.map((slot, index) => ({
      dayOfWeek: slot.dayOfWeek,
      startTime: slot.startTime,
      endTime: slot.endTime,
      key: `course-${course.enrollmentId}-${index}`,
      title: course.title,
      organizationName: course.organizationName,
      pendingLabel: isPendingCourse(course) ? (course.statusLabel ?? DEFAULT_PENDING_LABEL) : null,
      onTap: () => onCourseTap(course),
    })),
  );
  return [...entryBlocks, ...courseBlocks];
}

const CELL_BORDER = "border-b border-r border-app-gray-100";

const TimetableGrid = (props: TimetableGridProps) => (
  <div className="overflow-hidden rounded">
    <div className="flex h-6">
      <div className={cn("w-[22px] shrink-0 border-l border-t", CELL_BORDER)} />
      {WEEKDAY_LABELS.map((label) => (
        <div
          key={label}
          className={cn("flex flex-1 items-center justify-center border-t text-body-sm text-app-gray-700", CELL_BORDER)}
        >
          {label}
        </div>
      ))}
    </div>
    <div className="relative">
      {TIME_LABELS.map((label, row) => (
        <div key={`${label}-${row}`} className="flex" style={{ height: ROW_HEIGHT_PX }}>
          <div
            className={cn(
              "flex w-[22px] shrink-0 items-center justify-center border-l text-caption-ss font-medium text-app-gray-600",
              CELL_BORDER,
            )}
          >
            {label}
          </div>
          {WEEKDAY_LABELS.map((day) => (
            <div key={day} className={cn("flex-1", CELL_BORDER)} />
          ))}
        </div>
      ))}
      <div className="absolute inset-y-0 left-[22px] right-0 overflow-hidden">
        {toBlockSpecs(props).map((spec) => (
          <TimetableBlock key={spec.key} spec={spec} />
        ))}
      </div>
    </div>
  </div>
);

export default TimetableGrid;
