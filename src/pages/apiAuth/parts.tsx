import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { IDENTITY_CARRIERS, type IdentityCarrier } from "@/lib/api/auth";
import { cn } from "@/lib/utils";

/** 앱 identityFieldHeight(48px)·radius 8 입력창 */
export const IDENTITY_FIELD_CLASS = "h-12 rounded-lg px-3.5 text-[14px] text-app-gray-900 placeholder:text-app-gray-400 focus-visible:border-app-gray-100";

export const SIGNUP_TOTAL_STEPS = 7;

interface StepFrameProps {
  /** 가입 진행 단계(1~7). 없으면 진행률 막대를 숨긴다. */
  progressStep?: number;
  /** 없으면 제목 영역을 그리지 않는다(본문이 자체 제목을 가진 경우). */
  title?: string;
  description?: ReactNode;
  /** 없으면 뒤로가기 버튼을 숨긴다. */
  onBack?: () => void;
  /** 화면 맨 아래 고정 영역(다음 버튼 등) */
  footer: ReactNode;
  children: ReactNode;
}

/** 앱 SignupStepScaffold: 뒤로가기 바 + 진행률 + 큰 제목 + 설명 + 본문 + 하단 버튼 */
export const StepFrame = ({ progressStep, title, description, onBack, footer, children }: StepFrameProps) => (
  <div className="flex min-h-screen min-h-dvh flex-col bg-app-shell">
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col bg-white">
      <div className="flex h-14 shrink-0 items-center px-1">
        {onBack && (
          <button
            type="button"
            aria-label="뒤로가기"
            onClick={onBack}
            className="flex h-11 w-11 items-center justify-center text-app-gray-800"
          >
            <ChevronLeft className="h-7 w-7" strokeWidth={1.75} />
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col px-6 pb-[35px] pt-1.5">
        {progressStep !== undefined && (
          <div className="h-2 overflow-hidden rounded bg-app-gray-50">
            <div
              className="h-full rounded bg-app-main transition-all"
              style={{ width: `${(progressStep / SIGNUP_TOTAL_STEPS) * 100}%` }}
            />
          </div>
        )}
        {title ? (
          <h1
            className={cn(
              "whitespace-pre-line text-headline-main font-semibold text-app-text",
              progressStep !== undefined ? "mt-8" : "mt-10",
            )}
          >
            {title}
          </h1>
        ) : (
          <div className="h-8" />
        )}
        {description && <div className="mt-2 text-body-sm text-app-gray-600">{description}</div>}
        <div className="flex flex-1 flex-col">{children}</div>
        {footer}
      </div>
    </div>
  </div>
);

interface CarrierGridProps {
  selected: IdentityCarrier | null;
  onSelect: (carrier: IdentityCarrier) => void;
}

/** 앱 IdentityCarrierGrid: 통신사 6개를 3열 2줄로 보여 준다. */
export const CarrierGrid = ({ selected, onSelect }: CarrierGridProps) => (
  <div className="grid grid-cols-3 gap-2">
    {IDENTITY_CARRIERS.map((carrier) => {
      const isSelected = carrier === selected;
      return (
        <button
          key={carrier}
          type="button"
          aria-pressed={isSelected}
          onClick={() => onSelect(carrier)}
          className={cn(
            "h-10 rounded-lg border text-body-sm transition-colors",
            isSelected
              ? "border-app-gray-900 bg-white font-semibold text-app-gray-900"
              : "border-transparent bg-app-gray-50 font-medium text-app-gray-400",
          )}
        >
          {carrier}
        </button>
      );
    })}
  </div>
);

interface SideButtonProps {
  label: string;
  disabled: boolean;
  onClick: () => void;
}

/** 입력창 오른쪽에 붙는 48px 버튼(인증 요청·재전송·확인) */
export const SideButton = ({ label, disabled, onClick }: SideButtonProps) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className="h-12 shrink-0 rounded-lg bg-app-gray-800 px-4 text-body-md font-medium text-white disabled:bg-app-gray-200"
  >
    {label}
  </button>
);

/** 숫자만 남긴다. */
export const digitsOnly = (value: string): string => value.replace(/\D/g, "");

/** 앱 isValidPhoneDigits: 숫자 10자리 이상 */
export const isValidPhoneDigits = (digits: string): boolean => digits.length >= 10;

export const OTP_CODE_LENGTH = 6;
export const PHONE_MAX_LENGTH = 11;
