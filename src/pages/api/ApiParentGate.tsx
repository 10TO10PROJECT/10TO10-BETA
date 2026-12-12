import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Outlet, useNavigate } from "react-router-dom";
import { logError } from "@/lib/errorLogger";
import { resolveHomePath, PARENT_HOME_PATH } from "@/lib/session";

/**
 * 학부모 화면(`/p/*`)의 접근 확인. 학원 계정이 주소를 직접 입력해 들어오면 학원 화면으로 돌려보낸다.
 * 계정 확인에 실패하면 막지 않는다. 각 화면이 자체 오류 안내를 보여 준다.
 */
const ApiParentGate = () => {
  const navigate = useNavigate();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    resolveHomePath()
      .then((homePath) => {
        if (cancelled) return;
        if (homePath === null || homePath === PARENT_HOME_PATH) {
          setChecked(true);
          return;
        }
        navigate(homePath, { replace: true });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        logError("ApiParentGate", error);
        setChecked(true);
      });
    return () => {
      cancelled = true;
    };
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

export default ApiParentGate;
