import AppBottomNav, { type AppBottomNavItem } from "@/components/app/AppBottomNav";
import { useApiAcademyChatUnread } from "@/hooks/useApiChatUnread";
import { useUnreadMessages } from "@/hooks/useUnreadMessages";
import { isApiAuthEnabled } from "@/lib/api/config";
import homeIcon from "@/assets/app/tabbar/home.png";
import chatIcon from "@/assets/app/tabbar/chat.png";
import communityIcon from "@/assets/app/tabbar/community.png";
import myIcon from "@/assets/app/tabbar/mypage.png";

// 앱의 학원 탭과 같은 4개. 학원 프로필은 홈의 "학원 프로필" 메뉴로 들어간다.
const NAV_ITEMS: AppBottomNavItem[] = [
  { label: "홈", path: "/admin/home", icon: homeIcon },
  { label: "채팅", path: "/admin/chats", icon: chatIcon, showBadge: true },
  { label: "커뮤니티", path: "/admin/community", icon: communityIcon },
  { label: "마이", path: "/admin/my", icon: myIcon },
];

const AdminBottomNavigation = () => {
  // 로그인 방식에 따라 안 읽음 여부를 읽는 곳이 다르다.
  const legacyUnread = useUnreadMessages(true);
  const apiUnread = useApiAcademyChatUnread();

  return <AppBottomNav items={NAV_ITEMS} hasUnread={isApiAuthEnabled ? apiUnread : legacyUnread} />;
};

export default AdminBottomNavigation;
