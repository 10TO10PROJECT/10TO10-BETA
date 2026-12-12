// 앱 widgets/academy_filter_chip.dart
import { cn } from "@/lib/utils";

interface AcademyFilterChipProps {
  label: string;
  isSelected: boolean;
  onTap: () => void;
}

/** 목록 상단 필터 칩 (높이 24 · 13px SemiBold · 선택 시 진회색 채움) */
export const AcademyFilterChip = ({ label, isSelected, onTap }: AcademyFilterChipProps) => (
  <button
    type="button"
    aria-pressed={isSelected}
    onClick={onTap}
    className={cn(
      "inline-flex h-6 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-3 text-[13px] font-semibold leading-none",
      isSelected ? "bg-app-gray-800 text-white" : "bg-app-gray-50 text-app-gray-600",
    )}
  >
    {label}
  </button>
);
