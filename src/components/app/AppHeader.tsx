import type { ReactNode } from "react";
import Logo from "@/components/Logo";
import { ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

interface AppHeaderProps {
  title: string;
  /** 생략하면 이전 화면으로 돌아간다. */
  onBack?: () => void;
  /** 탭 루트처럼 뒤로가기가 없는 화면에서 false. */
  showBack?: boolean;
  /** 오른쪽 액션 영역 */
  trailing?: ReactNode;
  /** 하단 구분선 표시 여부 */
  divider?: boolean;
  /** 뒤로가기 옆(없으면 왼쪽 끝)에 작은 로고를 표시한다. */
  showLogo?: boolean;
  className?: string;
}

/**
 * 앱 SubPageAppBar 와 같은 하위 화면 헤더.
 * 높이 56px, 가운데 정렬 제목(16px SemiBold), 왼쪽 chevron(28px), 하단 1px 구분선.
 */
const AppHeader = ({
  title,
  onBack,
  showBack = true,
  trailing,
  divider = true,
  showLogo = false,
  className,
}: AppHeaderProps) => {
  const navigate = useNavigate();

  return (
    <header className={cn("sticky top-0 z-40", className)}>
      <div
        className={cn(
          "relative mx-auto flex h-14 max-w-lg items-center justify-center bg-white",
          divider && "border-b border-app-gray-100",
        )}
      >
        {showBack && (
          <button
            type="button"
            aria-label="뒤로가기"
            onClick={onBack ?? (() => navigate(-1))}
            className="absolute left-1 flex h-11 w-11 items-center justify-center text-app-gray-800"
          >
            <ChevronLeft className="h-7 w-7" strokeWidth={1.75} />
          </button>
        )}
        {showLogo && (
          <div className={cn("absolute", showBack ? "left-12" : "left-5")}>
            <Logo size="sm" showText={false} />
          </div>
        )}
        <h1
          className={cn(
            "truncate text-title-md font-semibold text-app-gray-900",
            showLogo ? "max-w-[calc(100%-11rem)]" : "max-w-[calc(100%-6rem)]",
          )}
        >
          {title}
        </h1>
        {trailing && (
          <div className="absolute right-2 flex items-center">{trailing}</div>
        )}
      </div>
    </header>
  );
};

export default AppHeader;
