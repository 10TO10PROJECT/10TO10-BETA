// 시간표 화면의 바텀시트: 학생 선택, 직접 추가한 일정, 승인 대기 강좌.
import type { ReactNode } from "react";
import { Check, Plus, RefreshCw } from "lucide-react";
import type { ParentChild, TimetableEnrolledCourse, TimetableEntry } from "@/lib/api/timetable";
import { BottomSheetFrame, SheetButton } from "./parts";

const DEFAULT_PENDING_LABEL = "승인 대기";

interface StudentSheetRowProps {
  label: string;
  caption?: string | null;
  leading?: ReactNode;
  trailing?: ReactNode;
  onClick: () => void;
}

const StudentSheetRow = ({ label, caption, leading, trailing, onClick }: StudentSheetRowProps) => (
  <button type="button" onClick={onClick} className="flex h-[52px] w-full shrink-0 items-center text-left">
    {leading && <span className="mr-1.5 flex shrink-0 text-app-gray-800">{leading}</span>}
    <span className="truncate text-title-md font-medium text-app-gray-900">{label}</span>
    {caption && <span className="ml-1.5 shrink-0 text-body-md text-app-gray-500">{caption}</span>}
    <span className="flex-1" />
    {trailing}
  </button>
);

interface StudentSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  students: readonly ParentChild[];
  selectedId: number | null;
  loadFailed: boolean;
  onRetry: () => void;
  onSelect: (child: ParentChild) => void;
  onAdd: () => void;
}

/** 학생 선택·추가 시트 */
export const StudentSheet = ({
  open,
  onOpenChange,
  students,
  selectedId,
  loadFailed,
  onRetry,
  onSelect,
  onAdd,
}: StudentSheetProps) => (
  <BottomSheetFrame open={open} onOpenChange={onOpenChange} label="학생 선택" className="max-h-[70vh]">
    <p className="text-title-lg font-semibold text-app-gray-900">학생 선택</p>
    <div className="mt-3 min-h-0 flex-1 overflow-y-auto">
      {loadFailed && students.length === 0 && (
        <StudentSheetRow
          label="학생 목록을 불러오지 못했어요"
          caption="다시 시도"
          leading={<RefreshCw className="h-5 w-5" />}
          onClick={onRetry}
        />
      )}
      {students.map((child) => (
        <div key={child.id} className="border-b border-app-gray-100">
          <StudentSheetRow
            label={child.displayName}
            caption={child.gradeLabel}
            trailing={child.id === selectedId ? <Check className="h-5 w-5 text-app-green2" /> : undefined}
            onClick={() => onSelect(child)}
          />
        </div>
      ))}
    </div>
    <StudentSheetRow label="학생 추가" leading={<Plus className="h-5 w-5" />} onClick={onAdd} />
  </BottomSheetFrame>
);

interface SheetSummaryProps {
  title: string;
  organizationName: string | null | undefined;
  scheduleText: string | null | undefined;
}

/** 시트 위쪽의 제목·학원명·시간 문구 */
const SheetSummary = ({ title, organizationName, scheduleText }: SheetSummaryProps) => {
  const academy = organizationName?.trim() ?? "";
  const schedule = scheduleText?.trim() ?? "";
  return (
    <>
      <p className="text-title-lg font-semibold text-app-gray-900">{title}</p>
      {academy !== "" && <p className="mt-1.5 text-body-md text-app-gray-700">{academy}</p>}
      {schedule !== "" && <p className="mt-1 text-body-md text-app-gray-500">{schedule}</p>}
    </>
  );
};

interface EntrySheetProps {
  entry: TimetableEntry | null;
  onClose: () => void;
  onDelete: (entry: TimetableEntry) => void;
  onEdit: (entry: TimetableEntry) => void;
}

/** 직접 추가한 일정 시트: 삭제·수정 */
export const EntrySheet = ({ entry, onClose, onDelete, onEdit }: EntrySheetProps) => (
  <BottomSheetFrame open={entry !== null} onOpenChange={(open) => !open && onClose()} label="일정">
    {entry && (
      <>
        <SheetSummary title={entry.title} organizationName={entry.organizationName} scheduleText={entry.scheduleText} />
        <div className="mt-5 flex gap-2">
          <SheetButton label="삭제하기" filled={false} onClick={() => onDelete(entry)} />
          <SheetButton label="수정하기" filled onClick={() => onEdit(entry)} />
        </div>
      </>
    )}
  </BottomSheetFrame>
);

interface PendingSheetProps {
  course: TimetableEnrolledCourse | null;
  onClose: () => void;
  onCancelEnrollment: (course: TimetableEnrolledCourse) => void;
}

/** 승인 대기 강좌 시트. 아직 승인 전이라 신청을 취소할 수 있다. */
export const PendingSheet = ({ course, onClose, onCancelEnrollment }: PendingSheetProps) => (
  <BottomSheetFrame
    open={course !== null}
    onOpenChange={(open) => !open && onClose()}
    label="승인 대기 강좌"
    showHandle={false}
  >
    {course && (
      <>
        <p className="mb-1 text-body-md font-semibold text-app-green2">{course.statusLabel ?? DEFAULT_PENDING_LABEL}</p>
        <SheetSummary title={course.title} organizationName={course.organizationName} scheduleText={course.scheduleText} />
        <p className="mt-2 text-body-sm text-app-gray-600">학원이 승인하면 MY CLASS에 추가돼요.</p>
        <div className="mt-5">
          <SheetButton label="신청 취소" filled={false} onClick={() => onCancelEnrollment(course)} />
        </div>
      </>
    )}
  </BottomSheetFrame>
);
