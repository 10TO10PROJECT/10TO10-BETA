// 앱 seminar/widgets/academy_sheet_frame.dart + showModalBottomSheet
import type { ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";

/** 하단 탭(z-60)보다 위에 뜨도록 하는 오버레이 층. 학원 다이얼로그·시트가 함께 쓴다. */
export const ACADEMY_OVERLAY_Z_CLASS = "z-[70]";

/** 앱 barrierColor: gray900 50% */
export const ACADEMY_BARRIER_CLASS = "fixed inset-0 bg-app-gray-900/50";

interface AcademySheetFrameProps {
  open: boolean;
  /** 바깥을 누르거나 Esc 를 누르면 false 로 불린다. */
  onOpenChange: (open: boolean) => void;
  /** 화면에는 보이지 않는 접근성용 제목 */
  label: string;
  children: ReactNode;
  /** 좌우 여백·최대 높이 등(앱의 padding·constraints). 예: "px-5", "max-h-[80vh]" */
  className?: string;
}

/**
 * 아래에서 올라오는 학원 시트의 공통 틀(모달 포함).
 * 위쪽이 둥근(24) 흰 배경 + 위 여백 14 + 손잡이(40×4) + 16px 간격 뒤에 children 을 쌓는다.
 */
export const AcademySheetFrame = ({ open, onOpenChange, label, children, className }: AcademySheetFrameProps) => (
  <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        className={cn(
          ACADEMY_BARRIER_CLASS,
          ACADEMY_OVERLAY_Z_CLASS,
          "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0",
        )}
      />
      <DialogPrimitive.Content
        aria-describedby={undefined}
        className={cn(
          "fixed inset-x-0 bottom-0 mx-auto flex max-h-[90dvh] w-full max-w-lg flex-col items-stretch overflow-hidden rounded-t-[24px] bg-white pb-[env(safe-area-inset-bottom)] pt-3.5 focus:outline-none",
          "data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom",
          ACADEMY_OVERLAY_Z_CLASS,
          className,
        )}
      >
        <DialogPrimitive.Title className="sr-only">{label}</DialogPrimitive.Title>
        <div className="mx-auto mb-4 h-1 w-10 shrink-0 rounded-full bg-app-gray-100" />
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  </DialogPrimitive.Root>
);
