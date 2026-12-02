import type { ReactNode } from "react";
import Logo from "@/components/Logo";
import { ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface AcademyPageHeaderProps {
  title: string;
  /** 생략하면 이전 화면으로 돌아간다. */
  onBack?: () => void;
  /** 오른쪽 36×36 영역에 놓을 요소. 없으면 빈 칸으로 제목을 가운데 맞춘다. */
  trailing?: ReactNode;
  /** 뒤로가기 옆에 작은 로고를 표시한다. */
  showLogo?: boolean;
}

/**
 * 앱 AcademyPageHeader 와 같은 학원 화면 헤더.
 * 높이 48px + 하단 1px 선, 36px 뒤로가기(chevron 28px), 가운데 제목(16px Medium).
 */
const AcademyPageHeader = ({ title, onBack, trailing, showLogo = false }: AcademyPageHeaderProps) => {
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-app-gray-100 bg-white">
      <div className="relative mx-auto flex h-12 max-w-lg items-center px-2">
        {showLogo && (
          <div className="absolute left-12">
            <Logo size="sm" showText={false} />
          </div>
        )}
        <button
          type="button"
          aria-label="뒤로가기"
          onClick={onBack ?? (() => navigate(-1))}
          className="flex h-9 w-9 shrink-0 items-center justify-center text-app-gray-900"
        >
          <ChevronLeft className="h-7 w-7" strokeWidth={1.75} />
        </button>
        <h1 className="min-w-0 flex-1 truncate text-center text-title-md font-medium text-app-text">
          {title}
        </h1>
        {trailing ?? <div className="h-9 w-9 shrink-0" />}
      </div>
    </header>
  );
};

export default AcademyPageHeader;
