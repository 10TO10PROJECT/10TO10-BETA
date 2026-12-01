import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import BottomNavigation from "@/components/BottomNavigation";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import StudentBottomNavigation from "@/components/StudentBottomNavigation";
import SuperAdminBottomNavigation from "@/components/SuperAdminBottomNavigation";
import { Switch } from "@/components/ui/switch";
import { ChevronRight } from "lucide-react";
import AppHeader from "@/components/app/AppHeader";
import { toast } from "sonner";

// 앱 SettingsSectionLabel · SettingsCard · 설정 행 형태
const SECTION_LABEL_CLASS = "px-1 pb-2 text-body-md text-app-gray-600";
const SETTINGS_CARD_CLASS = "overflow-hidden rounded-xl border border-app-gray-100 bg-white";
const ROW_CLASS = "flex items-center justify-between gap-3 p-4";
const TOGGLE_ROW_CLASS = "flex items-center justify-between gap-3 px-4 py-3.5";
const ROW_LABEL_CLASS = "flex-1 text-title-md font-medium text-app-gray-900";
const ROW_DIVIDER_CLASS = "mx-4 h-px bg-app-gray-100";

const SettingsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<any>(null);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [marketingEnabled, setMarketingEnabled] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  // Determine which navigation to show based on current path
  const isAdminRoute = location.pathname.startsWith("/admin");
  const isStudentRoute = location.pathname.startsWith("/s/");
  const isSuperRoute = location.pathname.startsWith("/super/");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });
  }, []);

  const handleToggle = (setting: string, value: boolean) => {
    switch (setting) {
      case "push":
        setPushEnabled(value);
        toast.success(value ? "푸시 알림이 활성화되었습니다" : "푸시 알림이 비활성화되었습니다");
        break;
      case "marketing":
        setMarketingEnabled(value);
        toast.success(value ? "마케팅 수신에 동의했습니다" : "마케팅 수신을 거부했습니다");
        break;
      case "darkMode":
        setDarkMode(value);
        toast.info("다크 모드 기능은 준비 중입니다");
        break;
    }
  };

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <AppHeader title="설정" />

      <main className="mx-auto max-w-lg px-4 pt-5">
        {/* Notification Settings */}
        <h2 className={SECTION_LABEL_CLASS}>알림 설정</h2>
        <div className={SETTINGS_CARD_CLASS}>
          <div className={TOGGLE_ROW_CLASS}>
            <label htmlFor="push" className={ROW_LABEL_CLASS}>푸시 알림</label>
            <Switch
              id="push"
              checked={pushEnabled}
              onCheckedChange={(v) => handleToggle("push", v)}
            />
          </div>
          <div className={ROW_DIVIDER_CLASS} />
          <div className={TOGGLE_ROW_CLASS}>
            <label htmlFor="marketing" className={ROW_LABEL_CLASS}>마케팅 알림</label>
            <Switch
              id="marketing"
              checked={marketingEnabled}
              onCheckedChange={(v) => handleToggle("marketing", v)}
            />
          </div>
        </div>

        {/* Display Settings */}
        <h2 className={`mt-6 ${SECTION_LABEL_CLASS}`}>화면 설정</h2>
        <div className={SETTINGS_CARD_CLASS}>
          <div className={TOGGLE_ROW_CLASS}>
            <label htmlFor="darkMode" className={ROW_LABEL_CLASS}>다크 모드</label>
            <Switch
              id="darkMode"
              checked={darkMode}
              onCheckedChange={(v) => handleToggle("darkMode", v)}
            />
          </div>
          <div className={ROW_DIVIDER_CLASS} />
          <div className={ROW_CLASS}>
            <span className={ROW_LABEL_CLASS}>언어</span>
            <span className="text-body-md text-app-gray-500">한국어</span>
          </div>
        </div>

        {/* Account & Privacy */}
        <h2 className={`mt-6 ${SECTION_LABEL_CLASS}`}>계정 및 개인정보</h2>
        <div className={SETTINGS_CARD_CLASS}>
          <button type="button" className={`w-full text-left ${ROW_CLASS}`}>
            <span className={ROW_LABEL_CLASS}>개인정보 처리방침</span>
            <ChevronRight className="h-5 w-5 text-app-gray-400" />
          </button>
          <div className={ROW_DIVIDER_CLASS} />
          <button type="button" className={`w-full text-left ${ROW_CLASS}`}>
            <span className={ROW_LABEL_CLASS}>이용약관</span>
            <ChevronRight className="h-5 w-5 text-app-gray-400" />
          </button>
        </div>

        {/* App Info */}
        <h2 className={`mt-6 ${SECTION_LABEL_CLASS}`}>앱 정보</h2>
        <div className={SETTINGS_CARD_CLASS}>
          <div className={ROW_CLASS}>
            <span className={ROW_LABEL_CLASS}>버전</span>
            <span className="text-body-md text-app-gray-500">1.0.0</span>
          </div>
        </div>

        {user && (
          <div className={`mt-4 ${SETTINGS_CARD_CLASS}`}>
            <button type="button" className={`w-full text-left ${ROW_CLASS}`}>
              <span className={ROW_LABEL_CLASS}>회원 탈퇴</span>
              <ChevronRight className="h-5 w-5 text-app-gray-400" />
            </button>
          </div>
        )}
      </main>

      {isAdminRoute ? (
        <AdminBottomNavigation />
      ) : isSuperRoute ? (
        <SuperAdminBottomNavigation />
      ) : isStudentRoute ? (
        <StudentBottomNavigation />
      ) : (
        <BottomNavigation />
      )}
    </div>
  );
};

export default SettingsPage;
