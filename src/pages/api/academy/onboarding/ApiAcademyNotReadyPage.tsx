// 앱 onboarding/academy_not_ready_page.dart + auth/presentation/widgets/account_notice_view.dart:
// 학원 스태프지만 소속 학원이 없거나 승인 대기 중일 때의 안내 화면.
import type { ReactNode } from "react";
import { GraduationCap, Hourglass, TriangleAlert } from "lucide-react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api/client";
import { AcademyLoadingView, AcademyPageFrame, academyPermissions, useAcademyHome } from "../shared";
import { ONBOARDING_PATHS, useEndAcademySession } from "./parts";

const NOTICE_ICON_SIZE = 48;
const REFRESH_ERROR_MESSAGE = "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
const NOTICE_BUTTON_CLASS = "flex h-12 w-full shrink-0 items-center justify-center rounded-md text-title-md font-medium";

interface AccountNoticeViewProps {
  icon: ReactNode;
  title: string;
  message: string;
  onLogout: () => void;
  primaryLabel?: string;
  onPrimary?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

/** 앱 AccountNoticeView: 가운데 아이콘·제목·안내, 아래 주 버튼·보조 버튼·로그아웃. */
const AccountNoticeView = (props: AccountNoticeViewProps) => (
  <AcademyPageFrame className="px-6 pb-6">
    <div className="flex flex-1 flex-col items-center justify-center py-6">
      <span className="text-app-green2">{props.icon}</span>
      <h1 className="mt-4 text-center text-title-lg font-semibold text-app-text">{props.title}</h1>
      <p className="mt-2 whitespace-pre-line text-center text-body-md text-app-gray-600">{props.message}</p>
    </div>
    <div className="flex flex-col gap-3">
      {props.primaryLabel !== undefined && (
        <button type="button" onClick={props.onPrimary} className={`${NOTICE_BUTTON_CLASS} bg-app-green2 text-white`}>
          {props.primaryLabel}
        </button>
      )}
      {props.secondaryLabel !== undefined && (
        <button
          type="button"
          onClick={props.onSecondary}
          className={`${NOTICE_BUTTON_CLASS} border border-app-green2 text-app-green2`}
        >
          {props.secondaryLabel}
        </button>
      )}
      <button type="button" onClick={props.onLogout} className={`${NOTICE_BUTTON_CLASS} border border-app-gray-300 text-app-gray-700`}>
        로그아웃
      </button>
    </div>
  </AcademyPageFrame>
);

function pendingMessage(organizationName: string): string {
  const name = organizationName.trim();
  const base = "서비스 관리자의 승인이 끝나면\n학원 계정을 이용할 수 있어요.";
  return name.length === 0 ? base : `${name} 등록 신청을 확인하고 있어요.\n${base}`;
}

const ApiAcademyNotReadyPage = () => {
  const navigate = useNavigate();
  const homeQuery = useAcademyHome();
  const endSession = useEndAcademySession();
  const logout = () => void endSession();

  /** 학원 홈을 다시 받는다. 승인됐으면 아래 분기가 학원 홈으로 보낸다. 실패하면 이 화면에 남아 알려 준다. */
  const refresh = async () => {
    const result = await homeQuery.refetch();
    if (result.isError) toast(apiErrorMessage(result.error, REFRESH_ERROR_MESSAGE));
  };

  const home = homeQuery.data;
  if (home === undefined) {
    if (!homeQuery.isError || homeQuery.isFetching) {
      return (
        <AcademyPageFrame>
          <AcademyLoadingView />
        </AcademyPageFrame>
      );
    }
    // 웹 전용: 학원 홈을 한 번도 못 받았을 때(앱은 AuthGate 가 처리). 새로고침과 로그아웃만 둔다.
    return (
      <AccountNoticeView
        icon={<TriangleAlert size={NOTICE_ICON_SIZE} />}
        title="정보를 불러오지 못했어요"
        message={apiErrorMessage(homeQuery.error, REFRESH_ERROR_MESSAGE)}
        primaryLabel="새로고침"
        onPrimary={() => void refresh()}
        onLogout={logout}
      />
    );
  }

  const permissions = academyPermissions(home);
  if (permissions.hasOrganization && permissions.isVerified) {
    return <Navigate to={ONBOARDING_PATHS.academyHome} replace />;
  }

  if (home.organization !== null) {
    return (
      <AccountNoticeView
        icon={<Hourglass size={NOTICE_ICON_SIZE} />}
        title="학원 승인을 기다리고 있어요"
        message={pendingMessage(home.organization.name)}
        primaryLabel="새로고침"
        onPrimary={() => void refresh()}
        onLogout={logout}
      />
    );
  }

  return (
    <AccountNoticeView
      icon={<GraduationCap size={NOTICE_ICON_SIZE} />}
      title="학원을 등록하거나 참여해 주세요"
      message={"새 학원을 등록하거나 학원에서 받은 초대코드로 참여해 주세요.\n초대코드로 이미 신청했다면 학원 관리자의 승인을 기다려 주세요."}
      primaryLabel="학원 등록·참여하기"
      onPrimary={() => navigate(ONBOARDING_PATHS.choice)}
      secondaryLabel="새로고침"
      onSecondary={() => void refresh()}
      onLogout={logout}
    />
  );
};

export default ApiAcademyNotReadyPage;
