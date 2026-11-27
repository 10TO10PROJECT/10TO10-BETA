import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FilterChipProps {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}

/**
 * 앱 ChatFilterChip 과 같은 필터 칩.
 * 높이 32px, radius 20px, 선택 시 #4A4A4A 배경 + 흰 글자, 미선택 시 #ECEEF0 배경 + #56585A 글자.
 */
const FilterChip = ({ selected, onClick, children, className }: FilterChipProps) => (
  <button
    type="button"
    aria-pressed={selected}
    onClick={onClick}
    className={cn(
      "inline-flex h-8 shrink-0 items-center justify-center whitespace-nowrap rounded-[20px] px-3 text-body-md font-semibold",
      selected ? "bg-app-gray-800 text-white" : "bg-app-gray-100 text-app-gray-700",
      className,
    )}
  >
    {children}
  </button>
);

export default FilterChip;
