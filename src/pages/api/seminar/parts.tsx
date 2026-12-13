// 설명회·예약·이벤트 화면이 함께 쓰는 표시용 부품. 앱 core/ui 의 같은 이름 위젯에 해당한다.
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageFrameProps {
  children: ReactNode;
  /** 안쪽 흰 영역에 덧붙일 클래스 */
  className?: string;
}

/** 페이지 틀: 바깥 회색 셸 + 가운데 흰 영역(세로로 화면을 채운다). */
export const PageFrame = ({ children, className }: PageFrameProps) => (
  <div className="min-h-screen min-h-dvh bg-app-shell">
    <div className={cn("mx-auto flex min-h-screen min-h-dvh max-w-lg flex-col bg-white", className)}>{children}</div>
  </div>
);

/** 앱 AppLoadingView: 가운데 green2 스피너. */
export const LoadingView = () => (
  <div className="flex flex-1 items-center justify-center py-16" role="status" aria-label="불러오는 중">
    <span className="h-9 w-9 animate-spin rounded-full border-4 border-app-green2 border-t-transparent" />
  </div>
);

interface ErrorRetryViewProps {
  message: string;
  /** 있으면 `다시 시도` 버튼을 함께 보여 준다. */
  onRetry?: () => void;
}

/** 앱 ErrorRetryView: 불러오기 실패 안내. */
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

interface LabelValueRowProps {
  label: string;
  value: string;
  /** 라벨 폭 클래스 (앱 기본 64px) */
  labelWidthClass?: string;
  labelColorClass?: string;
  valueColorClass?: string;
}

/** 앱 LabelValueRow: 고정 폭 라벨 + 남은 폭을 채우는 값 (14px). */
export const LabelValueRow = ({
  label,
  value,
  labelWidthClass = "w-16",
  labelColorClass = "text-app-gray-500",
  valueColorClass = "text-app-gray-900",
}: LabelValueRowProps) => (
  <div className="flex items-start text-body-md">
    <span className={cn("shrink-0", labelWidthClass, labelColorClass)}>{label}</span>
    <span className={cn("min-w-0 flex-1 whitespace-pre-line break-words", valueColorClass)}>{value}</span>
  </div>
);

interface ImageOrPlaceholderProps {
  url: string | null | undefined;
  placeholder: ReactNode;
  className?: string;
}

/** 앱 NetworkImageOrPlaceholder: 주소가 없거나 불러오지 못하면 placeholder 를 보여 준다. */
export const ImageOrPlaceholder = ({ url, placeholder, className }: ImageOrPlaceholderProps) => {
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

/** 경로 파라미터를 양의 정수 id 로 읽는다. 아니면 null. */
export function parseRouteId(value: string | undefined): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const id = Number.parseInt(value, 10);
  return Number.isSafeInteger(id) ? id : null;
}
