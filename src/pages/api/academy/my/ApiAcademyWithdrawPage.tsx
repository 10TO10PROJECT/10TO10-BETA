// 앱 features/academy/presentation/my/academy_withdraw_page.dart: 학원 계정 회원 탈퇴.
import { useState } from "react";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api/client";
import { withdrawAccount } from "@/lib/api/users";
import { ConfirmDialog, MySubPage } from "@/pages/api/my/parts";
import { useAcademyPermissions } from "../shared";
import { SettingsCard, SettingsSectionLabel, SettingsValueRow, useEndSession } from "./parts";

type InfoRow = readonly [label: string, value: string];

const DELETED_INFO: readonly InfoRow[] = [
  ["계정 정보", "이름, 연락처"],
  ["담당 채팅", "채팅방, 대화 내역"],
  ["작성 기록", "게시글, 댓글"],
  ["상담 이력", "예약 내역"],
];

/** 서버는 학원 원장(CEO)의 탈퇴를 막는다(409). */
const CEO_CONFIRM_INFO: readonly InfoRow[] = [
  ["원장 계정", "탈퇴할 수 없어요"],
  ["필요한 조치", "다른 관리자에게 원장 권한을 넘긴 뒤 탈퇴 가능"],
];

const InfoCard = ({ rows }: { rows: readonly InfoRow[] }) => (
  <SettingsCard>
    {rows.map(([label, value], index) => (
      <SettingsValueRow key={label} label={label} value={value} showDivider={index < rows.length - 1} wrapValue />
    ))}
  </SettingsCard>
);

const ApiAcademyWithdrawPage = () => {
  const { isCeo } = useAcademyPermissions();
  const endSession = useEndSession();
  const [confirmOpen, setConfirmOpen] = useState(false);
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
    await endSession({ callServer: false });
  };

  return (
    <MySubPage title="회원 탈퇴">
      <div className="flex-1 px-4 py-6">
        <p className="text-center text-title-md font-bold text-app-error">
          탈퇴 시 아래 정보가 모두 삭제되며 복구할 수 없습니다
        </p>
        <div className="mt-7">
          <SettingsSectionLabel>삭제되는 정보</SettingsSectionLabel>
        </div>
        <div className="mt-2">
          <InfoCard rows={DELETED_INFO} />
        </div>
        {isCeo && (
          <>
            <div className="mt-6">
              <SettingsSectionLabel>탈퇴 전 확인</SettingsSectionLabel>
            </div>
            <div className="mt-2">
              <InfoCard rows={CEO_CONFIRM_INFO} />
            </div>
          </>
        )}
      </div>
      <div className="sticky bottom-0 bg-white px-4 pb-4 pt-2">
        <button
          type="button"
          disabled={isWithdrawing}
          onClick={() => setConfirmOpen(true)}
          className="h-[52px] w-full rounded-xl bg-app-error-bg text-title-md font-semibold text-app-error"
        >
          탈퇴하기
        </button>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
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

export default ApiAcademyWithdrawPage;
