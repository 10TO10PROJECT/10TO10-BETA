import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type AppTagTone = "gray" | "mint" | "open" | "waiting" | "upcoming" | "danger" | "purple";

const TONE_CLASS: Record<AppTagTone, string> = {
  gray: "bg-app-gray-50 text-app-gray-700",
  mint: "bg-app-mint text-app-primary-dark",
  open: "bg-app-primary-70 text-app-primary-deep",
  waiting: "bg-app-yellow-bg text-app-coral",
  upcoming: "bg-app-blue-bg text-app-purple",
  danger: "bg-app-coral-bg text-app-error-strong",
  purple: "bg-app-purple-bg text-app-purple",
};

interface AppTagProps {
  children: ReactNode;
  tone?: AppTagTone;
  className?: string;
}

/** 앱 AppTag: radius 4px, 좌우 8px·상하 2px 패딩의 작은 라벨. */
const AppTag = ({ children, tone = "gray", className }: AppTagProps) => (
  <span
    className={cn(
      "inline-flex items-center rounded px-2 py-0.5 text-caption-md font-medium",
      TONE_CLASS[tone],
      className,
    )}
  >
    {children}
  </span>
);

export default AppTag;
