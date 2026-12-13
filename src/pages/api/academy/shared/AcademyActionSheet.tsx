// 앱 seminar/widgets/academy_action_sheet.dart
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { AcademyTintedIcon } from "./AcademyDashedBorder";
import { AcademySheetFrame } from "./AcademySheetFrame";

const ACTION_ICON_SIZE_PX = 20;

/** 액션시트 메뉴 한 줄 */
export interface AcademyActionItem {
  /** import 한 PNG 에셋 주소 (우선 사용, 단색으로 칠한다) */
  asset?: string;
  /** 에셋이 없을 때 쓰는 20px 아이콘 노드(lucide 등). 색은 글자색을 따른다. */
  icon?: ReactNode;
  label: string;
  /** 삭제 등 파괴적 동작이면 아이콘/글자를 빨간색으로 표시한다. */
  isDestructive?: boolean;
  onTap?: () => void;
}

interface AcademyActionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  items: readonly AcademyActionItem[];
}

/**
 * 카드 더보기 액션시트: 제목(16px Bold) + 아이콘·라벨 메뉴 줄(15px Medium, 줄 사이 1px 선).
 * 줄을 누르면 시트를 닫은 뒤 onTap 을 부른다. 명령형으로 띄우려면 useAcademyOverlays().showAcademyActionSheet.
 */
export const AcademyActionSheet = ({ open, onOpenChange, title, items }: AcademyActionSheetProps) => (
  <AcademySheetFrame open={open} onOpenChange={onOpenChange} label={title} className="px-5">
    <p className="truncate text-left text-[16px] font-bold leading-[22px] text-app-text">{title}</p>
    <div className="mt-2 overflow-y-auto pb-2">
      {items.map((item, index) => (
        <button
          key={item.label}
          type="button"
          onClick={() => {
            onOpenChange(false);
            // 시트가 닫힌 뒤에 실행해야 이어서 뜨는 다이얼로그와 포커스가 엉키지 않는다.
            if (item.onTap) window.setTimeout(item.onTap, 0);
          }}
          className={cn(
            "flex w-full items-center gap-3 py-3 text-left",
            index < items.length - 1 && "border-b border-app-gray-100",
            item.isDestructive ? "text-app-error" : "text-app-gray-800",
          )}
        >
          {item.asset ? (
            <AcademyTintedIcon asset={item.asset} size={ACTION_ICON_SIZE_PX} />
          ) : (
            <span className="flex h-5 w-5 shrink-0 items-center justify-center [&_svg]:h-5 [&_svg]:w-5">{item.icon}</span>
          )}
          <span
            className={cn(
              "min-w-0 flex-1 truncate text-[15px] font-medium leading-[22px]",
              item.isDestructive ? "text-app-error" : "text-app-text",
            )}
          >
            {item.label}
          </span>
        </button>
      ))}
    </div>
  </AcademySheetFrame>
);
