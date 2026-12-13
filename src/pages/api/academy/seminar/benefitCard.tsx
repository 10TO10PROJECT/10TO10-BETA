// 앱 seminar/academy_benefit_template_page.dart 의 _BenefitCard
import type { AcademySeminarBenefit } from "@/lib/api/academySeminarApplicants";
import { AcademyPalette, AppColors, acaText } from "@/pages/api/academy/shared";

function limitLine(benefit: AcademySeminarBenefit): string {
  const { maxIssuable } = benefit;
  return [`유효 ${benefit.validDays}일`, maxIssuable === null ? "발급 무제한" : `최대 ${maxIssuable}장`].join(" · ");
}

interface BenefitCardProps {
  benefit: AcademySeminarBenefit;
  onTap: () => void;
}

/** 혜택 카드: 왼쪽(7) 이름·유효 기간·사용 조건 | 오른쪽(3) 배지 문구·배지 값 */
export const BenefitCard = ({ benefit, onTap }: BenefitCardProps) => (
  <button
    type="button"
    onClick={onTap}
    className="box-border flex w-full items-stretch rounded-xl border border-app-gray-100 bg-white py-4 pl-4 pr-3.5 text-left"
  >
    <div className="flex min-w-0 flex-[7] flex-col items-start">
      <span className="break-words" style={acaText(20, 600, AcademyPalette.text)}>
        {benefit.title}
      </span>
      <span className="mt-2" style={acaText(14, 400, AcademyPalette.textSub)}>
        {limitLine(benefit)}
      </span>
      {benefit.conditions.length > 0 && (
        <span
          className="mt-1 whitespace-pre-wrap break-words"
          style={acaText(14, 400, AppColors.gray600, { height: 1.45 })}
        >
          {benefit.conditions}
        </span>
      )}
    </div>
    <div className="mx-3 w-px shrink-0 bg-app-gray-100" />
    <div className="flex min-w-0 flex-[3] flex-col items-center justify-center">
      <span className="flex h-7 max-w-full items-center rounded-md bg-app-gray-50 px-3">
        <span className="truncate" style={acaText(14, 600, AcademyPalette.textSub)}>
          {benefit.badgeLabel}
        </span>
      </span>
      <span className="mt-5 break-words text-center" style={acaText(18, 700, AppColors.green2, { height: 1.35 })}>
        {benefit.badgeValue}
      </span>
    </div>
  </button>
);
