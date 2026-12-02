import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import AppBottomBar from "@/components/app/AppBottomBar";
import { cn } from "@/lib/utils";

/** 앱 AcademyTextBox 규격: 높이 46 · radius 4 · #ECEEF0 테두리 · 14px. Input/SelectTrigger 에 className 으로 준다. */
export const ACADEMY_FIELD_CLASS =
  "h-[46px] rounded border-app-gray-100 bg-white px-3.5 text-[14px] text-app-text placeholder:text-app-gray-500";

/** 여러 줄 입력용(Textarea). 높이만 내용에 맡긴다. */
export const ACADEMY_TEXTAREA_CLASS =
  "rounded border-app-gray-100 bg-white px-3.5 py-3 text-[14px] leading-[1.45] text-app-text placeholder:text-app-gray-500";

/** 네이티브 select 를 앱 AcademyTimeField(높이 44 · radius 4)처럼 보이게 한다. */
export const ACADEMY_SELECT_CLASS =
  "h-11 w-full rounded border border-app-gray-100 bg-white pl-3.5 pr-3 text-[14px] font-medium text-app-text focus:border-app-main focus:outline-none";

/** 회원가입 계열 입력(앱 appOutlinedInputDecoration): 높이 44 · radius 8 · 14px. */
export const SIGNUP_FIELD_CLASS =
  "h-11 rounded-lg border-app-gray-100 bg-white px-3 text-[14px] text-app-gray-900 placeholder:text-app-gray-300";

interface AcademyFormSectionProps {
  title: ReactNode;
  children: ReactNode;
  /** 제목 오른쪽 보조 표시(글자 수 등) */
  trailing?: ReactNode;
  htmlFor?: string;
  className?: string;
}

/** 앱 AcademyFormSection: 제목(13px SemiBold) + 8px + 내용. */
export const AcademyFormSection = ({ title, children, trailing, htmlFor, className }: AcademyFormSectionProps) => (
  <div className={className}>
    <div className="mb-2 flex items-center justify-between">
      <label htmlFor={htmlFor} className="text-[13px] font-semibold leading-[18px] text-app-text">
        {title}
      </label>
      {trailing}
    </div>
    {children}
  </div>
);

/** 폼 필드 아래 오류 문구(12px, error). */
export const AcademyFieldError = ({ children }: { children: ReactNode }) => (
  <p className="mt-1.5 text-[12px] leading-[18px] text-app-error">{children}</p>
);

/** 폼 필드 아래 안내 문구(12px, #9B9B9B). */
export const AcademyFieldHint = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={cn("text-[12px] leading-[18px] text-app-gray-500", className)}>{children}</p>
);

/** 앱 화면의 섹션 사이 8px 회색 띠. */
export const AcademySectionDivider = () => <div className="h-2 bg-app-gray-50" />;

export type AcademyBadgeTone = "ongoing" | "upcoming" | "closed" | "waiting" | "danger";

const BADGE_TONE_CLASS: Record<AcademyBadgeTone, string> = {
  ongoing: "bg-app-blue-bg text-app-blue",
  upcoming: "bg-app-mint text-app-green2",
  closed: "bg-app-gray-50 text-app-gray-500",
  waiting: "bg-app-yellow-bg text-app-coral",
  danger: "bg-app-error-bg text-app-error",
};

interface AcademyStatusBadgeProps {
  tone: AcademyBadgeTone;
  children: ReactNode;
  /** 목록 카드용 20px(10.5px Bold) / 신청자 행용 22px(11px SemiBold) */
  size?: "sm" | "md";
  className?: string;
}

/** 앱 _StatusBadge · AcademyStatusPill: 알약형 상태 배지. */
export const AcademyStatusBadge = ({ tone, children, size = "sm", className }: AcademyStatusBadgeProps) => (
  <span
    className={cn(
      "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full px-2",
      size === "sm" ? "h-5 text-[10.5px] font-bold" : "h-[22px] text-[11px] font-semibold",
      BADGE_TONE_CLASS[tone],
      className,
    )}
  >
    {children}
  </span>
);

