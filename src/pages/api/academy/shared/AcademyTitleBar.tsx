// 앱 widgets/academy_title_bar.dart
import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { AcademyPalette, acaText } from "./tokens";

const DEFAULT_SIDE_WIDTH_PX = 36;

type BackAlignment = "center" | "centerLeft" | "centerRight";

const BACK_ALIGNMENT_CLASS: Record<BackAlignment, string> = {
  center: "justify-center",
  centerLeft: "justify-start",
  centerRight: "justify-end",
};

interface AcademyTitleBarProps {
  title: string;
  /** 뒤로가기 영역 폭(높이는 36) */
  sideWidth?: number;
  /** 뒤로가기 영역 안에서 화살표 위치 */
  backAlignment?: BackAlignment;
  /** 제목 양옆 여백 */
  titleGap?: number;
  /** 오른쪽 요소. 없으면 sideWidth 폭의 빈 칸을 둔다. */
  trailing?: ReactNode;
  /** 웹 전용: 뒤로가기 동작. 없으면 `navigate(-1)`. */
  onBack?: () => void;
}

/** 굵은 제목(17px Bold)의 학원 화면 상단 바 (채팅 관리·알림). 화면 위에 붙어 있다. */
export const AcademyTitleBar = ({
  title,
  sideWidth = DEFAULT_SIDE_WIDTH_PX,
  backAlignment = "center",
  titleGap = 0,
  trailing,
  onBack,
}: AcademyTitleBarProps) => {
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 box-border flex h-12 shrink-0 items-center border-b border-app-gray-100 bg-white px-2">
      <button
        type="button"
        aria-label="뒤로가기"
        onClick={onBack ?? (() => navigate(-1))}
        className={cn("flex h-9 shrink-0 items-center text-app-text", BACK_ALIGNMENT_CLASS[backAlignment])}
        style={{ width: sideWidth }}
      >
        <ChevronLeft size={22} />
      </button>
      <h1
        className="min-w-0 flex-1 text-center"
        style={{ ...acaText(17, 700, AcademyPalette.text), marginLeft: titleGap, marginRight: titleGap }}
      >
        {title}
      </h1>
      {trailing ?? <div className="h-9 shrink-0" style={{ width: sideWidth }} />}
    </header>
  );
};
