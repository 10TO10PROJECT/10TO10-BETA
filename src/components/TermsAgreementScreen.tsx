import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

const TERMS_ITEMS = [
  { id: "service" as const, label: "서비스 이용약관", required: true },
  { id: "privacy" as const, label: "개인정보 처리방침", required: true },
  { id: "marketing" as const, label: "마케팅 정보 수신 동의", required: false },
];

/** 앱 약관 체크박스: 18px, 2px 테두리, 체크 시 green2 테두리·체크 표시(배경 없음) */
const TERMS_CHECKBOX_CLASS =
  "h-[18px] w-[18px] rounded-sm border-2 border-app-gray-200 data-[state=checked]:border-app-green2 data-[state=checked]:bg-transparent data-[state=checked]:text-app-green2 [&_svg]:h-3.5 [&_svg]:w-3.5 [&_svg]:stroke-[3]";

export type TermsAgreementState = {
  all: boolean;
  service: boolean;
  privacy: boolean;
  marketing: boolean;
};

interface TermsAgreementScreenProps {
  onNext: (agreed: TermsAgreementState) => void;
  className?: string;
}

export default function TermsAgreementScreen({ onNext, className }: TermsAgreementScreenProps) {
  const [all, setAll] = useState(false);
  const [service, setService] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [marketing, setMarketing] = useState(false);

  const requiredAllChecked = service && privacy;

  const handleAllChange = useCallback(
    (checked: boolean) => {
      setAll(checked);
      setService(checked);
      setPrivacy(checked);
      setMarketing(checked);
    },
    []
  );

  const handleServiceChange = (checked: boolean) => {
    setService(checked);
    if (!checked) setAll(false);
    else setAll(checked && privacy && marketing);
  };
  const handlePrivacyChange = (checked: boolean) => {
    setPrivacy(checked);
    if (!checked) setAll(false);
    else setAll(service && checked && marketing);
  };
  const handleMarketingChange = (checked: boolean) => {
    setMarketing(checked);
    if (!checked) setAll(false);
    else setAll(service && privacy && checked);
  };

  return (
    <div className={cn("flex w-full flex-1 flex-col", className)}>
      <h2 className="whitespace-pre-line text-headline-main font-semibold text-app-text">
        {"원활한 서비스 이용을 위해\n약관 동의가 필요해요"}
      </h2>
      <p className="mt-2 text-body-sm text-app-gray-600">회원가입 전 약관을 확인해 주세요.</p>

      {/* 약관 전체동의 (테두리 박스) */}
      <div className="mt-12 flex items-center gap-2.5 rounded-lg border border-app-gray-200 px-5 py-4">
        <Checkbox
          id="terms-all"
          className={TERMS_CHECKBOX_CLASS}
          checked={all}
          onCheckedChange={(c) => handleAllChange(c === true)}
        />
        <label
          htmlFor="terms-all"
          className="flex-1 cursor-pointer text-title-lg font-semibold text-app-gray-800"
        >
          약관 전체동의
        </label>
      </div>

      {/* 개별 약관 */}
      <div className="mt-3 pb-8 pl-3">
        {TERMS_ITEMS.map((item) => (
          <div key={item.id} className="flex min-h-12 items-center gap-2.5">
            <Checkbox
              id={`terms-${item.id}`}
              className={TERMS_CHECKBOX_CLASS}
              checked={
                item.id === "service"
                  ? service
                  : item.id === "privacy"
                    ? privacy
                    : marketing
              }
              onCheckedChange={(c) => {
                const checked = c === true;
                if (item.id === "service") handleServiceChange(checked);
                else if (item.id === "privacy") handlePrivacyChange(checked);
                else handleMarketingChange(checked);
              }}
            />
            <label
              htmlFor={`terms-${item.id}`}
              className="flex-1 cursor-pointer text-title-md font-medium text-app-gray-700"
            >
              {item.required ? "(필수)" : "(선택)"} {item.label}
            </label>
          </div>
        ))}
      </div>

      <Button
        className="mt-auto w-full"
        size="lg"
        disabled={!requiredAllChecked}
        onClick={() =>
          onNext({
            all,
            service,
            privacy,
            marketing,
          })
        }
      >
        다음
      </Button>
    </div>
  );
}
