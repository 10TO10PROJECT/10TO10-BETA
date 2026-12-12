// 앱 onboarding/academy_onboarding_choice_page.dart: 학원 가입 방식 선택(새 학원 등록 / 초대코드 참여).
import { useState, type ReactNode } from "react";
import { KeyRound, Store } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { StepFrame } from "@/pages/apiAuth/parts";
import { cn } from "@/lib/utils";
import { ONBOARDING_PATHS, ONBOARDING_PROGRESS, OnboardingNextButton, useOnboardingMode, useRestartAcademyRoute } from "./parts";

type OnboardingPath = "register" | "join";

const PATH_ICON_SIZE = 24;

interface PathCardProps {
  isSelected: boolean;
  icon: ReactNode;
  title: string;
  subtitle: string;
  onTap: () => void;
}

/** 유형 선택 화면의 카드와 같은 모양의 선택 카드 (78px · radius 12) */
const PathCard = ({ isSelected, icon, title, subtitle, onTap }: PathCardProps) => (
  <button
    type="button"
    aria-pressed={isSelected}
    onClick={onTap}
    className={cn(
      "flex h-[78px] w-full items-center rounded-xl border px-5 text-left",
      isSelected ? "border-app-green2 bg-app-green2/[0.12]" : "border-app-gray-100 bg-white",
    )}
  >
    <span className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-app-gray-50 text-app-green2">
      {icon}
    </span>
    <span className="ml-4 min-w-0 flex-1">
      <span className="block text-title-md font-semibold text-app-gray-900">{title}</span>
      <span className="mt-1 block text-body-sm text-app-gray-700">{subtitle}</span>
    </span>
  </button>
);

const ApiAcademyOnboardingChoicePage = () => {
  const navigate = useNavigate();
  const { inSignup, withMode } = useOnboardingMode();
  const restartRoute = useRestartAcademyRoute();
  const [selected, setSelected] = useState<OnboardingPath | null>(null);

  const goNext = () => {
    if (selected === null) return;
    navigate(withMode(selected === "register" ? ONBOARDING_PATHS.info : ONBOARDING_PATHS.joinCode));
  };

  // 가입 흐름에서는 계정이 이미 만들어졌으므로 뒤로 가면 인증 화면 대신 첫 화면 판단으로 보낸다.
  const handleBack = () => {
    if (inSignup) {
      void restartRoute();
      return;
    }
    navigate(-1);
  };

  return (
    <StepFrame
      progressStep={inSignup ? ONBOARDING_PROGRESS.choice : undefined}
      title={"학원 가입 방식을\n선택해주세요"}
      description="새 학원을 등록하거나, 받은 초대코드로 참여할 수 있어요."
      onBack={handleBack}
      footer={<OnboardingNextButton onPressed={selected !== null ? goNext : undefined} />}
    >
      <div className="mt-24 flex flex-col gap-4">
        <PathCard
          isSelected={selected === "register"}
          icon={<Store size={PATH_ICON_SIZE} />}
          title="새 학원 등록하기"
          subtitle="원장·대표라면 학원 정보를 등록해요"
          onTap={() => setSelected("register")}
        />
        <PathCard
          isSelected={selected === "join"}
          icon={<KeyRound size={PATH_ICON_SIZE} />}
          title="초대코드로 참여하기"
          subtitle="강사·직원이라면 받은 초대코드를 입력해요"
          onTap={() => setSelected("join")}
        />
      </div>
    </StepFrame>
  );
};

export default ApiAcademyOnboardingChoicePage;
