// 앱 features/academy/presentation/my/academy_contact_edit_page.dart: 학원 계정 연락처 수정(본인인증).
// 앱과 같이 스텁이다: 이름·주민번호가 미리 채워져 있고 인증번호를 실제로 보내거나 확인하지 않는다.
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import type { IdentityCarrier } from "@/lib/api/auth";
import { cn } from "@/lib/utils";
import { MySubPage } from "@/pages/api/my/parts";
import {
  CarrierGrid,
  IDENTITY_FIELD_CLASS,
  OTP_CODE_LENGTH,
  PHONE_MAX_LENGTH,
  digitsOnly,
  isValidPhoneDigits,
} from "@/pages/apiAuth/parts";
import { academyMyKeys } from "./parts";

const STUB_NAME = "김텐텐";
const STUB_BIRTH = "010101";
const STUB_GENDER_DIGIT = "1";
const STUB_CARRIER: IdentityCarrier = "SKT";
const BIRTH_LENGTH = 6;
const GENDER_LENGTH = 1;
const OTP_VALID_SECONDS = 180;
const ONE_SECOND_MS = 1000;

const formatTimer = (seconds: number): string =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

interface PillButtonProps {
  label: string;
  enabled: boolean;
  onTap: () => void;
}

/** 앱 IdentityPillButton: 알약형 버튼(글자 green2 · 배경 mint · 높이 36) */
const PillButton = ({ label, enabled, onTap }: PillButtonProps) => (
  <button
    type="button"
    disabled={!enabled}
    onClick={onTap}
    className={cn(
      "h-9 shrink-0 rounded-full border px-3.5 text-body-md font-semibold",
      enabled ? "border-app-green2 bg-app-mint text-app-green2" : "border-app-gray-100 bg-app-gray-50 text-app-gray-400",
    )}
  >
    {label}
  </button>
);

/** 앱 IdentityOtpTimer: 인증번호 유효 시간(3분) 카운트다운 */
function useOtpTimer(): { text: string; start: () => void } {
  const [remainSeconds, setRemainSeconds] = useState(0);
  useEffect(() => {
    if (remainSeconds <= 0) return;
    const timer = window.setTimeout(() => setRemainSeconds((seconds) => seconds - 1), ONE_SECOND_MS);
    return () => window.clearTimeout(timer);
  }, [remainSeconds]);
  return { text: formatTimer(remainSeconds), start: () => setRemainSeconds(OTP_VALID_SECONDS) };
}

interface RrnRowProps {
  birth: string;
  gender: string;
  onBirthChange: (value: string) => void;
  onGenderChange: (value: string) => void;
}

/** 앱 IdentityRrnRow: 생년월일 6자리 - 뒷자리 첫 숫자 + ●●●●●● */
const RrnRow = ({ birth, gender, onBirthChange, onGenderChange }: RrnRowProps) => {
  const genderRef = useRef<HTMLInputElement>(null);
  return (
    <div className="flex h-12 items-center">
      <Input
        inputMode="numeric"
        enterKeyHint="next"
        placeholder="생년월일 6자리"
        value={birth}
        maxLength={BIRTH_LENGTH}
        onChange={(event) => {
          const next = digitsOnly(event.target.value);
          onBirthChange(next);
          if (next.length === BIRTH_LENGTH) genderRef.current?.focus();
        }}
        className={cn(IDENTITY_FIELD_CLASS, "min-w-0 flex-1")}
      />
      <span className="px-2 text-[16px] font-medium text-app-gray-900">-</span>
      <label className="flex h-12 min-w-0 flex-1 items-center rounded-lg border border-app-gray-100 bg-white px-3.5">
        <input
          ref={genderRef}
          aria-label="주민등록번호 뒷자리 첫 숫자"
          inputMode="numeric"
          enterKeyHint="next"
          value={gender}
          maxLength={GENDER_LENGTH}
          onChange={(event) => onGenderChange(digitsOnly(event.target.value))}
          className="w-3 bg-transparent text-body-md text-app-gray-900 outline-none"
        />
        <span aria-hidden className="ml-1 text-body-md font-extrabold tracking-[2px] text-app-gray-900">
          ●●●●●●
        </span>
      </label>
    </div>
  );
};

const ApiAcademyContactEditPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [name, setName] = useState(STUB_NAME);
  const [birth, setBirth] = useState(STUB_BIRTH);
  const [gender, setGender] = useState(STUB_GENDER_DIGIT);
  const [carrier, setCarrier] = useState<IdentityCarrier | null>(STUB_CARRIER);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [codeRequested, setCodeRequested] = useState(false);
  const [codeConfirmed, setCodeConfirmed] = useState(false);
  const otpTimer = useOtpTimer();

  const canRequestCode = isValidPhoneDigits(phone);
  const canComplete =
    name.trim() !== "" &&
    birth.length === BIRTH_LENGTH &&
    gender.length === GENDER_LENGTH &&
    carrier !== null &&
    isValidPhoneDigits(phone) &&
    codeConfirmed;

  const handleRequestOrResend = () => {
    if (!canRequestCode) return;
    setCodeRequested(true);
    setCodeConfirmed(false);
    setCode("");
    otpTimer.start();
  };

  const handleConfirmCode = () => {
    if (code.trim().length !== OTP_CODE_LENGTH) {
      toast("인증번호 6자리를 입력해 주세요.");
      return;
    }
    setCodeConfirmed(true);
    toast("인증번호가 확인되었습니다.");
  };

  /** 숫자만 담은 번호를 내 정보 화면에 돌려주고 돌아간다(앱 Navigator.pop(_phoneDigits)). */
  const handleComplete = () => {
    if (!canComplete) return;
    queryClient.setQueryData(academyMyKeys.contactEditResult, phone);
    navigate(-1);
  };

  return (
    <MySubPage title="연락처 수정">
      <div className="flex-1 px-5 pb-4 pt-6">
        <h2 className="text-[22px] font-bold leading-[1.3] tracking-[-0.4px] text-app-gray-900">본인인증이 필요해요</h2>
        <div className="mt-6">
          <Input placeholder="이름" value={name} onChange={(event) => setName(event.target.value)} className={IDENTITY_FIELD_CLASS} />
        </div>
        <div className="mt-2.5">
          <RrnRow birth={birth} gender={gender} onBirthChange={setBirth} onGenderChange={setGender} />
        </div>
        <div className="mt-[18px]">
          <CarrierGrid selected={carrier} onSelect={setCarrier} />
        </div>
        <div className="mt-5 flex items-center gap-2">
          <Input
            type="tel"
            inputMode="numeric"
            placeholder="'-' 없이 휴대폰번호 입력"
            value={phone}
            maxLength={PHONE_MAX_LENGTH}
            onChange={(event) => setPhone(digitsOnly(event.target.value))}
            className={cn(IDENTITY_FIELD_CLASS, "min-w-0 flex-1")}
          />
          <PillButton label={codeRequested ? "재전송" : "인증 요청"} enabled={canRequestCode} onTap={handleRequestOrResend} />
        </div>
        {codeRequested && (
          <div className="mt-2.5 flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Input
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="6자리 입력"
                value={code}
                maxLength={OTP_CODE_LENGTH}
                onChange={(event) => setCode(digitsOnly(event.target.value))}
                className={cn(IDENTITY_FIELD_CLASS, "pr-16")}
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-body-sm font-semibold tabular-nums text-app-green2">
                {otpTimer.text}
              </span>
            </div>
            <PillButton label="확인" enabled={code.length === OTP_CODE_LENGTH} onTap={handleConfirmCode} />
          </div>
        )}
      </div>
      <div className="sticky bottom-0 bg-white px-5 pb-3 pt-2">
        <button
          type="button"
          disabled={!canComplete}
          onClick={handleComplete}
          className="h-[52px] w-full rounded-[10px] bg-app-green2 text-title-md font-medium text-white disabled:bg-app-gray-300"
        >
          인증 완료
        </button>
      </div>
    </MySubPage>
  );
};

export default ApiAcademyContactEditPage;
