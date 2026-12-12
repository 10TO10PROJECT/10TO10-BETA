import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import StudentBottomNavigation from "@/components/StudentBottomNavigation";
import Logo from "@/components/Logo";
import QuickActionMenu from "@/components/QuickActionMenu";
import LearningStyleBanner from "@/components/LearningStyleBanner";
import GlobalRegionSelector from "@/components/GlobalRegionSelector";
import AnnouncementBanner from "@/components/AnnouncementBanner";
import TodayScheduleSection from "@/components/TodayScheduleSection";
import ResearchFeedPanel from "@/components/app/home/ResearchFeedPanel";
import { logError } from "@/lib/errorLogger";

/**
 * 학생 홈. 학부모 홈과 같은 구성에, 학습 성향을 아직 정하지 않은 학생에게만 테스트 배너를 보여 준다.
 */
const StudentHomePage = () => {
  const [learningStyle, setLearningStyle] = useState<string | null>(null);
  const [checkingProfile, setCheckingProfile] = useState(true);

  useEffect(() => {
    const checkUserProfile = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;
        const { data: profile } = await supabase
          .from("profiles")
          .select("learning_style")
          .eq("id", user.id)
          .maybeSingle();
        if (profile?.learning_style) {
          setLearningStyle(profile.learning_style);
        }
      } catch (error) {
        logError("StudentHomePage profile", error);
      } finally {
        setCheckingProfile(false);
      }
    };

    void checkUserProfile();
  }, []);

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <header className="sticky top-0 z-40">
        <div className="max-w-lg mx-auto flex h-14 items-center justify-between bg-white px-5">
          <GlobalRegionSelector />
          <div className="flex items-center gap-2">
            <Logo size="sm" showText={false} />
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto">
        <section className="px-5 pt-2 empty:hidden">
          <AnnouncementBanner />
        </section>

        <QuickActionMenu isStudent />

        {/* 학습 성향 미설정 시에만 표시 */}
        {!checkingProfile && learningStyle === null && (
          <section className="px-5 pt-2">
            <LearningStyleBanner />
          </section>
        )}

        <TodayScheduleSection />

        <hr className="mb-4 border-app-gray-100" />
        <ResearchFeedPanel />
      </main>

      <StudentBottomNavigation />
    </div>
  );
};

export default StudentHomePage;
