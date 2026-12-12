// 학원 화면 틀과 앱 widgets/academy_fill_scroll_view.dart
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface AcademyPageFrameProps {
  children: ReactNode;
  /** 안쪽 흰 화면(세로 flex)에 더할 클래스. 탭 루트는 "pb-28" 을 준다. */
  className?: string;
  /** 웹 전용: 화면 아무 곳이나 눌렀을 때(열린 드롭다운 닫기 등) */
  onClick?: () => void;
}

/** 앱 Scaffold 에 해당하는 화면 틀: 바깥 회색 배경 + 안쪽 max-w-lg 흰 화면(세로 flex, 최소 화면 높이). */
export const AcademyPageFrame = ({ children, className, onClick }: AcademyPageFrameProps) => (
  <div className="min-h-screen min-h-dvh bg-app-shell">
    <div
      onClick={onClick}
      className={cn("mx-auto flex min-h-screen min-h-dvh max-w-lg flex-col bg-white", className)}
    >
      {children}
    </div>
  </div>
);

/**
 * 남은 높이를 채우는 영역. 오류·빈 화면을 가운데에 놓을 때 쓴다.
 * 웹은 문서 전체가 스크롤되므로(당겨서 새로고침 없음) 남은 높이를 채우는 세로 flex 로 대신한다.
 */
export const AcademyFillScrollView = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn("flex min-h-0 flex-1 flex-col", className)}>{children}</div>
);
