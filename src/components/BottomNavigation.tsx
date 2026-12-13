import AppBottomNav, { type AppBottomNavItem } from "@/components/app/AppBottomNav";
import { useApiChatUnread } from "@/hooks/useApiChatUnread";
import { useUnreadMessages } from "@/hooks/useUnreadMessages";
import { isApiAuthEnabled } from "@/lib/api/config";
import homeIcon from "@/assets/app/tabbar/home.png";
import chatIcon from "@/assets/app/tabbar/chat.png";
import searchIcon from "@/assets/app/tabbar/search.png";
import communityIcon from "@/assets/app/tabbar/community.png";
import myIcon from "@/assets/app/tabbar/mypage.png";

const NAV_ITEMS: AppBottomNavItem[] = [
  { label: "홈", path: "/p/home", icon: homeIcon },
  { label: "채팅", path: "/p/chats", icon: chatIcon, showBadge: true },
  { label: "탐색", path: "/p/explore", icon: searchIcon },
  { label: "커뮤니티", path: "/p/community", icon: communityIcon },
  { label: "마이", path: "/p/my", icon: myIcon },
];

const BottomNavigation = () => {
  // 로그인 방식에 따라 안 읽음 여부를 읽는 곳이 다르다.
  const legacyUnread = useUnreadMessages(false);
  const apiUnread = useApiChatUnread();

  return <AppBottomNav items={NAV_ITEMS} hasUnread={isApiAuthEnabled ? apiUnread : legacyUnread} />;
};

export default BottomNavigation;
