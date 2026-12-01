import AppBottomNav, { type AppBottomNavItem } from "@/components/app/AppBottomNav";
import homeIcon from "@/assets/app/tabbar/home.png";
import serviceIcon from "@/assets/app/my/service.png";
import searchIcon from "@/assets/app/tabbar/search.png";
import communityIcon from "@/assets/app/tabbar/community.png";
import myIcon from "@/assets/app/tabbar/mypage.png";

const NAV_ITEMS: AppBottomNavItem[] = [
  { label: "홈", path: "/super/home", icon: homeIcon },
  { label: "고객센터", path: "/super/customer-service", icon: serviceIcon },
  { label: "탐색", path: "/super/explore", icon: searchIcon },
  { label: "커뮤니티", path: "/super/community", icon: communityIcon },
  { label: "마이", path: "/super/my", icon: myIcon },
];

const SuperAdminBottomNavigation = () => <AppBottomNav items={NAV_ITEMS} />;

export default SuperAdminBottomNavigation;
