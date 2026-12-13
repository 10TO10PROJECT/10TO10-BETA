import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import personIcon from "@/assets/app/common/person.png";
import blockIcon from "@/assets/app/my/block.png";
import bookmarkIcon from "@/assets/app/my/bookmark.png";
import calendarIcon from "@/assets/app/my/calender.png";
import chatIcon from "@/assets/app/my/chat.png";
import couponIcon from "@/assets/app/my/coupon.png";
import favoriteIcon from "@/assets/app/my/favorite.png";
import fileIcon from "@/assets/app/my/file.png";
import logoutIcon from "@/assets/app/my/logout.png";
import myClassIcon from "@/assets/app/my/myclass.png";
import serviceIcon from "@/assets/app/my/service.png";
import settingIcon from "@/assets/app/my/setting.png";
import BottomNavigation from "@/components/BottomNavigation";
import MaskIcon from "@/components/app/community/MaskIcon";
import { MenuSection, type MenuListItem } from "@/components/app/MenuList";
import InsetDivider from "@/components/app/my/InsetDivider";
import { fetchMyMain } from "@/lib/api/my";
import { displayNameOf } from "@/lib/api/myModels";
import { logError } from "@/lib/errorLogger";
import { signOutSession } from "@/lib/session";
import { ConfirmDialog, myKeys } from "./parts";

const PLACEHOLDER_ICON_SIZE = 28;

/** 프로필 머리글: 54px 사진 + 이름·회원 유형. 누르면 내 정보로 간다. */
const ProfileHeader = ({ onClick }: { onClick: () => void }) => {
  const { data: my, isPending, isError } = useQuery({ queryKey: myKeys.main, queryFn: fetchMyMain });

  return (
    <button type="button" onClick={onClick} className="flex w-full items-center pb-2 pl-5 pr-4 pt-4 text-left">
      <span className="flex h-[54px] w-[54px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-app-gray-100">
        {my?.profileImageUrl ? (
          <img src={my.profileImageUrl} alt="프로필 사진" className="h-full w-full object-cover" />
        ) : (
          <MaskIcon src={personIcon} size={PLACEHOLDER_ICON_SIZE} className="bg-app-gray-400" />
        )}
      </span>
      <span className="ml-3.5 min-w-0 flex-1 truncate">
        {isPending && <span className="text-title-lg font-semibold text-app-gray-400">불러오는 중</span>}
        {isError && <span className="text-body-md text-app-gray-600">내 정보를 불러오지 못했어요</span>}
        {my && (
          <>
            <span className="text-title-lg font-semibold text-app-text">{displayNameOf(my)}</span>
            <span className="text-body-md text-app-gray-600">{`  ${my.userTypeLabel}`}</span>
          </>
        )}
      </span>
      <ChevronRight className="h-7 w-7 shrink-0 text-app-gray-800" strokeWidth={1.75} />
    </button>
  );
};

/** 앱 MyPage: 학부모 계정 마이 탭 메인 */
const ApiMyPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [logoutOpen, setLogoutOpen] = useState(false);

  const go = (path: string) => () => navigate(path);

  /** 서버 로그아웃이 실패해도 토큰은 지워지므로 첫 화면으로 보낸다 (앱 endSession). */
  const handleLogout = async () => {
    try {
      await signOutSession();
    } catch (error) {
      logError("ApiMyPage.logout", error);
    } finally {
      queryClient.clear();
      navigate("/", { replace: true });
    }
  };

  const activityItems: MenuListItem[] = [
    { icon: calendarIcon, label: "내 예약", onClick: go("/p/my/reservations") },
    { icon: myClassIcon, label: "MY CLASS", onClick: go("/p/my/classes") },
    { icon: favoriteIcon, label: "찜한 학원", onClick: go("/p/my/bookmarks") },
  ];
  const communityItems: MenuListItem[] = [
    { icon: bookmarkIcon, label: "스크랩", onClick: go("/p/my/saved-posts") },
    { icon: fileIcon, label: "내 게시글", onClick: go("/p/my/posts") },
    {
      icon: <img src={chatIcon} alt="" className="h-5 w-5 object-contain" />,
      label: "댓글 단 글",
      onClick: go("/p/my/commented-posts"),
    },
  ];
  const settingItems: MenuListItem[] = [
    { icon: couponIcon, label: "쿠폰함", onClick: go("/p/coupons") },
    { icon: settingIcon, label: "설정", onClick: go("/p/settings") },
    { icon: serviceIcon, label: "고객센터", onClick: go("/p/customer-service") },
    { icon: blockIcon, label: "차단 목록", onClick: go("/p/my/blocked-users") },
    { icon: logoutIcon, label: "로그아웃", isLogout: true, onClick: () => setLogoutOpen(true) },
  ];

  return (
    <div className="min-h-screen bg-app-shell">
      <div className="mx-auto min-h-screen max-w-lg bg-white pb-28">
        <ProfileHeader onClick={go("/p/my/profile")} />
        <MenuSection title="내 활동" items={activityItems} />
        <InsetDivider />
        <MenuSection title="커뮤니티" items={communityItems} />
        <InsetDivider />
        <MenuSection title="설정" items={settingItems} />
        <InsetDivider />
      </div>
      <BottomNavigation />
      <ConfirmDialog
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        title="로그아웃"
        message="로그아웃 하시겠습니까?"
        confirmLabel="로그아웃"
        onConfirm={() => void handleLogout()}
      />
    </div>
  );
};

export default ApiMyPage;
