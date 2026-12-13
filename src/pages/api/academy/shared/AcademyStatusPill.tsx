// 앱 widgets/academy_status_pill.dart
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

interface AcademyStatusPillProps {
  label: string;
  /** 배경색(hex). 예: AcademyPalette.openBadgeBg */
  background: string;
  /** 글자 스타일. 예: acaText(11, 600, AcademyPalette.openBadgeText) */
  textStyle: CSSProperties;
  /** 지정하면 배지 폭을 이 값(px)으로 제한하고 라벨을 한 줄로 말줄임한다. */
  maxWidth?: number;
  className?: string;
}

/** 22px 높이의 둥근 상태 배지 (대기·확정·운영 중 등) */
export const AcademyStatusPill = ({ label, background, textStyle, maxWidth, className }: AcademyStatusPillProps) => (
  <span
    className={cn(
      "inline-flex h-[22px] shrink-0 items-center justify-center rounded-full px-2",
      maxWidth === undefined && "whitespace-nowrap",
      className,
    )}
    style={{ backgroundColor: background, maxWidth }}
  >
    <span className={cn(maxWidth !== undefined && "truncate")} style={textStyle}>
      {label}
    </span>
  </span>
);
