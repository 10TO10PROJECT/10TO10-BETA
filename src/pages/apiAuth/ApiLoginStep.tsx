import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { sendOtp, verifyOtp, type IdentityCarrier } from "@/lib/api/auth";
import { apiErrorMessage } from "@/lib/api/client";
import { tokenStorage } from "@/lib/api/tokenStorage";
import {
  CarrierGrid,
  IDENTITY_FIELD_CLASS,
  OTP_CODE_LENGTH,
  PHONE_MAX_LENGTH,
  SideButton,
  StepFrame,
  digitsOnly,
  isValidPhoneDigits,
} from "./parts";

const OTP_VALID_SECONDS = 180;

const formatTimer = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

interface ApiLoginStepProps {
  onBack: () => void;
  onLoggedIn: () => void;
  onGoToSignup: () => void;
}

/**
 * 앱 LoginPhoneAuthPage: 통신사 선택 → 번호 입력·인증 요청 → 인증번호 확인 → "인증 완료".
 * 가입되지 않은 번호면 로그인시키지 않고 가입을 안내한다.
 */
const ApiLoginStep = ({ onBack, onLoggedIn, onGoToSignup }: ApiLoginStepProps) => {
  const [carrier, setCarrier] = useState<IdentityCarrier | null>(null);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [requestedPhone, setRequestedPhone] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [requesting, setRequesting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (secondsLeft <= 0 || confirmed) return;
    const timer = window.setTimeout(() => setSecondsLeft((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft, confirmed]);

  const canRequest = isValidPhoneDigits(phone) && !requesting && !confirmed;
  const canConfirm = code.length === OTP_CODE_LENGTH && !confirming && !confirmed;

  const handleRequest = async () => {
    if (!canRequest) return;
    setRequesting(true);
    try {
      await sendOtp({ phone, carrier: carrier ?? undefined });
      setRequestedPhone(phone);
      setCode("");
      setSecondsLeft(OTP_VALID_SECONDS);
    } catch (error) {
      toast.error(apiErrorMessage(error, "인증번호를 보내지 못했어요."));
    } finally {
      setRequesting(false);
    }
  };

  const handleConfirm = async () => {
    if (!requestedPhone || !canConfirm) return;
    setConfirming(true);
    try {
      const { isNew } = await verifyOtp({ phone: requestedPhone, code });
      if (isNew) {
        // 가입 절차를 거치지 않은 번호는 로그인 상태로 두지 않는다.
        tokenStorage.clear();
        toast.error("가입되지 않은 번호입니다. 회원가입을 진행해주세요.");
        return;
      }
      setConfirmed(true);
      toast.success("인증번호가 확인되었습니다.");
    } catch (error) {
      toast.error(apiErrorMessage(error, "인증번호를 확인하지 못했어요."));
    } finally {
      setConfirming(false);
    }
  };

  return (
    <StepFrame
      title={"휴대폰 번호로\n로그인해주세요"}
      description="가입 시 사용한 휴대폰 번호로 인증해주세요."
      onBack={onBack}
      footer={
        <>
          <Button className="w-full" size="lg" disabled={!carrier || !confirmed} onClick={onLoggedIn}>
            인증 완료
          </Button>
          <p className="mt-4 text-center text-body-sm text-app-gray-600">
            계정이 없으신가요?{" "}
            <button
              type="button"
              onClick={onGoToSignup}
              className="font-semibold text-app-green2 underline underline-offset-2"
            >
              회원가입
            </button>
          </p>
        </>
      }
    >
      <div className="mt-8">
        <CarrierGrid selected={carrier} onSelect={setCarrier} />
      </div>
      <div className="mt-5 flex gap-2">
        <Input
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          placeholder="'-' 없이 휴대폰번호 입력"
          value={phone}
          maxLength={PHONE_MAX_LENGTH}
          disabled={confirmed}
          onChange={(event) => setPhone(digitsOnly(event.target.value))}
          className={IDENTITY_FIELD_CLASS}
        />
        <SideButton label={requestedPhone ? "재전송" : "인증 요청"} disabled={!canRequest} onClick={handleRequest} />
      </div>
      {requestedPhone && (
        <div className="mt-2.5 flex gap-2">
          <div className="relative flex-1">
            <Input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="6자리 입력"
              value={code}
              maxLength={OTP_CODE_LENGTH}
              disabled={confirmed}
              onChange={(event) => setCode(digitsOnly(event.target.value))}
              className={`${IDENTITY_FIELD_CLASS} pr-14`}
            />
            {!confirmed && (
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-body-sm font-semibold tabular-nums text-app-green2">
                {formatTimer(secondsLeft)}
              </span>
            )}
          </div>
          <SideButton label="확인" disabled={!canConfirm} onClick={handleConfirm} />
        </div>
      )}
      <div className="h-4" />
    </StepFrame>
  );
};

export default ApiLoginStep;