interface AcademyFilterChipProps {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}

/** 앱 AcademyFilterChip: 높이 24 · 13px SemiBold · 선택 시 #4A4A4A 채움. */
export const AcademyFilterChip = ({ selected, onClick, children }: AcademyFilterChipProps) => (
  <button
    type="button"
    aria-pressed={selected}
    onClick={onClick}
    className={cn(
      "inline-flex h-6 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-3 text-[13px] font-semibold",
      selected ? "bg-app-gray-800 text-white" : "bg-app-gray-50 text-app-gray-600",
    )}
  >
    {children}
  </button>
);

interface AcademyDashedButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  icon?: ReactNode;
  className?: string;
}

/** 앱 AcademyDashedButton: 높이 44 · radius 10 · 점선 테두리 · 민트 글자. */
export const AcademyDashedButton = ({ label, onClick, disabled, icon, className }: AcademyDashedButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={cn(
      "flex h-11 w-full items-center justify-center gap-1.5 rounded-[10px] border-[1.5px] border-dashed border-app-gray-100 text-[14px] font-medium text-app-primary-dark disabled:opacity-40",
      className,
    )}
  >
    {icon ?? <Plus className="h-[15px] w-[15px]" />}
    {label}
  </button>
);

interface AcademySaveButtonProps {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
}

/** 앱 AcademySaveBar 의 버튼: 높이 56 · radius 8 · main 채움 · 18px SemiBold. */
export const AcademySaveButton = ({ children, onClick, disabled, type = "button", className }: AcademySaveButtonProps) => (
  <button
    type={type}
    onClick={onClick}
    disabled={disabled}
    className={cn(
      "flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-app-main text-[18px] font-semibold text-white disabled:bg-app-gray-100 disabled:text-app-gray-500",
      className,
    )}
  >
    {children}
  </button>
);

interface AcademySaveBarProps extends AcademySaveButtonProps {
  /** 버튼 아래에 놓을 보조 동작 */
  footer?: ReactNode;
}

/** 앱 AcademySaveBar: 하단 고정 저장 바(위 1px 선, 좌우 16px). */
export const AcademySaveBar = ({ footer, ...buttonProps }: AcademySaveBarProps) => (
  <AppBottomBar className="px-4">
    <AcademySaveButton {...buttonProps} />
    {footer}
  </AppBottomBar>
);

interface AcademyInfoLineProps {
  icon: string;
  children: ReactNode;
}

/** 앱 _InfoLine: 14px 아이콘(#9B9B9B) + 12.5px 보조 글자 한 줄. */
export const AcademyInfoLine = ({ icon, children }: AcademyInfoLineProps) => (
  <div className="flex items-center gap-1.5">
    <AcademyTintedIcon src={icon} size={14} className="text-app-gray-500" />
    <span className="min-w-0 flex-1 truncate text-[12.5px] leading-[18px] text-app-gray-600">{children}</span>
  </div>
);

interface AcademyTintedIconProps {
  src: string;
  size: number;
  className?: string;
}

/** 앱 AcademyTintedIcon: PNG 아이콘을 현재 글자색으로 칠한다. */
export const AcademyTintedIcon = ({ src, size, className }: AcademyTintedIconProps) => (
  <span
    aria-hidden
    className={cn("inline-block shrink-0 bg-current", className)}
    style={{
      width: size,
      height: size,
      WebkitMaskImage: `url(${src})`,
      maskImage: `url(${src})`,
      WebkitMaskSize: "contain",
      maskSize: "contain",
      WebkitMaskRepeat: "no-repeat",
      maskRepeat: "no-repeat",
      WebkitMaskPosition: "center",
      maskPosition: "center",
    }}
  />
);

export interface AcademyStatItem {
  label: string;
  value: ReactNode;
  valueClassName?: string;
}

