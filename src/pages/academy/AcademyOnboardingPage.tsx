import { useState, useEffect } from "react";
import Logo from "@/components/Logo";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useBusinessVerification } from "@/hooks/useBusinessVerification";
import { useAcademyMembership } from "@/hooks/useAcademyMembership";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Building2, ChevronLeft, KeyRound, Loader2, Lock } from "lucide-react";
import OptionCard from "@/components/app/my/OptionCard";

const AcademyOnboardingPage = () => {
  const navigate = useNavigate();
  const { isVerified, loading: verificationLoading } = useBusinessVerification();
  const { memberships, loading: membershipLoading, joinByCode } = useAcademyMembership();
  const [joinCode, setJoinCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth?role=admin&mode=email");
        return;
      }
      setCheckingAuth(false);
    };
    checkAuth();
  }, [navigate]);

  useEffect(() => {
    // If user already has academy membership, redirect to dashboard
    if (!membershipLoading && memberships.length > 0) {
      navigate("/academy/dashboard");
    }
  }, [memberships, membershipLoading, navigate]);

  const handleJoinByCode = async () => {
    if (!joinCode.trim()) {
      toast.error("참여 코드를 입력해주세요");
      return;
    }

    setJoining(true);
    const result = await joinByCode(joinCode.trim());
    setJoining(false);

    if (result.success) {
      toast.success(`${result.academyName}에 참여했습니다!`);
      navigate("/academy/dashboard");
    } else {
      toast.error(result.error || "참여에 실패했습니다");
    }
  };

  const handleRegisterNewAcademy = () => {
    if (!isVerified) {
      toast.error("새 학원을 등록하려면 사업자 인증이 필요합니다");
      navigate('/admin/verification');
      return;
    }
    navigate('/academy/setup');
  };

  if (checkingAuth || membershipLoading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-app-green2" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen min-h-dvh flex-col bg-app-shell">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col bg-white">
        {/* 뒤로가기만 있는 상단 바 (앱 SignupBackAppBar) */}
        <header className="relative flex h-14 shrink-0 items-center px-1">
          <div className="pointer-events-none absolute inset-x-0 flex justify-center">
            <Logo size="sm" showText={false} />
          </div>
          <button
            type="button"
            aria-label="뒤로가기"
            onClick={() => navigate(-1)}
            className="flex h-11 w-11 items-center justify-center text-app-gray-800"
          >
            <ChevronLeft className="h-7 w-7" strokeWidth={1.75} />
          </button>
        </header>

        <main className="flex flex-1 flex-col px-6 pb-[35px] pt-10">
          <h1 className="whitespace-pre-line text-headline-main font-semibold text-app-text">
            {"학원 가입 방식을\n선택해주세요"}
          </h1>
          <p className="mt-2 text-body-sm text-app-gray-600">
            새 학원을 등록하거나, 받은 참여 코드로 참여할 수 있어요.
          </p>

          {/* Option 1: Register New Academy */}
          <div className="mt-12">
            <OptionCard
              icon={<Building2 className="h-6 w-6" />}
              title="새 학원 등록하기"
              description="원장·대표라면 학원 정보를 등록해요"
              onClick={handleRegisterNewAcademy}
              trailing={
                !isVerified && !verificationLoading ? (
                  <Lock className="ml-2 h-4 w-4 shrink-0 text-app-gray-400" />
                ) : undefined
              }
            />
            <p className="mt-2 px-1 text-body-sm text-app-gray-600">
              {isVerified
                ? "학원 정보를 입력하고 프로필을 생성합니다. 등록 후 다른 관리자를 초대할 수 있습니다."
                : "사업자 인증을 완료하면 학원을 등록할 수 있습니다."}
            </p>
          </div>

          {/* Option 2: Join Existing Academy */}
          <div className="mt-4 rounded-xl border border-app-gray-100 bg-white px-5 py-4">
            <div className="flex items-center">
              <span className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-app-gray-50 text-app-green2">
                <KeyRound className="h-6 w-6" />
              </span>
              <div className="ml-4 min-w-0 flex-1">
                <h2 className="text-title-md font-semibold text-app-gray-900">참여 코드로 참여하기</h2>
                <p className="mt-1 text-body-sm text-app-gray-700">
                  강사·직원이라면 받은 참여 코드를 입력해요
                </p>
              </div>
            </div>
            <p className="mt-5 text-body-sm text-app-text">참여 코드</p>
            <div className="mt-2 flex gap-2">
              <Input
                placeholder="참여 코드 (예: ABC123)"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={6}
                className="uppercase text-center tracking-widest font-mono"
              />
              <button
                type="button"
                onClick={handleJoinByCode}
                disabled={joining || !joinCode.trim()}
                className="flex h-11 w-[94px] shrink-0 items-center justify-center rounded-lg bg-app-gray-600 text-body-md font-medium text-white disabled:bg-app-gray-300"
              >
                {joining ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : "참여"}
              </button>
            </div>
            <p className="mt-2 text-body-sm text-app-gray-600">
              학원 원장님에게 받은 6자리 참여 코드를 입력하세요.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AcademyOnboardingPage;
