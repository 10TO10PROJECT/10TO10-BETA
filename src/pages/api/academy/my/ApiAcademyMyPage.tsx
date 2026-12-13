// 앱 features/academy/presentation/my/academy_my_page.dart: 학원 계정 마이 탭 메인.
import { ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import branchIcon from "@/assets/app/academy/my_branch.png";
import logoutIcon from "@/assets/app/academy/my_logout.png";
import settingIcon from "@/assets/app/academy/my_setting.png";
import personIcon from "@/assets/app/common/person.png";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import { MenuSection, type MenuListItem } from "@/components/app/MenuList";
import InsetDivider from "@/components/app/my/InsetDivider";
import { academyRoleLabel, isAcademyTeacher, type AcademyHome } from "@/lib/api/academyHome";
import { AcademyPageFrame, AcademyTintedIcon, AppColors, useAcademyHome, useAcademyOverlays } from "../shared";
import { ACADEMY_MY_PATHS, useEndSession } from "./parts";

const MANAGE_ICON_SIZE_PX = 18;
const SETTING_ICON_SIZE_PX = 21;
const AVATAR_ICON_SIZE_PX = 28;

const menuIcon = (src: string, size: number) => (
  <img src={src} alt="" className="object-contain" style={{ width: size, height: size }} />
);

/**
 * 마이 머리글 이름 옆 문구. 예) `원장 | 강남본점 외 3곳`
 * 역할·지점을 모르면 그 부분을 뺀다.
 */
function academyMyHeaderDetail(home: AcademyHome): string {
  const branchName = home.currentBranch?.name ?? "";
  const others = home.branches.length - 1;
  const branch = branchName === "" ? "" : others > 0 ? `${branchName} 외 ${others}곳` : branchName;
  return [academyRoleLabel(home.user.role), branch].filter((part): part is string => Boolean(part)).join(" | ");
}

/** 프로필 머리글: 54px 아바타 + 이름·역할·지점. 누르면 내 정보로 간다. */
const ProfileHeader = ({ home, onTap }: { home: AcademyHome | undefined; onTap: () => void }) => {
  // 홈 탭에서 이미 불러온 값을 쓴다. 불러오는 중에는 비워 둔다.
  const name = home?.user.name ?? "";
  const detail = home ? academyMyHeaderDetail(home) : "";

  return (
    <button type="button" onClick={onTap} className="flex w-full items-center pb-2 pl-5 pr-4 pt-4 text-left">
      <span className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full bg-app-mint-light">
        <AcademyTintedIcon asset={personIcon} size={AVATAR_ICON_SIZE_PX} color={AppColors.mint} />
      </span>
      <span className="ml-3.5 min-w-0 flex-1 truncate">
        <span className="text-title-lg font-semibold text-app-text">{name}</span>
        {detail !== "" && <span className="whitespace-pre text-body-md text-app-gray-600">{`  ${detail}`}</span>}
      </span>
      <ChevronRight className="h-7 w-7 shrink-0 text-app-gray-800" strokeWidth={1.75} />
    </button>
  );
};

const ApiAcademyMyPage = () => {
  const navigate = useNavigate();
  const home = useAcademyHome().data;
  const endSession = useEndSession();
  const { overlays, showAcademyDeleteConfirm } = useAcademyOverlays();
  const isTeacher = isAcademyTeacher(home?.user);

  const go = (path: string) => () => navigate(path);

  /** 앱 showLogoutDialog: 확인하면 세션을 끝낸다. */
  const handleLogout = async () => {
    const confirmed = await showAcademyDeleteConfirm({
      title: "로그아웃",
      message: "로그아웃 하시겠습니까?",
      confirmLabel: "로그아웃",
    });
    if (confirmed) await endSession();
  };

  const branchManageItem: MenuListItem = {
    icon: menuIcon(branchIcon, MANAGE_ICON_SIZE_PX),
    label: "지점 관리",
    onClick: go(ACADEMY_MY_PATHS.branches),
  };
  const enrollmentItem: MenuListItem = {
    icon: menuIcon(branchIcon, MANAGE_ICON_SIZE_PX),
    label: "수강 신청 관리",
    onClick: go(ACADEMY_MY_PATHS.enrollments),
  };
  // 강사는 신청 목록 조회부터 403이라 메뉴를 숨긴다.
  const manageItems = isTeacher ? [branchManageItem] : [branchManageItem, enrollmentItem];

  const settingItems: MenuListItem[] = [
    { icon: menuIcon(settingIcon, SETTING_ICON_SIZE_PX), label: "설정", onClick: go(ACADEMY_MY_PATHS.settings) },
    {
      icon: menuIcon(logoutIcon, SETTING_ICON_SIZE_PX),
      label: "로그아웃",
      isLogout: true,
      onClick: () => void handleLogout(),
    },
  ];

  return (
    <AcademyPageFrame className="pb-28">
      <ProfileHeader home={home} onTap={go(ACADEMY_MY_PATHS.info)} />
      <MenuSection title="관리" items={manageItems} />
      <InsetDivider />
      <MenuSection title="설정" items={settingItems} />
      <InsetDivider />
      <AdminBottomNavigation />
      {overlays}
    </AcademyPageFrame>
  );
};

export default ApiAcademyMyPage;
