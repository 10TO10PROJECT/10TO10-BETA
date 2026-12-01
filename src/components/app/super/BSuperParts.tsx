import type { ReactNode } from "react";
import { Loader2, Search, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** 목록 행 오른쪽 아이콘 버튼(수정·보기): 36px, 회색 아이콘 */
export const B_SUPER_ICON_BUTTON_CLASS = "h-9 w-9 text-app-gray-600 hover:bg-app-gray-50 hover:text-app-gray-800";

/** 목록 행 오른쪽 삭제 아이콘 버튼 */
export const B_SUPER_DANGER_ICON_BUTTON_CLASS = "h-9 w-9 text-app-error hover:bg-app-error-bg hover:text-app-error";

/** 팝업 폼 제목: 가운데 정렬 16px Medium */
export const B_SUPER_DIALOG_TITLE_CLASS = "text-center text-title-md font-medium text-app-text";

/** 팝업 폼 틀: 화면 높이 90%까지, 세로 스크롤 */
export const B_SUPER_DIALOG_CONTENT_CLASS =
  "w-[calc(100vw-2rem)] max-h-[90vh] overflow-y-auto overflow-x-hidden border-0 bg-white p-5";

/** 화면 전체 로딩 스피너 */
export const BSuperLoading = () => (
  <div className="flex min-h-screen items-center justify-center bg-app-shell">
    <Loader2 className="h-8 w-8 animate-spin text-app-green2" />
  </div>
);

interface BSuperAccessDeniedProps {
  description?: string;
  actionLabel: string;
  onAction: () => void;
}

/** 슈퍼관리자가 아닐 때의 안내 화면 */
export const BSuperAccessDenied = ({ description, actionLabel, onAction }: BSuperAccessDeniedProps) => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-app-shell px-5 text-center">
    <Shield className="h-12 w-12 text-app-gray-400" strokeWidth={1.5} />
    <h1 className="mt-4 text-title-lg font-semibold text-app-text">접근 권한이 없습니다</h1>
    {description && <p className="mt-2 text-body-md text-app-gray-600">{description}</p>}
    <Button size="lg" className="mt-8 px-6" onClick={onAction}>
      {actionLabel}
    </Button>
  </div>
);

interface BSuperSearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}

/** 목록 위 검색 입력창: 높이 44px, 왼쪽 돋보기 */
export const BSuperSearchField = ({ value, onChange, placeholder }: BSuperSearchFieldProps) => (
  <div className="relative">
    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-app-gray-400" />
    <Input
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-11 pl-9"
    />
  </div>
);

interface BSuperStatChipProps {
  icon: ReactNode;
  children: ReactNode;
  className?: string;
}

/** 집계 칩: 회색 배경 4px radius, 12px 아이콘 + 12px 글자 */
export const BSuperStatChip = ({ icon, children, className }: BSuperStatChipProps) => (
  <span
    className={cn(
      "inline-flex h-6 items-center gap-1 rounded bg-app-gray-50 px-2 text-body-sm font-medium text-app-gray-700 [&_svg]:h-3 [&_svg]:w-3",
      className,
    )}
  >
    {icon}
    {children}
  </span>
);

/** 목록 로딩 중 자리 표시 행 */
export const BSuperListSkeleton = ({ rows = 3 }: { rows?: number }) => (
  <div className="divide-y divide-app-gray-100 border-b border-app-gray-100">
    {Array.from({ length: rows }, (_, index) => (
      <div key={index} className="px-5 py-3.5">
        <div className="h-5 w-3/4 animate-pulse rounded bg-app-gray-100" />
        <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-app-gray-100" />
      </div>
    ))}
  </div>
);
