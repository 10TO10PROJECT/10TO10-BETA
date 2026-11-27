import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { getHomePathForUser } from "@/lib/roleHome";
import mainLogoImage from "@/assets/app/common/mainlogo.png";

/**
 * 앱 LoginPage 와 같은 첫 화면: 민트 배경 + 메인 로고 + "회원가입하기" / "로그인하기".
 * 회원가입하기는 가입 단계(시작 안내)로, 로그인하기는 휴대폰 로그인 화면으로 간다.
 */
const LoginLandingPage = () => {
  const navigate = useNavigate();

  // 앱처럼 이미 로그인한 사용자는 첫 화면을 건너뛰고 역할별 홈으로 간다.
  useEffect(() => {
    let cancelled = false;
    supabase.auth
      .getSession()
      .then(async ({ data: { session } }) => {
        if (cancelled || !session) return;
        const homePath = await getHomePathForUser(session.user.id);
        if (!cancelled) navigate(homePath, { replace: true });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  return (
    <div className="flex min-h-screen min-h-dvh flex-col bg-app-shell">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col bg-app-main pt-[max(2rem,env(safe-area-inset-top))]">
        <div className="flex flex-1 items-center justify-center">
          <img
            src={mainLogoImage}
            alt="10to10 로고"
            className="h-[200px] w-[200px] rounded-[40px] object-cover"
          />
        </div>

        <div className="space-y-4 px-6 pb-[calc(env(safe-area-inset-bottom)+100px)]">
          <button
            type="button"
            onClick={() => navigate("/auth?mode=signup")}
            className="h-12 w-full rounded-md bg-white/80 text-title-md font-medium text-app-green2"
          >
            회원가입하기
          </button>
          <button
            type="button"
            onClick={() => navigate("/auth")}
            className="h-12 w-full rounded-md border border-white text-title-md font-medium text-white"
          >
            로그인하기
          </button>
        </div>
      </div>
    </div>
  );
};

export default LoginLandingPage;
