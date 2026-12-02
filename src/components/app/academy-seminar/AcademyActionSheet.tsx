import type { ReactNode } from "react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { AcademyTintedIcon } from "./AcademyUi";

export interface AcademyActionItem {
  /** 에셋 아이콘 경로(단색으로 칠해 표시). icon 보다 우선한다. */
  asset?: string;
  /** 에셋이 없을 때 쓰는 20px 아이콘 노드 */
  icon?: ReactNode;
  label: string;
  /** 삭제 등 파괴적 동작이면 빨간색으로 표시한다. */
  destructive?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

interface AcademySheetFrameProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 화면에는 보이지 않는 접근성용 제목 */
  label: string;
  children: ReactNode;
  className?: string;
}

/**
 * 앱 AcademySheetFrame: 위쪽 radius 24 흰 시트 + 손잡이(40×4) + 16px 간격.
 * 바깥을 누르면 닫히도록 shadcn Sheet 의 바깥 클릭 차단을 푼다.
 */
export const AcademySheetFrame = ({ open, onOpenChange, label, children, className }: AcademySheetFrameProps) => (
  <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent
      side="bottom"
      onInteractOutside={undefined}
      onPointerDownOutside={undefined}
      className={cn(
        "mx-auto flex max-h-[90vh] max-w-lg flex-col gap-0 rounded-t-[24px] border-0 bg-white px-0 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-3.5 [&>button]:hidden",
        className,
      )}
    >
      <SheetTitle className="sr-only">{label}</SheetTitle>
      <SheetDescription className="sr-only">{label}</SheetDescription>
      <div className="mx-auto mb-4 h-1 w-10 shrink-0 rounded-full bg-app-gray-100" />
      {children}
    </SheetContent>
  </Sheet>
);

interface AcademyActionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  items: AcademyActionItem[];
}

/** 앱 AcademyActionSheet: 제목(16px Bold) + 아이콘·라벨 메뉴 줄(15px Medium, 줄 사이 1px 선). */
const AcademyActionSheet = ({ open, onOpenChange, title, items }: AcademyActionSheetProps) => (
  <AcademySheetFrame open={open} onOpenChange={onOpenChange} label={title}>
    <div className="px-5">
      <p className="truncate text-[16px] font-bold leading-[22px] text-app-text">{title}</p>
      <div className="mt-2 pb-2">
        {items.map((item, index) => (
          <button
            key={item.label}
            type="button"
            disabled={item.disabled}
            onClick={() => {
              onOpenChange(false);
              item.onSelect();
            }}
            className={cn(
              "flex w-full items-center gap-3 py-3 text-left disabled:opacity-40",
              index < items.length - 1 && "border-b border-app-gray-100",
              item.destructive ? "text-app-error" : "text-app-gray-800",
            )}
          >
            {item.asset ? (
              <AcademyTintedIcon src={item.asset} size={20} />
            ) : (
              <span className="flex h-5 w-5 items-center justify-center [&_svg]:h-5 [&_svg]:w-5">{item.icon}</span>
            )}
            <span
              className={cn(
                "min-w-0 flex-1 truncate text-[15px] font-medium leading-[22px]",
                item.destructive ? "text-app-error" : "text-app-text",
              )}
            >
              {item.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  </AcademySheetFrame>
);

export default AcademyActionSheet;
