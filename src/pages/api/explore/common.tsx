// 탐색 영역 화면들이 같이 쓰는 작은 부품 (앱 core/ui 의 AppLoadingView·ErrorRetryView·EmptyMessageText 등).
import { useState, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** react-query 기본값 대신 앱(riverpod)처럼 재시도·포커스 재조회 없이 읽는다. */
export const APP_QUERY_OPTIONS = { retry: false, refetchOnWindowFocus: false } as const;

export const LoadingView = ({ className }: { className?: string }) => (
  <div className={cn("flex h-full min-h-40 items-center justify-center", className)}>
    <Loader2 className="h-8 w-8 animate-spin text-app-green2" />
  </div>
);

interface ErrorRetryViewProps {
  message: string;
  onRetry?: () => void;
}

/** 가운데 안내 문구와 (있으면) '다시 시도' 버튼 */
export const ErrorRetryView = ({ message, onRetry }: ErrorRetryViewProps) => (
  <div className="flex h-full min-h-40 flex-col items-center justify-center px-6 text-center">
    <p className="text-title-md text-app-gray-600">{message}</p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-md bg-app-green2 px-4 py-2 text-body-md font-medium text-white"
      >
        다시 시도
      </button>
    )}
  </div>
);

export const EmptyMessageText = ({ children }: { children: ReactNode }) => (
  <div className="flex h-full min-h-40 items-center justify-center px-5 text-center text-body-md text-app-text-sub">
    {children}
  </div>
);

interface NetworkImageProps {
  url: string | null;
  placeholder: ReactNode;
  className?: string;
}

/** 앱 NetworkImageOrPlaceholder: 주소가 없거나 불러오지 못하면 placeholder 를 보여 준다. */
export const NetworkImage = ({ url, placeholder, className }: NetworkImageProps) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (!url || failedUrl === url) return <>{placeholder}</>;
  return (
    <img
      src={url}
      alt=""
      className={cn("h-full w-full object-cover", className)}
      onError={() => setFailedUrl(url)}
    />
  );
};

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  /** 화면 낭독기용 제목 */
  title: string;
  className?: string;
  children: ReactNode;
}

/** 앱 showModalBottomSheet: 아래에서 올라오는 시트. 바깥을 누르면 닫힌다. */
export const BottomSheet = ({ open, onClose, title, className, children }: BottomSheetProps) => (
  <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-[70] bg-black/45" />
      <DialogPrimitive.Content
        aria-describedby={undefined}
        className={cn(
          "fixed inset-x-0 bottom-0 z-[70] mx-auto flex w-full max-w-lg flex-col overflow-hidden rounded-t-[20px] bg-white focus:outline-none",
          className,
        )}
      >
        <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  </DialogPrimitive.Root>
);

const pad2 = (value: number): string => String(value).padStart(2, "0");

/** API 월 값 `2026-07` */
export const formatApiMonth = (date: Date): string => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;

/** API 날짜 값 `2026-07-01` */
export const formatApiDate = (date: Date): string => `${formatApiMonth(date)}-${pad2(date.getDate())}`;

/** 값이 없거나 공백뿐이면 null */
export const orNull = (value: string | null | undefined): string | null =>
  value === null || value === undefined || value.trim() === "" ? null : value;
