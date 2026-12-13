// 커뮤니티 화면 공통 부품. 앱 core/ui 의 ErrorRetryView · EmptyMessageText · MoreMenuButton ·
// AppConfirmDialog · SelectionCheckBox 에 해당한다.
import { useCallback, useState, type ReactNode } from "react";
import { Check, Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import MaskIcon from "@/components/app/community/MaskIcon";
import menuIcon from "@/assets/app/common/menu.png";
import { cn } from "@/lib/utils";

interface PageFrameProps {
  children: ReactNode;
  className?: string;
}

/** 화면 틀: 바깥 회색 배경, 안쪽 max-w-lg 흰 화면 */
export const PageFrame = ({ children, className }: PageFrameProps) => (
  <div className="min-h-screen min-h-dvh bg-app-shell">
    <div className={cn("mx-auto flex min-h-screen min-h-dvh max-w-lg flex-col bg-white", className)}>{children}</div>
  </div>
);

export const LoadingView = ({ className }: { className?: string }) => (
  <div className={cn("flex flex-1 items-center justify-center py-16", className)}>
    <Loader2 className="h-8 w-8 animate-spin text-app-green2" aria-label="불러오는 중" />
  </div>
);

interface ErrorRetryViewProps {
  message: string;
  onRetry?: () => void;
}

/** 불러오기 실패 안내. onRetry 가 있으면 `다시 시도` 버튼을 함께 보여 준다. */
export const ErrorRetryView = ({ message, onRetry }: ErrorRetryViewProps) => (
  <div className="flex flex-1 flex-col items-center justify-center px-6 py-16">
    <p className="text-center text-title-md text-app-gray-600">{message}</p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 h-10 rounded-full bg-app-green2 px-6 text-body-md font-medium text-white"
      >
        다시 시도
      </button>
    )}
  </div>
);

interface EmptyMessageTextProps {
  message: string;
  className?: string;
}

/** 가운데 정렬 빈 상태 문구 */
export const EmptyMessageText = ({ message, className }: EmptyMessageTextProps) => (
  <div className="flex flex-1 items-center justify-center px-6 py-16">
    <p className={cn("text-center text-body-md text-app-gray-600", className)}>{message}</p>
  </div>
);

export interface MoreMenuAction {
  label: string;
  onSelected: () => void;
}

interface MoreMenuButtonProps {
  actions: MoreMenuAction[];
  iconSize?: number;
  iconClassName?: string;
  className?: string;
}

/** ⋮ 아이콘을 누르면 actions 를 아래로 펼치는 메뉴 버튼 (글·댓글 공용) */
export const MoreMenuButton = ({
  actions,
  iconSize = 16,
  iconClassName = "bg-app-gray-500",
  className,
}: MoreMenuButtonProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" aria-label="더보기" className={cn("flex shrink-0 items-center", className)}>
        <MaskIcon src={menuIcon} size={iconSize} className={iconClassName} />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent
      align="end"
      className="min-w-[88px] rounded-xl border border-app-gray-100 bg-white p-0 py-2 shadow-none"
    >
      {actions.map((action) => (
        <DropdownMenuItem
          key={action.label}
          // 메뉴가 닫힌 뒤에 실행해야 이어서 뜨는 다이얼로그·시트와 포커스가 엉키지 않는다.
          onSelect={() => window.setTimeout(action.onSelected, 0)}
          className="h-8 cursor-pointer rounded-none px-3.5 py-0 text-body-md font-medium text-app-gray-800"
        >
          {action.label}
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  </DropdownMenu>
);

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  /** 확인 버튼 색. 기본은 빨간색(파괴적 확인). */
  confirmClassName?: string;
}

interface PendingConfirm {
  options: ConfirmOptions;
  resolve: (confirmed: boolean) => void;
}

const DESTRUCTIVE_CONFIRM_CLASS = "bg-app-error-bg text-app-error";

/**
 * 앱 showAppConfirmDialog 처럼 확인을 기다리는 다이얼로그.
 * `confirm(options)` 는 확인이면 true, 취소·바깥 탭이면 false 로 끝난다. `dialog` 를 화면에 그려 둔다.
 */
export function useConfirm(): { confirm: (options: ConfirmOptions) => Promise<boolean>; dialog: ReactNode } {
  const [pending, setPending] = useState<PendingConfirm | null>(null);

  const confirm = useCallback(
    (options: ConfirmOptions) => new Promise<boolean>((resolve) => setPending({ options, resolve })),
    [],
  );

  const finish = (confirmed: boolean) => {
    pending?.resolve(confirmed);
    setPending(null);
  };

  const dialog = (
    <AlertDialog open={pending !== null} onOpenChange={(open) => !open && finish(false)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{pending?.options.title}</AlertDialogTitle>
          <AlertDialogDescription>{pending?.options.message}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => finish(false)}>취소</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => finish(true)}
            className={pending?.options.confirmClassName ?? DESTRUCTIVE_CONFIRM_CLASS}
          >
            {pending?.options.confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { confirm, dialog };
}

interface SelectionCheckBoxProps {
  selected: boolean;
  /** 한 변 길이(px) */
  size?: number;
  /** 선택됐을 때 채움·테두리 색 클래스 */
  selectedClassName?: string;
}

const CHECK_ICON_RATIO = 16 / 22;

/** 다중 선택용 사각 체크박스 (기본 22px) */
export const SelectionCheckBox = ({
  selected,
  size = 22,
  selectedClassName = "border-app-main bg-app-main",
}: SelectionCheckBoxProps) => (
  <span
    aria-hidden
    className={cn(
      "flex shrink-0 items-center justify-center rounded-md border-[1.5px] transition-colors",
      selected ? selectedClassName : "border-app-gray-200 bg-white",
    )}
    style={{ width: size, height: size }}
  >
    {selected && <Check className="text-white" style={{ width: size * CHECK_ICON_RATIO, height: size * CHECK_ICON_RATIO }} />}
  </span>
);
