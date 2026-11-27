import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type StatTone = "blue" | "yellow" | "mint";

const STAT_TONE: Record<StatTone, { background: string; icon: string }> = {
  blue: { background: "bg-app-blue-bg", icon: "text-app-blue" },
  yellow: { background: "bg-app-yellow-bg", icon: "text-app-yellow" },
  mint: { background: "bg-app-mint", icon: "text-app-green2" },
};

interface AcademyHomeStatCardProps {
  tone: StatTone;
  icon: LucideIcon;
  value: ReactNode;
  label: ReactNode;
  onClick: () => void;
}

/** 관리자 홈 요약 카드(WEB 전용 요소): radius 12 의 연한 색 배경 + 굵은 수치 + 보조 라벨. */
export const AcademyHomeStatCard = ({
  tone,
  icon: Icon,
  value,
  label,
  onClick,
}: AcademyHomeStatCardProps) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      "flex min-w-0 flex-col items-center rounded-xl px-2 py-4 text-center",
      STAT_TONE[tone].background,
    )}
  >
    <Icon className={cn("h-5 w-5", STAT_TONE[tone].icon)} />
    <span className="mt-2 text-headline font-bold text-app-text">{value}</span>
    <span className="mt-0.5 text-body-sm font-medium text-app-text-sub">{label}</span>
  </button>
);

export interface AcademyHomeMenuVisual {
  /** 앱 일러스트 경로. 없으면 icon 을 쓴다. */
  image?: string;
  /** 카드 한 변 대비 일러스트 너비(%) — 앱의 이미지 크기 / 카드 크기 비율 */
  imageWidthPercent?: number;
  /** 앱에 일러스트가 없는 메뉴용 아이콘 */
  icon?: LucideIcon;
}

interface AcademyHomeMenuCardProps extends AcademyHomeMenuVisual {
  label: string;
  /** true 면 앱처럼 흐리게(40%) 표시한다. 탭 동작은 호출부가 정한다. */
  dimmed?: boolean;
  onClick: () => void;
}

/**
 * 앱 학원 홈의 `_ManagementCard`: 정사각형 #F5F5F5 카드(radius 20) 가운데 일러스트,
 * 10px 아래에 14px Medium 라벨.
 */
export const AcademyHomeMenuCard = ({
  image,
  imageWidthPercent = 60,
  icon: Icon,
  label,
  dimmed = false,
  onClick,
}: AcademyHomeMenuCardProps) => (
  <button
    type="button"
    onClick={onClick}
    className={cn("flex min-w-0 flex-col items-center", dimmed && "opacity-40")}
  >
    <span className="flex aspect-square w-full items-center justify-center rounded-[20px] bg-app-gray-50">
      {image ? (
        <img
          src={image}
          alt=""
          className="object-contain"
          style={{ width: `${imageWidthPercent}%` }}
        />
      ) : (
        Icon && <Icon className="h-[38%] w-[38%] text-app-green2" strokeWidth={1.5} />
      )}
    </span>
    <span className="mt-2.5 text-body-md font-medium text-app-gray-900">{label}</span>
  </button>
);
