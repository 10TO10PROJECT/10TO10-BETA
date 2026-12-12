import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Outlet, useNavigate } from "react-router-dom";
import { logError } from "@/lib/errorLogger";
import { resolveHomePath, ACADEMY_HOME_PATH } from "@/lib/session";

/**
 * 학원 화면(`/admin/*`)의 접근 확인. 승인된 학원 계정만 들어올 수 있다.
 * 학부모 계정이나 승인 전 학원 계정은 각자의 첫 화면으로 돌려보낸다 (앱 AuthGate 와 같은 분기).
 */
const ApiAcademyGate = () => {
  const navigate = useNavigate();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    resolveHomePath()
      .then((homePath) => {
        if (cancelled) return;
        if (homePath === ACADEMY_HOME_PATH) {
          setAllowed(true);
          return;
        }
        navigate(homePath ?? "/", { replace: true });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        logError("ApiAcademyGate", error);
        navigate("/", { replace: true });
      });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  if (!allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-app-shell">
        <Loader2 className="h-8 w-8 animate-spin text-app-main" />
      </div>
    );
  }

  return <Outlet />;
};

export default ApiAcademyGate;
