// 앱 academy_tokens.dart 의 AcademyDashedBorder · AcademyTintedIcon.
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface AcademyDashedBorderProps {
  children: ReactNode;
  /** 점선 색(hex) */
  color: string;
  radius: number;
  strokeWidth?: number;
  /** 점선 한 칸 길이 */
  dashLength?: number;
  /** 점선 사이 간격 */
  gapLength?: number;
  className?: string;
}

/** 자식 둘레에 점선 테두리를 그린다. CSS dashed 는 칸·간격을 정할 수 없어 SVG 로 그린다. */
export const AcademyDashedBorder = ({
  children,
  color,
  radius,
  strokeWidth = 1,
  dashLength = 4,
  gapLength = 4,
  className,
}: AcademyDashedBorderProps) => (
  <div className={cn("relative", className)}>
    {children}
    {/* svg 를 선 굵기의 절반만큼 안으로 넣어, 선의 바깥 가장자리가 자식 테두리와 맞게 한다. */}
    <svg
      aria-hidden
      className="pointer-events-none absolute overflow-visible"
      style={{
        inset: strokeWidth / 2,
        width: `calc(100% - ${strokeWidth}px)`,
        height: `calc(100% - ${strokeWidth}px)`,
      }}
    >
      <rect
        width="100%"
        height="100%"
        rx={Math.max(radius - strokeWidth / 2, 0)}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeDasharray={`${dashLength} ${gapLength}`}
      />
    </svg>
  </div>
);

interface AcademyTintedIconProps {
  /** import 한 PNG 에셋 주소 */
  asset: string;
  size: number;
  /** 칠할 색(hex). 생략하면 현재 글자색(currentColor)을 따른다. */
  color?: string;
  className?: string;
}

/** PNG 아이콘을 단색으로 칠해 표시한다 (앱 ColorFiltered + Image.asset). */
export const AcademyTintedIcon = ({ asset, size, color, className }: AcademyTintedIconProps) => (
  <span
    aria-hidden
    className={cn("inline-block shrink-0", className)}
    style={{
      width: size,
      height: size,
      backgroundColor: color ?? "currentColor",
      WebkitMaskImage: `url(${asset})`,
      maskImage: `url(${asset})`,
      WebkitMaskSize: "contain",
      maskSize: "contain",
      WebkitMaskRepeat: "no-repeat",
      maskRepeat: "no-repeat",
      WebkitMaskPosition: "center",
      maskPosition: "center",
    }}
  />
);
