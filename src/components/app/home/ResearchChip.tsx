import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ResearchChipProps {
  children: ReactNode;
  tone?: "gray" | "mint" | "blue";
  /** 줄 높이 18px (설명회 행). 기본은 14px. */
  tall?: boolean;
}

const TONE_CLASS: Record<NonNullable<ResearchChipProps["tone"]>, string> = {
  gray: "bg-app-gray-50 text-app-gray-800",
  mint: "border-[0.5px] border-app-primary-dark bg-app-mint text-app-gray-800",
  blue: "bg-app-blue text-white",
};

/** 앱 ResearchChip: radius 4px, 12px Medium 의 작은 라벨. */
const ResearchChip = ({ children, tone = "gray", tall = false }: ResearchChipProps) => (
  <span
    className={cn(
      "inline-flex items-center rounded px-2 py-px text-[12px] font-medium",
      tall ? "leading-[18px]" : "leading-[14px]",
      TONE_CLASS[tone],
    )}
  >
    {children}
  </span>
);

export default ResearchChip;
