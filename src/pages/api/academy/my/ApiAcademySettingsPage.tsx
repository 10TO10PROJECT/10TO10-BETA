// 앱 features/academy/presentation/my/academy_settings_page.dart: 학원 계정 설정.
// 앱과 같이 알림 토글은 화면 안에서만 바뀌고(저장 API 없음) 앱 버전은 고정 값이다.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { MySubPage } from "@/pages/api/my/parts";
import {
  ACADEMY_MY_PATHS,
  SettingsCard,
  SettingsNavRow,
  SettingsSectionLabel,
  SettingsToggleRow,
  SettingsValueRow,
} from "./parts";

/** 개인정보 처리방침 웹 페이지 (앱 privacyPolicyUri) */
const PRIVACY_POLICY_URL = "https://10to10.kr/privacy";
const APP_VERSION = "1.0.0";

function openPrivacyPolicy(): void {
  const opened = window.open(PRIVACY_POLICY_URL, "_blank");
  if (!opened) {
    toast("개인정보 처리방침을 열지 못했어요.");
    return;
  }
  opened.opener = null;
}

const ApiAcademySettingsPage = () => {
  const navigate = useNavigate();
  const [reservationNoti, setReservationNoti] = useState(true);
  const [communityNoti, setCommunityNoti] = useState(true);
  const [promoNoti, setPromoNoti] = useState(false);

  return (
    <MySubPage title="설정">
      <div className="px-4 pb-10 pt-5">
        <SettingsSectionLabel>알림</SettingsSectionLabel>
        <div className="mt-2">
          <SettingsCard>
            <SettingsToggleRow label="예약 알림" value={reservationNoti} onChanged={setReservationNoti} showDivider />
            <SettingsToggleRow label="커뮤니티 알림" value={communityNoti} onChanged={setCommunityNoti} showDivider />
            <SettingsToggleRow label="프로모션 알림" value={promoNoti} onChanged={setPromoNoti} showDivider={false} />
          </SettingsCard>
        </div>
        <div className="mt-6">
          <SettingsSectionLabel>정보</SettingsSectionLabel>
        </div>
        <div className="mt-2">
          <SettingsCard>
            <SettingsNavRow label="개인정보 처리방침" onTap={openPrivacyPolicy} showDivider />
            <SettingsValueRow label="앱 버전" value={APP_VERSION} showDivider={false} />
          </SettingsCard>
        </div>
        <div className="mt-4">
          <SettingsCard>
            <SettingsNavRow label="탈퇴하기" onTap={() => navigate(ACADEMY_MY_PATHS.withdraw)} showDivider={false} />
          </SettingsCard>
        </div>
      </div>
    </MySubPage>
  );
};

export default ApiAcademySettingsPage;
