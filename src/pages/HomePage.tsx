import BottomNavigation from "@/components/BottomNavigation";
import Logo from "@/components/Logo";
import QuickActionMenu from "@/components/QuickActionMenu";
import GlobalRegionSelector from "@/components/GlobalRegionSelector";
import AdminHeader from "@/components/AdminHeader";
import AnnouncementBanner from "@/components/AnnouncementBanner";
import TodayScheduleSection from "@/components/TodayScheduleSection";
import ResearchFeedPanel from "@/components/app/home/ResearchFeedPanel";

/**
 * 학부모 홈. 앱 홈과 같은 구성: 지역 선택 → 단축 메뉴 → 구분선 → 글 목록(입시뉴스·학원소식·설명회).
 * 공지 배너와 오늘의 일정은 웹에만 있는 섹션이다.
 */
const HomePage = () => (
  <div className="min-h-screen bg-app-shell pb-28">
    <header className="sticky top-0 z-40">
      <div className="max-w-lg mx-auto flex h-14 items-center justify-between bg-white px-5">
        <GlobalRegionSelector />
        <div className="flex items-center gap-2">
          <AdminHeader />
          <Logo size="sm" showText={false} />
        </div>
      </div>
    </header>

    <main className="max-w-lg mx-auto">
      <section className="px-5 pt-2 empty:hidden">
        <AnnouncementBanner />
      </section>

      <QuickActionMenu />
      <TodayScheduleSection />

      <hr className="mb-4 border-app-gray-100" />
      <ResearchFeedPanel />
    </main>

    <BottomNavigation />
  </div>
);

export default HomePage;
