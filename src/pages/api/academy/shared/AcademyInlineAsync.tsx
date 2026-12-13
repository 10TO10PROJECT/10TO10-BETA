// 앱 widgets/academy_inline_async.dart (whenInline) + core/ui 의 AppLoadingView · ErrorRetryView · whenKeepingData
import type { ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { apiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";

/** 앱 AppLoadingView: 가운데 green2 로딩 표시 */
export const AcademyLoadingView = ({ className }: { className?: string }) => (
  <div className={cn("flex flex-1 items-center justify-center", className)}>
    <Loader2 className="h-8 w-8 animate-spin text-app-green2" aria-label="불러오는 중" />
  </div>
);

interface AcademyErrorRetryViewProps {
  message: string;
  onRetry?: () => void;
  className?: string;
}

/** 앱 ErrorRetryView: 불러오기 실패 안내. onRetry 가 있으면 `다시 시도` 버튼을 함께 보여 준다. */
export const AcademyErrorRetryView = ({ message, onRetry, className }: AcademyErrorRetryViewProps) => (
  <div className={cn("flex flex-1 flex-col items-center justify-center px-6", className)}>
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

interface AcademyAsyncProps<T> {
  query: UseQueryResult<T>;
  /** 받은 값이 있을 때 그린다. 다시 불러오는 중이거나 그 조회가 실패해도 이전 값을 계속 보여 준다. */
  children: (value: T) => ReactNode;
  /** 받은 값 없이 실패했을 때 */
  error: (error: unknown) => ReactNode;
  /** 받은 값이 없고 불러오는 중일 때. 생략하면 AcademyLoadingView. */
  loading?: () => ReactNode;
}

/** 앱 AsyncValue.whenKeepingData: 값이 있으면 값을, 없으면 오류 또는 로딩을 보여 준다. */
export function AcademyAsync<T>({ query, children, error, loading }: AcademyAsyncProps<T>): ReactNode {
  if (query.data !== undefined) return children(query.data);
  // 값 없이 오류에서 다시 시도하는 동안에는 로딩을 보여 준다.
  if (query.isError && !query.isFetching) return error(query.error);
  return loading ? loading() : <AcademyLoadingView />;
}

interface AcademyInlineAsyncProps<T> {
  query: UseQueryResult<T>;
  /** 서버 메시지가 없을 때 보일 오류 문구 */
  errorMessage: string;
  /** 생략하면 query.refetch() */
  onRetry?: () => void;
  children: (value: T) => ReactNode;
}

/**
 * 앱 AsyncValue.whenInline: 지점 선택기 아래 스크롤 영역에 끼워 넣는 비동기 표시.
 * 로딩·오류 표시에 위아래 40px 여백을 둔다.
 */
export function AcademyInlineAsync<T>({ query, errorMessage, onRetry, children }: AcademyInlineAsyncProps<T>): ReactNode {
  return (
    <AcademyAsync
      query={query}
      loading={() => <AcademyLoadingView className="py-10" />}
      error={(error) => (
        <AcademyErrorRetryView
          className="py-10"
          message={apiErrorMessage(error, errorMessage)}
          onRetry={onRetry ?? (() => void query.refetch())}
        />
      )}
    >
      {children}
    </AcademyAsync>
  );
}
