import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** 앱 예약 카드 외곽: radius 12, #ECEEF0 테두리, 안쪽 여백 16px. */
export const ACADEMY_CARD_CLASS = "rounded-xl border border-app-gray-100 bg-white p-4";

const STATUS_PILL: Record<string, { label: string; className: string }> = {
  pending: { label: "대기", className: "bg-app-yellow-bg text-app-yellow" },
  confirmed: { label: "확정", className: "bg-app-mint text-app-green2" },
  completed: { label: "완료", className: "bg-app-gray-50 text-app-text-sub" },
  cancelled: { label: "취소", className: "bg-app-error-bg text-app-error" },
};

const PILL_BASE_CLASS =
  "inline-flex h-[22px] shrink-0 items-center rounded-full px-2 text-caption-md";

/** 앱 AcademyStatusPill: 22px 높이의 둥근 예약 상태 배지. */
export const ReservationStatusPill = ({ status }: { status: string }) => {
  const pill = STATUS_PILL[status] ?? {
    label: status,
    className: "bg-app-gray-50 text-app-text-sub",
  };
  return <span className={cn(PILL_BASE_CLASS, "font-semibold", pill.className)}>{pill.label}</span>;
};

/** 앱 예약 카드의 학년 배지: 흰 배경 + #D6D6D6 테두리. */
export const ReservationGradeBadge = ({ children }: { children: ReactNode }) => (
  <span
    className={cn(PILL_BASE_CLASS, "border border-app-gray-200 bg-white font-medium text-app-text-sub")}
  >
    {children}
  </span>
);

type CardButtonTone = "approve" | "reject" | "plain";

const CARD_BUTTON_TONE: Record<CardButtonTone, string> = {
  approve: "bg-app-mint",
  reject: "bg-app-coral-bg",
  plain: "bg-white",
};

interface ReservationCardButtonProps {
  tone: CardButtonTone;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}

/** 앱 예약 카드 버튼: 높이 40px, radius 4, #BABCBE 테두리, 13.5px SemiBold. 비활성은 반투명. */
export const ReservationCardButton = ({
  tone,
  onClick,
  disabled = false,
  children,
}: ReservationCardButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={cn(
      "flex h-10 w-full min-w-0 flex-1 items-center justify-center rounded border border-app-gray-300 text-[13.5px] font-semibold text-app-gray-800 disabled:opacity-50",
      CARD_BUTTON_TONE[tone],
    )}
  >
    {children}
  </button>
);

interface AcademyFilterChipProps {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}

/** 앱 AcademyFilterChip: 높이 24px 알약, 선택 시 #4A4A4A 채움 + 흰 글자. */
export const AcademyFilterChip = ({ selected, onClick, children }: AcademyFilterChipProps) => (
  <button
    type="button"
    aria-pressed={selected}
    onClick={onClick}
    className={cn(
      "inline-flex h-6 shrink-0 items-center rounded-full px-3 text-caption-lg font-semibold",
      selected ? "bg-app-gray-800 text-white" : "bg-app-gray-50 text-app-text-sub",
    )}
  >
    {children}
  </button>
);

/** 앱 예약 목록의 빈 상태 문구: 위아래 40px, 14px #9B9B9B. */
export const AcademyEmptyMessage = ({ children }: { children: ReactNode }) => (
  <p className="py-10 text-center text-body-md text-app-gray-500">{children}</p>
);

/** 목록·본문 로딩 스피너. */
export const AcademyLoadingSpinner = ({ className }: { className?: string }) => (
  <div className={cn("flex items-center justify-center py-20", className)}>
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-app-gray-100 border-t-app-green2" />
  </div>
);
