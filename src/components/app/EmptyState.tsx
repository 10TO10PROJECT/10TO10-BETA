import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  /** 104px 일러스트 이미지 경로 (선택) */
  image?: string;
  title?: string;
  message: string;
  action?: ReactNode;
  className?: string;
}

/** 앱 EmptyStateView: 가운데 정렬 일러스트 + 제목(18px SemiBold) + 안내(14px #6F7173). */
const EmptyState = ({ image, title, message, action, className }: EmptyStateProps) => (
  <div className={cn("flex flex-col items-center justify-center px-10 py-16 text-center", className)}>
    {image && <img src={image} alt="" className="h-[104px] w-[104px] object-contain" />}
    {title && (
      <p className={cn("text-title-lg font-semibold text-app-gray-900", image && "mt-4")}>{title}</p>
    )}
    <p className={cn("whitespace-pre-line text-body-md text-app-gray-600", title && "mt-2")}>{message}</p>
    {action && <div className="mt-6">{action}</div>}
  </div>
);

export default EmptyState;