/** 앱 집계 바(statsBg #F5F5F5 · radius 10): 항목을 균등 분할해 가운데 정렬한다. */
export const AcademyStatsBar = ({ items }: { items: AcademyStatItem[] }) => (
  <div className="flex rounded-[10px] bg-app-gray-50 py-3.5">
    {items.map((item) => (
      <div key={item.label} className="flex-1 text-center">
        <p className="text-[12px] leading-[18px] text-app-gray-600">{item.label}</p>
        <p className={cn("mt-0.5 text-[18px] font-bold leading-[26px] text-app-text", item.valueClassName)}>
          {item.value}
        </p>
      </div>
    ))}
  </div>
);

interface AcademyBenefitCardProps {
  title: ReactNode;
  value: ReactNode;
  description?: ReactNode;
}

/** 앱 _BenefitCard: radius 12 카드, 왼쪽 혜택 이름 · 세로선 · 오른쪽 혜택 값(green2 Bold). */
export const AcademyBenefitCard = ({ title, value, description }: AcademyBenefitCardProps) => (
  <div className="flex items-stretch rounded-xl border border-app-gray-100 bg-white py-4 pl-4 pr-3.5">
    <div className="min-w-0 flex-[7]">
      <p className="text-[16px] font-semibold leading-[22px] text-app-text">{title}</p>
      {description && <p className="mt-1 text-[14px] leading-[1.45] text-app-gray-600">{description}</p>}
    </div>
    <div className="mx-3 w-px bg-app-gray-100" />
    <div className="flex flex-[3] items-center justify-center">
      <p className="break-all text-center text-[18px] font-bold leading-[1.35] text-app-green2">{value}</p>
    </div>
  </div>
);

/** 화면 전체 로딩 스피너. */
export const AcademyLoading = ({ className }: { className?: string }) => (
  <div className={cn("flex items-center justify-center py-10", className)}>
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-app-gray-100 border-t-app-main" />
  </div>
);

/** 앱 EmptyMessageText: 가운데 정렬 안내 한 줄(14px, #9B9B9B). */
export const AcademyEmptyText = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={cn("text-center text-[14px] font-medium leading-5 text-app-gray-500", className)}>{children}</p>
);

interface SignupFieldLabelProps {
  children: ReactNode;
  required?: boolean;
  htmlFor?: string;
}

/** 앱 SignupFieldLabel: 12px 라벨, 필수면 빨간 `*`. */
export const SignupFieldLabel = ({ children, required = true, htmlFor }: SignupFieldLabelProps) => (
  <label htmlFor={htmlFor} className="mb-2 block text-body-sm text-app-text">
    {children}
    {required && <span className="text-app-error"> *</span>}
  </label>
);

interface SignupStepHeadingProps {
  title: string;
  description?: ReactNode;
}

/** 앱 SignupStepScaffold 의 제목(24px SemiBold) + 안내(12px #6F7173). */
export const SignupStepHeading = ({ title, description }: SignupStepHeadingProps) => (
  <div>
    <h2 className="whitespace-pre-line text-headline-main font-semibold text-app-text">{title}</h2>
    {description && <p className="mt-2 text-body-sm text-app-gray-600">{description}</p>}
  </div>
);

interface AccountNoticeProps {
  icon: ReactNode;
  title: string;
  message: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** 앱 AccountNoticeView: 가운데 48px 아이콘 + 제목(18px SemiBold) + 안내(14px #6F7173) + 동작. */
export const AccountNotice = ({ icon, title, message, children, className }: AccountNoticeProps) => (
  <div className={cn("flex flex-col items-center text-center", className)}>
    <div className="flex h-12 w-12 items-center justify-center text-app-green2 [&_svg]:h-12 [&_svg]:w-12">{icon}</div>
    <p className="mt-4 text-title-lg font-semibold text-app-text">{title}</p>
    <p className="mt-2 whitespace-pre-line text-body-md text-app-gray-600">{message}</p>
    {children && <div className="mt-8 w-full space-y-3">{children}</div>}
  </div>
);
