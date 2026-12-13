import { useEffect, useState } from "react";
import { ShieldAlert } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { tokenStorage } from "@/lib/api/tokenStorage";
import { resolveHomePath, signOutSession } from "@/lib/session";
import ApiLoginStep from "./ApiLoginStep";
import ApiSignupFlow from "./ApiSignupFlow";

type Mode = "login" | "signup";

const NOTICE_UNSUPPORTED = "unsupported";
// 가입 흐름에서 들어온 온보딩임을 알려 진행률과 완료 문구를 맞춘다.
const ACADEMY_SIGNUP_ONBOARDING_PATH = "/academy/onboarding?signup=1";

/** 로그인 후 돌아갈 경로. 사이트 안의 경로만 허용한다. */
function safeRedirect(value: string | null): string | null {
  if (!value) return null;
  const path = value.trim();
  if (!path.startsWith("/") || path.includes("//") || path.startsWith("/auth")) return null;
  return path;
}

/**
 * 앱 백엔드(휴대폰 인증) 로그인·가입 화면. `VITE_AUTH_PROVIDER=api` 일 때 `/auth` 에 연결된다.
 */
const ApiAuthPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = safeRedirect(searchParams.get("redirect"));
  const showUnsupportedNotice = searchParams.get("notice") === NOTICE_UNSUPPORTED;
  const [mode, setMode] = useState<Mode>(searchParams.get("mode") === "signup" ? "signup" : "login");

  const goHome = async (preferred: string | null) => {
    try {
      const homePath = await resolveHomePath();
      navigate(preferred ?? homePath ?? "/", { replace: true });
    } catch {
      toast.error("계정 정보를 확인하지 못했어요. 다시 시도해주세요.");
    }
  };

  // 이미 로그인한 상태로 들어오면 홈으로 보낸다. redirect 는 따르지 않는다:
  // 아직 앱 백엔드로 옮기지 않은 화면이 이 화면으로 되돌려 보내면 무한 반복이 되기 때문이다.
  useEffect(() => {
    if (showUnsupportedNotice || mode === "signup" || !tokenStorage.accessToken) return;
    void goHome(null);
    // 처음 들어올 때 한 번만 확인한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (showUnsupportedNotice) {
    return (
      <div className="flex min-h-screen min-h-dvh flex-col bg-app-shell">
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col bg-white px-6 pb-[35px]">
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <ShieldAlert className="h-12 w-12 text-app-green2" strokeWidth={1.5} />
            <p className="mt-4 text-title-lg font-semibold text-app-gray-900">웹에서 아직 지원하지 않는 계정이에요</p>
            <p className="mt-2 text-body-md text-app-gray-600">학부모 또는 학원 계정으로 다시 로그인해 주세요.</p>
          </div>
          <Button
            className="w-full"
            size="lg"
            onClick={async () => {
              await signOutSession();
              navigate("/", { replace: true });
            }}
          >
            로그아웃
          </Button>
        </div>
      </div>
    );
  }

  if (mode === "signup") {
    return (
      <ApiSignupFlow
        onExit={() => navigate("/")}
        onDone={() => void goHome(null)}
        onAcademyVerified={() => navigate(ACADEMY_SIGNUP_ONBOARDING_PATH, { replace: true })}
      />
    );
  }

  return (
    <ApiLoginStep
      onBack={() => navigate("/")}
      onLoggedIn={() => void goHome(redirect)}
      onGoToSignup={() => setMode("signup")}
    />
  );
};

export default ApiAuthPage;
