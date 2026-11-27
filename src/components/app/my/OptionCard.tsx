import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface OptionCardProps {
  /** 24px 아이콘. 앱 에셋 이미지 경로 또는 임의 노드 */
  icon: string | ReactNode;
  title: string;
  description: string;
  onClick: () => void;
  /** 선택형 카드일 때만 넘긴다. true면 green2 테두리·연한 green2 배경. */
  selected?: boolean;
  /** 오른쪽 끝 보조 요소 */
  trailing?: ReactNode;
  /** 아직 열지 않은 선택지: 회색으로 흐려지고 눌리지 않으며 "준비 중"이 붙는다. */
  disabled?: boolean;
}

/** 앱 유형 선택 카드(_UserTypeCard·_PathCard): 높이 78px, radius 12px, 46px 원형 아이콘 자리 */
const OptionCard = ({ icon, title, description, onClick, selected, trailing, disabled = false }: OptionCardProps) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-pressed={selected}
    className={cn(
      "flex min-h-[78px] w-full touch-manipulation items-center rounded-xl border px-5 py-3 text-left transition-colors",
      disabled
        ? "cursor-not-allowed border-app-gray-100 bg-app-gray-50"
        : selected
          ? "border-app-green2 bg-app-green2/[0.12]"
          : "border-app-gray-100 bg-white active:bg-app-gray-50",
    )}
  >
    <span
      className={cn(
        "flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-app-gray-50 text-app-green2",
        disabled && "opacity-40",
      )}
    >
      {typeof icon === "string" ? (
        <img src={icon} alt="" className="h-6 w-6 object-contain" />
      ) : (
        icon
      )}
    </span>
    <span className="ml-4 min-w-0 flex-1">
      <span
        className={cn(
          "block text-title-md font-semibold",
          disabled ? "text-app-gray-400" : "text-app-gray-900",
        )}
      >
        {title}
      </span>
      <span className={cn("mt-1 block text-body-sm", disabled ? "text-app-gray-400" : "text-app-gray-700")}>
        {description}
      </span>
    </span>
    {disabled ? <span className="text-body-sm text-app-gray-400">준비 중</span> : trailing}
  </button>
);

export default OptionCard;
