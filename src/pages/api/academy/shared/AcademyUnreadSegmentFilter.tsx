// 앱 widgets/academy_unread_segment_filter.dart
import { cn } from "@/lib/utils";

interface SegmentChipProps {
  label: string;
  isSelected: boolean;
  onTap: () => void;
}

const SegmentChip = ({ label, isSelected, onTap }: SegmentChipProps) => (
  <button
    type="button"
    aria-pressed={isSelected}
    onClick={onTap}
    className={cn(
      "flex h-8 flex-1 items-center justify-center rounded-full text-[12px] font-medium leading-none",
      isSelected ? "bg-app-gray-900 text-white" : "bg-app-gray-100 text-app-gray-600",
    )}
  >
    {label}
  </button>
);

interface AcademyUnreadSegmentFilterProps {
  /** 오른쪽 칸 문구 ('미응답', '안 읽음' 등) */
  unreadLabel: string;
  unreadOnly: boolean;
  /** 고른 칸이 오른쪽(안 읽은 것만)이면 true */
  onChanged: (unreadOnly: boolean) => void;
  /** 바깥 여백(앱의 padding 인자). Tailwind 클래스로 준다. 예: "px-4 py-3" */
  className?: string;
}

/** 전체 / unreadLabel 두 칸 세그먼트 필터 (학원 채팅 관리·알림) */
export const AcademyUnreadSegmentFilter = ({
  unreadLabel,
  unreadOnly,
  onChanged,
  className,
}: AcademyUnreadSegmentFilterProps) => (
  <div className={cn("flex gap-1.5", className)}>
    <SegmentChip label="전체" isSelected={!unreadOnly} onTap={() => onChanged(false)} />
    <SegmentChip label={unreadLabel} isSelected={unreadOnly} onTap={() => onChanged(true)} />
  </div>
);
