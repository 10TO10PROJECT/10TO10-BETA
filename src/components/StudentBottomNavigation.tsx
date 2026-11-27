import AppBottomNav, { type AppBottomNavItem } from "@/components/app/AppBottomNav";
import { useUnreadMessages } from "@/hooks/useUnreadMessages";
import homeIcon from "@/assets/app/tabbar/home.png";
import chatIcon from "@/assets/app/tabbar/chat.png";
import searchIcon from "@/assets/app/tabbar/search.png";
import communityIcon from "@/assets/app/tabbar/community.png";
import myIcon from "@/assets/app/tabbar/mypage.png";

const NAV_ITEMS: AppBottomNavItem[] = [
  { label: "홈", path: "/s/home", icon: homeIcon },
  { label: "채팅", path: "/s/chats", icon: chatIcon, showBadge: true },
  { label: "탐색", path: "/s/explore", icon: searchIcon },
  { label: "커뮤니티", path: "/s/community", icon: communityIcon },
  { label: "마이", path: "/s/my", icon: myIcon },
];

const StudentBottomNavigation = () => {
  const hasUnread = useUnreadMessages(false);

  return <AppBottomNav items={NAV_ITEMS} hasUnread={hasUnread} />;
};

export default StudentBottomNavigation;
