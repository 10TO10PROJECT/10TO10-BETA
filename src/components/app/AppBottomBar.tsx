import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface AppBottomBarProps {
  children: ReactNode;
  className?: string;
}

/** 앱 AppBottomBar: 화면 하단에 고정되는 CTA 영역. 위쪽 1px 구분선, 좌우 20px·상하 12px 패딩. */
const AppBottomBar = ({ children, className }: AppBottomBarProps) => (
  <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-app-gray-100 bg-white">
    <div
      className={cn(
        "mx-auto max-w-lg px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]",
        className,
      )}
    >
      {children}
    </div>
  </div>
);

export default AppBottomBar;
