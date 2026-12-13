// 앱 onboarding/academy_join_code_page.dart: 초대코드로 학원에 참여 신청(강사·직원).
// 코드 확인(verify-code)으로 학원·지점을 보여 준 뒤 참여 신청(join)한다. 코드를 고치면 다시 확인해야 한다.
import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { joinAcademy, verifyAcademyJoinCode, type AcademyJoinPreview } from "@/lib/api/academyOnboarding";
import { apiErrorMessage } from "@/lib/api/client";
import { StepFrame } from "@/pages/apiAuth/parts";
import { cn } from "@/lib/utils";
import {
  ONBOARDING_INPUT_CLASS,
  ONBOARDING_PATHS,
  ONBOARDING_PROGRESS,
  ONBOARDING_SIDE_BUTTON_CLASS,
  OnboardingNextButton,
  useAcademyOnboardingConflict,
  useOnboardingMode,
} from "./parts";

const CODE_INPUT_ID = "academy-join-code";

/** 확인에 성공한 코드와 그 결과. 코드를 고치면 지운다. */
interface VerifiedCode {
  code: string;
  preview: AcademyJoinPreview;
}

/** 확인된 학원·지점 정보. 응답에서 학원명을 못 읽으면 일반 문구를 보여 준다. */
const JoinPreviewCard = ({ preview }: { preview: AcademyJoinPreview }) => (
  <div className="mt-5 flex w-full items-start rounded-xl bg-app-green2/[0.12] p-4">
    <CheckCircle2 size={20} className="shrink-0 text-app-green2" aria-hidden />
    <div className="ml-2 min-w-0 flex-1">
      <p className="text-title-md font-semibold text-app-gray-900">{preview.organizationName ?? "확인된 학원"}</p>
      {preview.branchName !== null && <p className="mt-1 text-body-sm text-app-gray-700">{preview.branchName}</p>}
      {preview.address !== null && <p className="mt-1 text-body-sm text-app-gray-600">{preview.address}</p>}
      <p className="mt-2 text-body-sm text-app-gray-600">이 학원에 참여 신청할까요? 학원 관리자가 승인하면 이용할 수 있어요.</p>
    </div>
  </div>
);

const ApiAcademyJoinCodePage = () => {
  const navigate = useNavigate();
  const { inSignup, withMode } = useOnboardingMode();
  const handleConflict = useAcademyOnboardingConflict();
  const [code, setCode] = useState("");
  const [verified, setVerified] = useState<VerifiedCode | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  const isBusy = isVerifying || isJoining;
  const canVerify = code.trim().length > 0 && !isBusy;

  const handleCodeChange = (value: string) => {
    setCode(value);
    setVerified(null);
    setErrorText(null);
  };

  const verify = async () => {
    const trimmed = code.trim();
    if (trimmed.length === 0 || isBusy) return;
    setIsVerifying(true);
    setErrorText(null);
    try {
      const preview = await verifyAcademyJoinCode(trimmed);
      setVerified({ code: trimmed, preview });
    } catch (error) {
      setErrorText(apiErrorMessage(error, "초대코드를 확인하지 못했어요."));
    } finally {
      setIsVerifying(false);
    }
  };

  const join = async () => {
    if (verified === null || isBusy) return;
    setIsJoining(true);
    try {
      await joinAcademy(verified.code);
      navigate(withMode(ONBOARDING_PATHS.complete, { kind: "join" }));
    } catch (error) {
      if (handleConflict(error)) return;
      toast(apiErrorMessage(error, "참여 신청을 하지 못했어요."));
    } finally {
      setIsJoining(false);
    }
  };

  // 신청 중에는 뒤로 가지 않는다(앱 backEnabled).
  const handleBack = () => {
    if (!isJoining) navigate(-1);
  };

  return (
    <StepFrame
      progressStep={inSignup ? ONBOARDING_PROGRESS.joinCode : undefined}
      title={"초대코드를\n입력해주세요"}
      description="학원 관리자에게 받은 초대코드를 입력해주세요."
      onBack={handleBack}
      footer={
        <OnboardingNextButton
          label="참여 신청"
          onPressed={verified !== null && !isBusy ? () => void join() : undefined}
          isLoading={isJoining}
          rounded="lg"
        />
      }
    >
      <label htmlFor={CODE_INPUT_ID} className="mt-[52px] block text-body-sm text-app-text">
        초대코드
      </label>
      <form
        className="mt-2 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void verify();
        }}
      >
        <input
          id={CODE_INPUT_ID}
          type="text"
          value={code}
          disabled={isBusy}
          autoCorrect="off"
          autoCapitalize="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="done"
          placeholder="초대코드를 입력해주세요"
          onChange={(event) => handleCodeChange(event.target.value)}
          className={cn(
            ONBOARDING_INPUT_CLASS,
            "min-w-0 flex-1",
            errorText !== null && "border-app-error focus:border-app-error",
          )}
        />
        <button type="submit" disabled={!canVerify} className={ONBOARDING_SIDE_BUTTON_CLASS}>
          {isVerifying ? <Loader2 className="h-[18px] w-[18px] animate-spin" aria-label="확인 중" /> : "확인"}
        </button>
      </form>
      {errorText !== null && <p className="mt-2 text-body-sm text-app-error">{errorText}</p>}
      {verified !== null && <JoinPreviewCard preview={verified.preview} />}
    </StepFrame>
  );
};

export default ApiAcademyJoinCodePage;
