import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SESSION_EXPIRED_EVENT } from "@/lib/api/client";
import { isApiAuthEnabled } from "@/lib/api/config";
import { hasSession } from "@/lib/session";

/**
 * 앱처럼 로그인한 사용자만 화면을 볼 수 있게 하는 레이아웃 라우트.
 * 세션이 없으면 로그인 화면으로 보내고, 로그인 뒤 원래 주소로 돌아오게 한다.
 */
const RequireAuth = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const redirectToLogin = () => {
      const redirect = `${location.pathname}${location.search}`;
      navigate(`/auth?redirect=${encodeURIComponent(redirect)}`, { replace: true });
    };

    hasSession()
      .then((loggedIn) => {
        if (cancelled) return;
        if (!loggedIn) {
          redirectToLogin();
          return;
        }
        setChecked(true);
      })
      .catch(() => {
        if (!cancelled) redirectToLogin();
      });

    // 로그아웃하거나 세션이 만료되면 첫 화면으로 보낸다.
    const goToLanding = () => navigate("/", { replace: true });
    window.addEventListener(SESSION_EXPIRED_EVENT, goToLanding);
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (!isApiAuthEnabled && event === "SIGNED_OUT") goToLanding();
    });

    return () => {
      cancelled = true;
      window.removeEventListener(SESSION_EXPIRED_EVENT, goToLanding);
      subscription.unsubscribe();
    };
    // 주소가 바뀔 때마다 다시 확인할 필요는 없다. 로그아웃은 위 구독이 처리한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  if (!checked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-app-shell">
        <Loader2 className="h-8 w-8 animate-spin text-app-main" />
      </div>
    );
  }

  return <Outlet />;
};

export default RequireAuth;
