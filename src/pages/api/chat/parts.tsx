// 학부모 채팅 화면들이 함께 쓰는 작은 부품 (앱 AppLoadingView · ErrorRetryView · EmptyMessageText 등).
import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** 영역 가운데 로딩 표시 */
export const CenteredSpinner = ({ className }: { className?: string }) => (
  <div className={cn("flex flex-1 items-center justify-center", className)}>
    <div className="h-9 w-9 animate-spin rounded-full border-4 border-app-gray-100 border-t-app-green2" />
  </div>
);

/** 20px 작은 로딩 표시 (헤더 버튼·목록 안) */
export const SmallSpinner = () => (
  <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-app-gray-100 border-t-app-green2" />
);

interface ErrorRetryViewProps {
  message: string;
  onRetry?: () => void;
}

/** 불러오기 실패 안내. onRetry 가 있으면 `다시 시도` 버튼을 함께 보여 준다. */
export const ErrorRetryView = ({ message, onRetry }: ErrorRetryViewProps) => (
  <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
    <p className="text-title-md text-app-gray-600">{message}</p>
    {onRetry && (
      <Button className="mt-4 bg-app-green2 text-white hover:bg-app-green2/90" onClick={onRetry}>
        다시 시도
      </Button>
    )}
  </div>
);

interface EmptyMessageTextProps {
  children: ReactNode;
  className?: string;
}

/** 목록이 비었을 때 가운데에 보여 주는 한 줄 안내 문구 */
export const EmptyMessageText = ({ children, className }: EmptyMessageTextProps) => (
  <div className="flex flex-1 items-center justify-center px-6 text-center">
    <p className={cn("text-[14px] leading-5 text-app-text-sub", className)}>{children}</p>
  </div>
);

interface HeaderCheckButtonProps {
  enabled: boolean;
  loading?: boolean;
  onClick: () => void;
}

/** 헤더 오른쪽 확인(✓) 버튼. 누를 수 없을 때는 회색이다. */
export const HeaderCheckButton = ({ enabled, loading = false, onClick }: HeaderCheckButtonProps) => (
  <button
    type="button"
    aria-label="완료"
    disabled={!enabled}
    onClick={onClick}
    className="flex h-10 w-10 items-center justify-center"
  >
    {loading ? (
      <SmallSpinner />
    ) : (
      <Check className={cn("h-6 w-6", enabled ? "text-app-green2" : "text-app-gray-300")} />
    )}
  </button>
);

/** 하위 화면 공통 틀: 바깥 회색, 안쪽 흰 세로 배치 */
export const ChatSubPageFrame = ({ children }: { children: ReactNode }) => (
  <div className="min-h-screen bg-app-shell">
    <div className="mx-auto flex min-h-screen max-w-lg flex-col bg-white">{children}</div>
  </div>
);
