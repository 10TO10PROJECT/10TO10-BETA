// 마이 영역 화면이 함께 쓰는 틀·상태 표시·확인 다이얼로그.
import type { ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import AppHeader from "@/components/app/AppHeader";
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
import { apiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";

/** react-query 키. 로그아웃·탈퇴 때는 캐시 전체를 비운다. */
export const myKeys = {
  main: ["api", "my", "main"] as const,
  profile: ["api", "my", "profile"] as const,
  posts: ["api", "my", "posts"] as const,
  comments: ["api", "my", "comments"] as const,
  savedPosts: (type: string) => ["api", "my", "saved-posts", type] as const,
  likedPostIds: ["api", "my", "liked-post-ids"] as const,
  bookmarkedAcademies: ["api", "my", "bookmarked-academies"] as const,
  coupons: (status: string) => ["api", "my", "coupons", status] as const,
  settings: ["api", "my", "settings"] as const,
  blockedUsers: ["api", "my", "blocked-users"] as const,
  faqs: ["api", "support", "faqs"] as const,
  inquiries: ["api", "support", "inquiries"] as const,
  me: ["api", "users", "me"] as const,
  children: ["api", "users", "children"] as const,
};

interface MySubPageProps {
  title: string;
  /** 생략하면 이전 화면으로 돌아간다. */
  onBack?: () => void;
  children: ReactNode;
}

/** 하위 화면 틀: 가운데 제목 헤더 + 흰 본문. 본문은 남은 높이를 채운다. */
export const MySubPage = ({ title, onBack, children }: MySubPageProps) => (
  <div className="min-h-screen bg-app-shell">
    <div className="mx-auto flex min-h-screen max-w-lg flex-col bg-white">
      <AppHeader title={title} onBack={onBack} />
      {children}
    </div>
  </div>
);

/** 앱 AppLoadingView: 가운데 green2 로딩 표시 */
export const LoadingView = ({ className }: { className?: string }) => (
  <div className={cn("flex flex-1 items-center justify-center py-10", className)} role="status" aria-label="불러오는 중">
    <Loader2 className="h-8 w-8 animate-spin text-app-green2" />
  </div>
);

interface ErrorRetryViewProps {
  message: string;
  onRetry?: () => void;
}

/** 앱 ErrorRetryView: 실패 안내 + `다시 시도` 버튼 */
export const ErrorRetryView = ({ message, onRetry }: ErrorRetryViewProps) => (
  <div className="flex flex-1 flex-col items-center justify-center px-6 py-10">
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

/** 앱 EmptyMessageText: 가운데 한 줄 안내 */
export const EmptyMessage = ({ message, className }: { message: string; className?: string }) => (
  <div className="flex flex-1 items-center justify-center px-5 py-10">
    <p className={cn("text-center text-body-md text-app-gray-500", className)}>{message}</p>
  </div>
);

interface AsyncListProps<T> {
  query: UseQueryResult<unknown>;
  /** 조회가 끝난 뒤 보여 줄 목록 */
  items: T[];
  renderItem: (item: T) => ReactNode;
  itemKey: (item: T) => string | number;
  emptyMessage: string;
  errorMessage?: string;
  /** true 면 항목 사이에 1px 구분선을 긋는다. */
  separated?: boolean;
  className?: string;
}

/** 앱 MyAsyncListBody: 목록 화면의 로딩 · 오류(다시 시도) · 빈 목록 · 데이터 상태를 한 번에 처리한다. */
export const AsyncList = <T,>({
  query,
  items,
  renderItem,
  itemKey,
  emptyMessage,
  errorMessage = "목록을 불러오지 못했어요.",
  separated = true,
  className,
}: AsyncListProps<T>) => {
  if (query.isPending) return <LoadingView />;
  if (query.isError) {
    return <ErrorRetryView message={apiErrorMessage(query.error, errorMessage)} onRetry={() => void query.refetch()} />;
  }
  if (items.length === 0) return <EmptyMessage message={emptyMessage} />;
  return (
    <ul className={cn("pb-6", separated && "divide-y divide-app-gray-100", className)}>
      {items.map((item) => (
        <li key={itemKey(item)}>{renderItem(item)}</li>
      ))}
    </ul>
  );
};

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  /** 확인 버튼 색. 기본은 앱처럼 붉은색(파괴적 확인). */
  confirmClassName?: string;
  cancelClassName?: string;
  footerClassName?: string;
}

/** 앱 AppConfirmDialog: 제목·설명 아래 취소 / 확인 버튼 */
export const ConfirmDialog = ({
  open,
  onOpenChange,
  title,
  message,
  confirmLabel,
  onConfirm,
  confirmClassName = "bg-app-error-bg text-app-error",
  cancelClassName,
  footerClassName,
}: ConfirmDialogProps) => (
  <AlertDialog open={open} onOpenChange={onOpenChange}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{message}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter className={footerClassName}>
        <AlertDialogCancel className={cancelClassName}>취소</AlertDialogCancel>
        <AlertDialogAction className={confirmClassName} onClick={onConfirm}>
          {confirmLabel}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);
