import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** 앱 AcademyFieldBox.compact: 높이 44px · radius 4px · #ECEEF0 테두리 · 좌우 12px */
export const ACADEMY_FIELD_CLASS =
  "h-11 rounded border-app-gray-100 px-3 text-app-text placeholder:text-app-gray-500";

/** 여러 줄 입력(학원 소개·이력): radius 4px · 안쪽 여백 12px */
export const ACADEMY_TEXTAREA_CLASS =
  "min-h-[120px] rounded border-app-gray-100 p-3 leading-[1.55] text-app-text placeholder:text-app-gray-500";

/** Select 트리거를 입력창과 같은 모양으로 맞춘다 */
export const ACADEMY_SELECT_TRIGGER_CLASS =
  "h-11 rounded border-app-gray-100 bg-white px-3 text-body-md text-app-text shadow-none focus:border-app-main focus:ring-0 focus:ring-offset-0";

interface AcademySectionTitleProps {
  title: string;
  hint?: string;
  trailing?: ReactNode;
  className?: string;
}

/** 앱 정보 수정 화면의 섹션 제목: 16px Bold + 옆에 붙는 12px 회색 안내 */
export const AcademySectionTitle = ({ title, hint, trailing, className }: AcademySectionTitleProps) => (
  <div className={cn("flex items-baseline", className)}>
    <h3 className="shrink-0 text-title-md font-bold text-app-text">{title}</h3>
    {hint && (
      <p className="ml-2 min-w-0 flex-1 truncate text-body-sm text-app-gray-500">{hint}</p>
    )}
    {trailing && <div className={cn("shrink-0", !hint && "ml-auto")}>{trailing}</div>}
  </div>
);

/** 섹션 사이 구분선: 위아래 20px 여백의 1px 선 */
export const AcademySectionDivider = () => <div className="my-5 h-px bg-app-gray-100" />;

interface AcademyFormSectionProps {
  title: string;
  /** 제목 옆 보조 문구(선택 사항 표시 등) */
  hint?: string;
  children: ReactNode;
  className?: string;
}

/** 앱 AcademyFormSection: 제목(13px SemiBold) + 10px + 내용. 강사·강좌 폼에서 쓴다. */
export const AcademyFormSection = ({ title, hint, children, className }: AcademyFormSectionProps) => (
  <div className={className}>
    <div className="mb-2.5 flex items-baseline gap-1.5">
      <p className="text-[13px] font-semibold leading-[18px] text-app-text">{title}</p>
      {hint && <p className="text-caption-md text-app-gray-500">{hint}</p>}
    </div>
    {children}
  </div>
);

interface AcademyChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> {
  selected?: boolean;
  children: ReactNode;
}

/** 앱 AcademyFormChip: 높이 20px · radius 4px · 선택 시 민트 배경 + green2 테두리 */
export const AcademyChip = ({ selected = false, className, children, ...props }: AcademyChipProps) => (
  <button
    type="button"
    aria-pressed={selected}
    className={cn(
      "inline-flex h-5 items-center rounded border px-2 text-[11px] font-medium leading-none",
      selected
        ? "border-app-green2 bg-app-mint text-app-gray-800"
        : "border-transparent bg-app-gray-50 text-app-text-sub",
      "disabled:cursor-not-allowed disabled:opacity-50",
      className,
    )}
    {...props}
  >
    {children}
  </button>
);

interface AcademyStaticChipProps {
  children: ReactNode;
  /** 있으면 오른쪽에 지우기(X) 버튼을 붙인다 */
  onRemove?: () => void;
  removeLabel?: string;
  className?: string;
}

/** 직접 입력한 태그처럼 이미 선택된 값을 보여 주는 칩 (선택 상태 모양 고정) */
export const AcademyStaticChip = ({ children, onRemove, removeLabel, className }: AcademyStaticChipProps) => (
  <span
    className={cn(
      "inline-flex h-5 items-center rounded border border-app-green2 bg-app-mint px-2 text-[11px] font-medium leading-none text-app-gray-800",
      className,
    )}
  >
    {children}
    {onRemove && (
      <button
        type="button"
        onClick={onRemove}
        aria-label={removeLabel ?? "삭제"}
        className="-mr-1 ml-1 flex h-4 w-4 items-center justify-center text-app-gray-600"
      >
        <X className="h-3 w-3" />
      </button>
    )}
  </span>
);

interface AcademyDashedButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> {
  label: string;
}

/** 앱 AcademyDashedButton: 높이 44px · radius 10px · 점선 테두리의 추가 버튼 */
export const AcademyDashedButton = ({ label, className, ...props }: AcademyDashedButtonProps) => (
  <button
    type="button"
    className={cn(
      "flex h-11 w-full items-center justify-center gap-1.5 rounded-[10px] border-[1.5px] border-dashed border-app-gray-200 text-body-md font-medium text-app-primary-dark",
      "disabled:cursor-not-allowed disabled:opacity-50",
      className,
    )}
    {...props}
  >
    <Plus className="h-[15px] w-[15px]" />
    {label}
  </button>
);

/** 앱 AcademySaveBar 의 버튼: 높이 56px · radius 8px · main 채움 · 18px SemiBold */
export const ACADEMY_SAVE_BUTTON_CLASS =
  "h-14 w-full rounded-lg bg-app-main text-[18px] font-semibold text-white hover:bg-app-main/90 disabled:bg-app-gray-100 disabled:text-app-gray-500 disabled:opacity-100";

/** 앱 AppSecondaryButton(회색 글자): 높이 48px · radius 8px · 민트 배경 + green2 테두리 */
export const ACADEMY_SECONDARY_BUTTON_CLASS =
  "h-12 w-full rounded-lg px-4 text-title-md font-medium text-app-gray-700";

interface AcademyStickyBarProps {
  children: ReactNode;
  className?: string;
}

/**
 * 앱 AppBottomBar 자리. 웹은 떠 있는 하단 탭이 있어, 탭 아래까지 흰 배경으로 채워
 * 스크롤 중에도 버튼이 하단 탭 위에 붙어 있게 한다.
 */
export const AcademyStickyBar = ({ children, className }: AcademyStickyBarProps) => (
  <div
    className={cn(
      "sticky bottom-0 z-30 mt-auto border-t border-app-gray-100 bg-white px-5 pb-[calc(env(safe-area-inset-bottom)+7rem)] pt-3",
      className,
    )}
  >
    {children}
  </div>
);
