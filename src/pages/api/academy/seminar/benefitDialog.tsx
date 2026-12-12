// 앱 seminar/academy_benefit_template_page.dart 의 _BenefitDialog: 혜택 추가·수정 다이얼로그
import { useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import type { AcademySeminarBenefit } from "@/lib/api/academySeminarApplicants";
import { cn } from "@/lib/utils";
import { ACADEMY_OVERLAY_Z_CLASS } from "@/pages/api/academy/shared";

/** 혜택 다이얼로그 결과. benefit 이 null 이면 삭제다. */
export interface BenefitDialogResult {
  benefit: AcademySeminarBenefit | null;
}

interface BenefitDialogProps {
  open: boolean;
  /** 고칠 혜택. null 이면 새로 추가한다. */
  initial: AcademySeminarBenefit | null;
  /** 취소·바깥 탭이면 null */
  onClose: (result: BenefitDialogResult | null) => void;
}

const MIN_VALID_DAYS = 1;
const MIN_MAX_ISSUABLE = 1;
const CONDITIONS_MAX_LINES = 3;
const NON_DIGITS_PATTERN = /\D/g;
const INTEGER_PATTERN = /^\d+$/;

/** 앱 int.tryParse(text.trim()) — 숫자만 입력받으므로 부호는 다루지 않는다. */
function parseCount(value: string): number | null {
  const trimmed = value.trim();
  return INTEGER_PATTERN.test(trimmed) ? Number.parseInt(trimmed, 10) : null;
}

const digitsOnly = (value: string): string => value.replace(NON_DIGITS_PATTERN, "");

interface DialogFieldProps {
  label: string;
  hint: string;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
  numeric?: boolean;
  /** 1 보다 크면 내용에 따라 그 줄 수까지 늘어나는 여러 줄 입력 */
  maxLines?: number;
  errorText?: string | null;
}

const FIELD_INPUT_CLASS =
  "w-full border-0 border-b bg-transparent py-1.5 text-title-md text-app-text outline-none placeholder:text-app-gray-500";

const DialogField = ({ label, hint, value, onChange, autoFocus, numeric, maxLines = 1, errorText }: DialogFieldProps) => {
  const borderClass = errorText ? "border-app-error" : "border-app-gray-200 focus:border-app-green2";
  return (
    <label className="flex flex-col items-stretch">
      <span className={cn("text-body-sm", errorText ? "text-app-error" : "text-app-gray-600")}>{label}</span>
      {maxLines > 1 ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={hint}
          rows={Math.min(maxLines, value.split("\n").length)}
          className={cn(FIELD_INPUT_CLASS, borderClass, "resize-none")}
        />
      ) : (
        <input
          type="text"
          autoFocus={autoFocus}
          value={value}
          onChange={(event) => onChange(numeric ? digitsOnly(event.target.value) : event.target.value)}
          placeholder={hint}
          inputMode={numeric ? "numeric" : undefined}
          className={cn(FIELD_INPUT_CLASS, borderClass)}
        />
      )}
      {errorText && <span className="mt-1 text-body-sm text-app-error">{errorText}</span>}
    </label>
  );
};

interface BenefitDraft {
  title: string;
  badgeLabel: string;
  badgeValue: string;
  validDays: string;
  maxIssuable: string;
  conditions: string;
}

function draftOf(initial: AcademySeminarBenefit | null): BenefitDraft {
  return {
    title: initial?.title ?? "",
    badgeLabel: initial?.badgeLabel ?? "",
    badgeValue: initial?.badgeValue ?? "",
    validDays: initial === null || initial.validDays <= 0 ? "" : String(initial.validDays),
    maxIssuable: initial?.maxIssuable?.toString() ?? "",
    conditions: initial?.conditions ?? "",
  };
}

/** 최대 발급 수가 비었거나 1 이상이면 null, 아니면 안내 문구 */
function maxIssuableErrorOf(draft: BenefitDraft): string | null {
  if (draft.maxIssuable.trim().length === 0) return null;
  const value = parseCount(draft.maxIssuable);
  return value === null || value < MIN_MAX_ISSUABLE ? "1 이상 입력하거나 비워 두세요" : null;
}

const TEXT_BUTTON_CLASS = "h-9 rounded px-3 text-body-md font-medium";

