// 앱 signup/presentation/signup_complete_page.dart 의 학원 분기: 학원 등록·참여 신청 완료.
// `?kind=join` 이면 참여 신청 완료, 아니면 등록 신청(가입 흐름에서는 가입 신청) 완료 문구를 보여 준다.
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import completeImage from "@/assets/app/signup/admin-complete.png";
import { useOnboardingMode, useRestartAcademyRoute } from "./parts";

const KIND_QUERY_KEY = "kind";
const JOIN_KIND = "join";

function completeTitle(isJoin: boolean, inSignup: boolean): string {
  if (isJoin) return "참여 신청이\n완료되었어요";
  return inSignup ? "가입 신청이\n완료되었어요" : "등록 신청이\n완료되었어요";
}

const ApiAcademyOnboardingCompletePage = () => {
  const [searchParams] = useSearchParams();
  const { inSignup } = useOnboardingMode();
  const restartRoute = useRestartAcademyRoute();
  const [isStarting, setIsStarting] = useState(false);
  const isJoin = searchParams.get(KIND_QUERY_KEY) === JOIN_KIND;

  /** 첫 화면을 다시 판단한다: 승인됐으면 학원 홈, 아니면 승인 대기·미등록 안내. */
  const start = async () => {
    if (isStarting) return;
    setIsStarting(true);
    try {
      await restartRoute();
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div className="flex min-h-screen min-h-dvh flex-col bg-app-shell">
      <div className="relative mx-auto flex w-full max-w-lg flex-1 flex-col bg-white">
        {/* 신청이 이미 접수됐으므로 뒤로가기 버튼을 두지 않는다(앱은 비활성). */}
        <div className="h-14 shrink-0" />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-[38px]">
          <img src={completeImage} alt="" className="h-[222px] -translate-y-8 object-contain" />
        </div>
        <div className="relative flex flex-1 flex-col px-6 pb-[35px] pt-2">
          <h1 className="whitespace-pre-line text-headline-main font-semibold text-app-text">{completeTitle(isJoin, inSignup)}</h1>
          <p className="mt-2 whitespace-pre-line text-body-sm text-app-gray-600">
            {isJoin
              ? "학원 관리자가 승인하면 이용할 수 있어요."
              : "관리자 승인까지 영업일 기준 1~3일이 소요돼요.\n결과는 문자로 알려드려요."}
          </p>
          <div className="min-h-6 flex-1" />
          <button
            type="button"
            onClick={() => void start()}
            className="flex h-12 w-full shrink-0 items-center justify-center rounded-lg bg-app-green2 text-title-md font-medium text-white"
          >
            {isStarting ? <Loader2 className="h-5 w-5 animate-spin" aria-label="이동 중" /> : "10to10 시작하기"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ApiAcademyOnboardingCompletePage;
