// 시간표·MY CLASS 화면이 같이 쓰는 부품. 앱의 AppLoadingView, ErrorRetryView, AppConfirmDialog,
// 바텀시트 틀, 시트 버튼에 해당한다.
import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface PageFrameProps {
  children: ReactNode;
}

/** 페이지 틀: 바깥 회색 배경 + 가운데 흰 본문(최대 폭 lg) */
export const PageFrame = ({ children }: PageFrameProps) => (
  <div className="min-h-screen min-h-dvh bg-app-shell">
    <div className="mx-auto flex min-h-screen min-h-dvh max-w-lg flex-col bg-white">{children}</div>
  </div>
);

export const LoadingView = () => (
  <div className="flex flex-1 items-center justify-center py-16">
    <Loader2 className="h-9 w-9 animate-spin text-app-green2" aria-label="불러오는 중" />
  </div>
);

interface ErrorRetryViewProps {
  message: string;
  onRetry?: () => void;
}

export const ErrorRetryView = ({ message, onRetry }: ErrorRetryViewProps) => (
  <div className="flex flex-1 flex-col items-center justify-center px-6 py-16">
    <p className="text-center text-title-md text-app-gray-600">{message}</p>
    {onRetry && (
      <Button type="button" className="mt-4" onClick={onRetry}>
        다시 시도
      </Button>
    )}
  </div>
);

interface BottomSheetFrameProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 화면에는 보이지 않는 접근성용 제목 */
  label: string;
  /** 위쪽 손잡이(40×4) 표시 여부 */
  showHandle?: boolean;
  className?: string;
  children: ReactNode;
}

/** 위쪽 radius 24 흰 바텀시트. 바깥을 누르면 닫힌다. */
export const BottomSheetFrame = ({
  open,
  onOpenChange,
  label,
  showHandle = true,
  className,
  children,
}: BottomSheetFrameProps) => (
  <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent
      side="bottom"
      onInteractOutside={undefined}
      onPointerDownOutside={undefined}
      className={cn(
        "mx-auto flex max-w-lg flex-col gap-0 rounded-t-[24px] border-0 bg-white px-5 pb-[calc(env(safe-area-inset-bottom)+1rem)] [&>button]:hidden",
        showHandle ? "pt-2.5" : "pt-5",
        className,
      )}
    >
      <SheetTitle className="sr-only">{label}</SheetTitle>
      <SheetDescription className="sr-only">{label}</SheetDescription>
      {showHandle && <div className="mx-auto mb-5 h-1 w-10 shrink-0 rounded-full bg-app-gray-200" />}
      {children}
    </SheetContent>
  </Sheet>
);

interface SheetButtonProps {
  label: string;
  /** true 면 회색 채움, false 면 외곽선 */
  filled: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export const SheetButton = ({ label, filled, disabled, onClick }: SheetButtonProps) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className={cn(
      "h-12 w-full rounded-lg text-body-md font-medium text-app-gray-800 disabled:opacity-50",
      filled ? "bg-app-gray-50" : "border border-app-gray-200 bg-white",
    )}
  >
    {label}
  </button>
);

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** 앱 AppConfirmDialog(radius 12, 버튼 radius 8, 확인 버튼 빨간색) */
export const ConfirmDialog = ({ open, title, message, confirmLabel, onConfirm, onCancel }: ConfirmDialogProps) => (
  <AlertDialog open={open} onOpenChange={(next) => !next && onCancel()}>
    <AlertDialogContent className="gap-0 rounded-xl">
      <AlertDialogTitle className="text-app-gray-900">{title}</AlertDialogTitle>
      <AlertDialogDescription>{message}</AlertDialogDescription>
      <AlertDialogFooter className="mt-[30px]">
        <AlertDialogCancel className="rounded-lg">취소</AlertDialogCancel>
        <AlertDialogAction className="rounded-lg bg-app-error-bg text-app-error" onClick={onConfirm}>
          {confirmLabel}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);