const BenefitDialogBody = ({ initial, onClose }: Omit<BenefitDialogProps, "open">) => {
  const [draft, setDraft] = useState<BenefitDraft>(() => draftOf(initial));
  const isEditing = initial !== null;
  const setField = (key: keyof BenefitDraft) => (value: string) => setDraft((current) => ({ ...current, [key]: value }));

  const validDays = parseCount(draft.validDays);
  const maxIssuableError = maxIssuableErrorOf(draft);
  const canSave =
    draft.badgeLabel.trim().length > 0 &&
    draft.badgeValue.trim().length > 0 &&
    draft.title.trim().length > 0 &&
    validDays !== null &&
    validDays >= MIN_VALID_DAYS &&
    maxIssuableError === null;

  const save = () => {
    if (!canSave || validDays === null) return;
    onClose({
      benefit: {
        id: initial?.id ?? null,
        badgeLabel: draft.badgeLabel.trim(),
        badgeValue: draft.badgeValue.trim(),
        title: draft.title.trim(),
        validDays,
        // 비우면 무제한
        maxIssuable: parseCount(draft.maxIssuable),
        conditions: draft.conditions.trim(),
        displayOrder: initial?.displayOrder ?? 0,
      },
    });
  };

  return (
    <>
      <DialogPrimitive.Title className="text-[16px] font-bold leading-[22px] text-app-text">
        {isEditing ? "혜택 수정" : "혜택 추가"}
      </DialogPrimitive.Title>
      <div className="mt-4 flex min-h-0 flex-col items-stretch gap-3 overflow-y-auto">
        <DialogField
          label="혜택 이름"
          hint="예) 첫 달 등록비 30% 할인"
          value={draft.title}
          onChange={setField("title")}
          autoFocus={!isEditing}
        />
        <DialogField label="배지 문구" hint="예) 첫달할인" value={draft.badgeLabel} onChange={setField("badgeLabel")} />
        <DialogField label="배지 값" hint="예) -30%" value={draft.badgeValue} onChange={setField("badgeValue")} />
        <DialogField label="유효 기간(일)" hint="예) 30" value={draft.validDays} onChange={setField("validDays")} numeric />
        <DialogField
          label="최대 발급 수 (선택)"
          hint="비워 두면 무제한"
          value={draft.maxIssuable}
          onChange={setField("maxIssuable")}
          numeric
          errorText={maxIssuableError}
        />
        <DialogField
          label="사용 조건 (선택)"
          hint="예) 신규 등록 시 1회"
          value={draft.conditions}
          onChange={setField("conditions")}
          maxLines={CONDITIONS_MAX_LINES}
        />
      </div>
      <div className="mt-4 flex shrink-0 justify-end gap-1">
        {isEditing && (
          <button type="button" onClick={() => onClose({ benefit: null })} className={cn(TEXT_BUTTON_CLASS, "font-semibold text-app-error")}>
            삭제
          </button>
        )}
        <button type="button" onClick={() => onClose(null)} className={cn(TEXT_BUTTON_CLASS, "text-app-green2")}>
          취소
        </button>
        <button
          type="button"
          disabled={!canSave}
          onClick={save}
          className={cn(TEXT_BUTTON_CLASS, "text-app-green2 disabled:text-app-gray-300")}
        >
          {isEditing ? "저장" : "추가"}
        </button>
      </div>
    </>
  );
};

/** 혜택 추가·수정 다이얼로그 (제목 16px Bold · 입력 6칸 · 삭제 / 취소 / 저장 글자 버튼) */
export const BenefitDialog = ({ open, initial, onClose }: BenefitDialogProps) => (
  <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose(null)}>
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={cn("fixed inset-0 bg-black/45", ACADEMY_OVERLAY_Z_CLASS)} />
      <DialogPrimitive.Content
        aria-describedby={undefined}
        className={cn(
          "fixed left-1/2 top-1/2 flex max-h-[85dvh] w-[calc(100%-4rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 flex-col rounded-[20px] bg-white p-5 focus:outline-none",
          ACADEMY_OVERLAY_Z_CLASS,
        )}
      >
        {/* 열 때마다 입력값을 새로 채우도록 열린 동안에만 본문을 그린다. */}
        {open && <BenefitDialogBody initial={initial} onClose={onClose} />}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  </DialogPrimitive.Root>
);
