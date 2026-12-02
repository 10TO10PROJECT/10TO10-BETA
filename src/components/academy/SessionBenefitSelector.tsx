import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  ACADEMY_FIELD_CLASS,
  ACADEMY_TEXTAREA_CLASS,
  AcademyBenefitCard,
  AcademyFieldError,
  AcademyFieldHint,
  AcademyFormSection,
} from "@/components/app/academy-seminar/AcademyUi";
import {
  BENEFIT_TYPE_OPTIONS,
  createDefaultBenefit,
  type BenefitType,
  type SessionBenefitInput,
} from "@/lib/academySession";
import { cn } from "@/lib/utils";

interface SessionBenefitSelectorProps {
  benefits: SessionBenefitInput[];
  onChange: (benefits: SessionBenefitInput[]) => void;
  validDays: string;
  onValidDaysChange: (value: string) => void;
  usageCondition: string;
  onUsageConditionChange: (value: string) => void;
  errors: Record<string, string>;
}

const SessionBenefitSelector = ({
  benefits,
  onChange,
  validDays,
  onValidDaysChange,
  usageCondition,
  onUsageConditionChange,
  errors,
}: SessionBenefitSelectorProps) => {
  const selectedTypes = new Set(benefits.map((benefit) => benefit.benefitType));
  const customBenefit = benefits.find((benefit) => benefit.benefitType === "custom");

  const toggleBenefitType = (type: BenefitType) => {
    if (selectedTypes.has(type)) {
      onChange(benefits.filter((benefit) => benefit.benefitType !== type));
      return;
    }

    onChange([...benefits, createDefaultBenefit(type)]);
  };

  const updateCustomBenefit = (field: "benefitLabel" | "discountValue", value: string) => {
    if (!customBenefit) return;

    onChange(
      benefits.map((benefit) =>
        benefit.benefitType === "custom" ? { ...benefit, [field]: value } : benefit,
      ),
    );
  };

  return (
    <section className="space-y-[18px]">
      <div>
        <h2 className="text-[14px] font-semibold leading-5 text-app-text">참석자 혜택</h2>
        <AcademyFieldHint className="mt-1">
          복수 선택 가능 · 학부모에게 혜택별 쿠폰이 발급됩니다
        </AcademyFieldHint>
      </div>

      <div>
        <div className="flex flex-wrap gap-2">
          {BENEFIT_TYPE_OPTIONS.map((option) => {
            const selected = selectedTypes.has(option.id);
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleBenefitType(option.id)}
                className={cn(
                  "inline-flex h-7 items-center rounded border px-2.5 text-[12px] font-medium",
                  selected
                    ? "border-app-green2 bg-app-mint text-app-gray-800"
                    : "border-transparent bg-app-gray-50 text-app-gray-600",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {errors.benefits && <AcademyFieldError>{errors.benefits}</AcademyFieldError>}
      </div>

      {benefits.length > 0 && (
        <AcademyFormSection title={`선택된 혜택 (${benefits.length}개)`}>
          <div className="space-y-3">
            {benefits.map((benefit) => (
              <AcademyBenefitCard
                key={benefit.benefitType}
                title={benefit.benefitLabel || "직접입력"}
                value={benefit.discountValue || "-"}
              />
            ))}
          </div>
        </AcademyFormSection>
      )}

      {customBenefit && (
        <div className="space-y-[18px] rounded-xl border border-app-gray-100 bg-white p-4">
          <p className="text-[14px] font-semibold leading-5 text-app-text">직접입력 혜택</p>
          <AcademyFormSection title="혜택 이름" htmlFor="customBenefitLabel">
            <Input
              id="customBenefitLabel"
              value={customBenefit.benefitLabel}
              onChange={(e) => updateCustomBenefit("benefitLabel", e.target.value)}
              placeholder="예: 재등록 할인"
              className={ACADEMY_FIELD_CLASS}
            />
            {errors.customBenefitLabel && (
              <AcademyFieldError>{errors.customBenefitLabel}</AcademyFieldError>
            )}
          </AcademyFormSection>
          <AcademyFormSection title="할인값" htmlFor="customDiscountValue">
            <Input
              id="customDiscountValue"
              value={customBenefit.discountValue}
              onChange={(e) => updateCustomBenefit("discountValue", e.target.value)}
              placeholder="10% / 50,000원 / 1회"
              className={ACADEMY_FIELD_CLASS}
            />
            {errors.customDiscountValue && (
              <AcademyFieldError>{errors.customDiscountValue}</AcademyFieldError>
            )}
          </AcademyFormSection>
        </div>
      )}

      <AcademyFormSection title="유효 기간(일)" htmlFor="validDays">
        <Input
          id="validDays"
          type="number"
          min={7}
          max={90}
          value={validDays}
          onChange={(e) => onValidDaysChange(e.target.value)}
          placeholder="예) 30"
          className={ACADEMY_FIELD_CLASS}
        />
        {errors.validDays && <AcademyFieldError>{errors.validDays}</AcademyFieldError>}
      </AcademyFormSection>

      <AcademyFormSection title="사용 조건 (선택)" htmlFor="usageCondition">
        <Textarea
          id="usageCondition"
          value={usageCondition}
          onChange={(e) => onUsageConditionChange(e.target.value)}
          placeholder="학원 등록 시 사용 가능"
          rows={2}
          maxLength={120}
          className={ACADEMY_TEXTAREA_CLASS}
        />
      </AcademyFormSection>
    </section>
  );
};

export default SessionBenefitSelector;
