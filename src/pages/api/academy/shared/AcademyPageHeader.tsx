// 앱 widgets/academy_page_header.dart
import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

const DEFAULT_HEADER_HEIGHT_PX = 48;

interface AcademyPageHeaderProps {
  title: string;
  /** 오른쪽 36×36 영역에 놓을 요소. 없으면 빈 칸으로 제목을 가운데 맞춘다. */
  trailing?: ReactNode;
  /** false 면 뒤로가기를 막는다(저장 중 등). */
  backEnabled?: boolean;
  /** 하단 구분선(1px)을 포함한 바 높이 */
  height?: number;
  /** 뒤로가기 동작. 없으면 `navigate(-1)`. 변경 사항 확인을 거치려면 여기서 처리한다. */
  onBack?: () => void;
}

/** 학원 화면 상단 헤더 (36px 뒤로가기 · 가운데 제목 16px Medium · 오른쪽 버튼 또는 빈 칸). 화면 위에 붙어 있다. */
export const AcademyPageHeader = ({
  title,
  trailing,
  backEnabled = true,
  height = DEFAULT_HEADER_HEIGHT_PX,
  onBack,
}: AcademyPageHeaderProps) => {
  const navigate = useNavigate();

  return (
    <header
      className="sticky top-0 z-40 box-border flex shrink-0 items-center border-b border-app-gray-100 bg-white px-2"
      style={{ height }}
    >
      <button
        type="button"
        aria-label="뒤로가기"
        disabled={!backEnabled}
        onClick={onBack ?? (() => navigate(-1))}
        className="flex h-9 w-9 shrink-0 items-center justify-center text-app-gray-900"
      >
        <ChevronLeft size={28} strokeWidth={1.75} />
      </button>
      <h1 className="min-w-0 flex-1 text-center text-title-md font-medium text-app-text">{title}</h1>
      {trailing ?? <div className="h-9 w-9 shrink-0" />}
    </header>
  );
};

interface AcademyHeaderIconButtonProps {
  /** lucide 아이콘 등. size 는 호출부가 아이콘에 직접 준다(앱의 size 인자). */
  icon: ReactNode;
  onTap: () => void;
  /** 화면 낭독기용 이름 */
  label: string;
}

/** AcademyPageHeader 오른쪽에 놓는 36×36 아이콘 버튼 */
export const AcademyHeaderIconButton = ({ icon, onTap, label }: AcademyHeaderIconButtonProps) => (
  <button
    type="button"
    aria-label={label}
    onClick={onTap}
    className="flex h-9 w-9 shrink-0 items-center justify-center text-app-gray-900"
  >
    {icon}
  </button>
);
