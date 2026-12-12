import { useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { apiErrorMessage } from "@/lib/api/client";
import { fetchMySettings, updateMySettings } from "@/lib/api/my";
import type { MySettings } from "@/lib/api/myModels";
import { tokenStorage } from "@/lib/api/tokenStorage";
import { withdrawAccount } from "@/lib/api/users";
import { ConfirmDialog, ErrorRetryView, LoadingView, MySubPage, myKeys } from "./parts";

/** 개인정보 처리방침 웹 페이지 (앱 privacyPolicyUri) */
const PRIVACY_POLICY_URL = "https://10to10.kr/privacy";

type NotificationKey = "reservationNotifications" | "communityNotifications" | "marketingNotifications";

const NOTIFICATION_ROWS: readonly { key: NotificationKey; label: string }[] = [
  { key: "reservationNotifications", label: "예약 알림" },
  { key: "communityNotifications", label: "커뮤니티 알림" },
  { key: "marketingNotifications", label: "프로모션 알림" },
];

const ROW_LABEL_CLASS = "min-w-0 flex-1 text-title-md font-medium text-app-gray-900";

const SectionLabel = ({ children }: { children: ReactNode }) => (
  <p className="px-1 text-body-md text-app-gray-600">{children}</p>
);

/** 앱 SettingsCard: 흰 테두리 카드. 행 사이에 안쪽 16px 구분선을 긋는다. */
const SettingsCard = ({ children }: { children: ReactNode }) => (
  <div className="overflow-hidden rounded-xl border border-app-gray-100 bg-white [&>*+*]:relative [&>*+*]:before:absolute [&>*+*]:before:inset-x-4 [&>*+*]:before:top-0 [&>*+*]:before:h-px [&>*+*]:before:bg-app-gray-100">
    {children}
  </div>
);

const NavRow = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="flex w-full items-center p-4 text-left">
    <span className={ROW_LABEL_CLASS}>{label}</span>
    <ChevronRight className="h-5 w-5 text-app-gray-400" />
  </button>
);

function openPrivacyPolicy(): void {
  const opened = window.open(PRIVACY_POLICY_URL, "_blank");
  if (!opened) {
    toast("개인정보 처리방침을 열지 못했어요.");
    return;
  }
  opened.opener = null;
}

/** 토글을 먼저 바꿔 보여 주고 저장한다. 실패하면 그 항목만 되돌린다 (앱 _update / _finishSave). */
function useSettingsToggles(fetched: MySettings | undefined) {
  const queryClient = useQueryClient();
  const [optimistic, setOptimistic] = useState<MySettings | null>(null);
  const pendingSaves = useRef(0);

  const finishSave = async () => {
    pendingSaves.current -= 1;
    if (pendingSaves.current > 0) return;
    try {
      await queryClient.fetchQuery({ queryKey: myKeys.settings, queryFn: fetchMySettings });
    } catch {
      // 다시 받아 오지 못하면 지금 보이는 값을 그대로 둔다.
      return;
    }
    if (pendingSaves.current === 0) setOptimistic(null);
  };

  const toggle = async (key: NotificationKey, value: boolean) => {
    if (!fetched) return;
    setOptimistic((current) => ({ ...(current ?? fetched), [key]: value }));
    pendingSaves.current += 1;
    try {
      await updateMySettings({ [key]: value });
    } catch (error) {
      setOptimistic((current) => ({ ...(current ?? fetched), [key]: !value }));
      toast(apiErrorMessage(error, "설정을 저장하지 못했어요."));
    } finally {
      await finishSave();
    }
  };

  return { settings: optimistic ?? fetched, toggle };
}

/** 앱 MySettingsPage: 마이 > 설정 (알림 설정 · 개인정보 처리방침 · 앱 버전 · 탈퇴) */
const ApiMySettingsPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: myKeys.settings, queryFn: fetchMySettings });
  const { settings, toggle } = useSettingsToggles(query.data);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  const handleWithdraw = async () => {
    if (isWithdrawing) return;
    setIsWithdrawing(true);
    try {
      await withdrawAccount();
    } catch (error) {
      setIsWithdrawing(false);
      toast(apiErrorMessage(error, "탈퇴하지 못했어요. 다시 시도해주세요."));
      return;
    }
    // 계정과 함께 서버 세션도 사라졌으므로 로그아웃 API 없이 이 기기의 토큰만 지운다.
    tokenStorage.clear();
    queryClient.clear();
    navigate("/", { replace: true });
  };

  const renderBody = () => {
    // 저장 뒤 다시 받아 오기에 실패해도 이전 값이 있으면 화면을 유지한다.
    if (!settings) {
      if (query.isError) {
        return (
          <ErrorRetryView
            message={apiErrorMessage(query.error, "설정을 불러오지 못했어요.")}
            onRetry={() => void query.refetch()}
          />
        );
      }
      return <LoadingView />;
    }
    return (
      <div className="px-4 pb-6 pt-5">
        <SectionLabel>알림</SectionLabel>
        <div className="mt-2">
          <SettingsCard>
            {NOTIFICATION_ROWS.map((row) => (
              <label key={row.key} className="flex items-center px-4 py-3.5">
                <span className={ROW_LABEL_CLASS}>{row.label}</span>
                <Switch
                  checked={settings[row.key]}
                  onCheckedChange={(value) => void toggle(row.key, value)}
                  className="data-[state=checked]:bg-app-green2"
                />
              </label>
            ))}
          </SettingsCard>
        </div>
        <div className="mt-6">
          <SectionLabel>정보</SectionLabel>
        </div>
        <div className="mt-2">
          <SettingsCard>
            <NavRow label="개인정보 처리방침" onClick={openPrivacyPolicy} />
            <div className="flex items-center p-4">
              <span className={ROW_LABEL_CLASS}>앱 버전</span>
              <span className="text-body-md text-app-gray-500">{settings.appVersion}</span>
            </div>
          </SettingsCard>
        </div>
        <div className="mt-4">
          <SettingsCard>
            <NavRow label="탈퇴하기" onClick={() => setWithdrawOpen(true)} />
          </SettingsCard>
        </div>
      </div>
    );
  };

  return (
    <MySubPage title="설정">
      {renderBody()}
      <ConfirmDialog
        open={withdrawOpen}
        onOpenChange={setWithdrawOpen}
        title="탈퇴하시겠습니까?"
        message="탈퇴 시 모든 정보가 사라집니다."
        confirmLabel="탈퇴하기"
        onConfirm={() => void handleWithdraw()}
        cancelClassName="bg-app-gray-100 text-app-gray-800"
        footerClassName="gap-2.5"
      />
    </MySubPage>
  );
};

export default ApiMySettingsPage;
