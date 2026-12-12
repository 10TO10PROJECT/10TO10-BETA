import { useEffect, useState } from "react";
import Logo from "@/components/Logo";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import StudentBottomNavigation from "@/components/StudentBottomNavigation";
import NicknameSettingsDialog from "@/components/NicknameSettingsDialog";
import { Button } from "@/components/ui/button";
import { MenuSection, type MenuListItem } from "@/components/app/MenuList";
import MyProfileHeader from "@/components/app/my/MyProfileHeader";
import InsetDivider from "@/components/app/my/InsetDivider";
import { Users, FileText, Sparkles, User, UserX } from "lucide-react";
import calendarIcon from "@/assets/app/my/calender.png";
import myClassIcon from "@/assets/app/my/myclass.png";
import favoriteIcon from "@/assets/app/my/favorite.png";
import settingIcon from "@/assets/app/my/setting.png";
import serviceIcon from "@/assets/app/my/service.png";
import logoutIcon from "@/assets/app/my/logout.png";
import { toast } from "sonner";
import { signOutSession } from "@/lib/session";

const MENU_ICON_CLASS = "h-[22px] w-[22px]";

const StudentMyPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [reservationCount, setReservationCount] = useState(0);
  const [seminarCount, setSeminarCount] = useState(0);
  const [isNicknameDialogOpen, setIsNicknameDialogOpen] = useState(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
        if (session?.user) {
          setTimeout(() => {
            fetchProfile(session.user.id);
            fetchCounts(session.user.id);
          }, 0);
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
        fetchCounts(session.user.id);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();
    setProfile(data);
  };

  const fetchCounts = async (userId: string) => {
    try {
      const { count: resCount } = await supabase
        .from("consultation_reservations")
        .select("*", { count: "exact", head: true })
        .eq("parent_id", userId)
        .neq("status", "cancelled");
      setReservationCount(resCount || 0);

      const { count: semCount } = await supabase
        .from("seminar_applications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId);
      setSeminarCount(semCount || 0);
    } catch (error) {
      console.error("Error fetching counts:", error);
    }
  };

  const handleLogout = async () => {
    await signOutSession();
    toast.success("로그아웃되었습니다");
    navigate("/");
  };

  const activityItems: MenuListItem[] = [
    {
      icon: calendarIcon,
      label: "내 예약",
      onClick: () => navigate("/s/my/reservations"),
      trailing: (
        <span className="mr-1 shrink-0 text-body-sm text-app-gray-600">
          방문 상담 <b className="font-semibold text-app-green2">{reservationCount}</b> · 설명회{" "}
          <b className="font-semibold text-app-green2">{seminarCount}</b>
        </span>
      ),
    },
    ...(user
      ? [
          { icon: <User className={MENU_ICON_CLASS} strokeWidth={1.75} />, label: "내 정보", onClick: () => navigate("/s/my/profile") },
          { icon: myClassIcon, label: "MY CLASS", onClick: () => navigate("/s/my/classes") },
          { icon: favoriteIcon, label: "찜한 학원", onClick: () => navigate("/s/my/bookmarks") },
        ]
      : []),
  ];

  const learningItems: MenuListItem[] = [
    { icon: <Users className={MENU_ICON_CLASS} strokeWidth={1.75} />, label: "부모님 연결", onClick: () => navigate("/s/parent-connection") },
    { icon: <FileText className={MENU_ICON_CLASS} strokeWidth={1.75} />, label: "성적 등록", onClick: () => toast.info("성적 등록 기능은 준비 중입니다") },
    { icon: <Sparkles className={MENU_ICON_CLASS} strokeWidth={1.75} />, label: "성향 테스트", onClick: () => navigate("/s/preference-test") },
  ];

  const settingItems: MenuListItem[] = [
    { icon: <UserX className={MENU_ICON_CLASS} strokeWidth={1.75} />, label: "차단 목록 관리", onClick: () => navigate("/s/my/blocked-users") },
    { icon: settingIcon, label: "설정", onClick: () => navigate("/s/settings") },
    { icon: serviceIcon, label: "고객센터", onClick: () => navigate("/s/customer-service") },
    ...(user ? [{ icon: logoutIcon, label: "로그아웃", isLogout: true, onClick: handleLogout }] : []),
  ];

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <main className="mx-auto min-h-screen max-w-lg bg-white">
        <div className="flex h-14 items-center justify-center">
          <Logo size="sm" showText={false} />
        </div>
        <MyProfileHeader
          imageUrl={profile?.image_url}
          name={profile?.user_name || "사용자"}
          detail={"학생 회원"}
          onClick={user ? () => navigate("/s/my/profile") : undefined}
          onEditName={user ? () => setIsNicknameDialogOpen(true) : undefined}
          trailing={
            !user ? (
              <Button
                variant="secondary"
                size="sm"
                className="h-9 rounded-full px-3.5 font-semibold"
                onClick={() => {
                  const redirect = location.pathname + location.search;
                  navigate(`/auth?redirect=${encodeURIComponent(redirect)}`);
                }}
              >
                로그인
              </Button>
            ) : null
          }
        />

        <MenuSection title="내 활동" items={activityItems} />
        <InsetDivider />
        {user && (
          <>
            <MenuSection title="학습" items={learningItems} />
            <InsetDivider />
          </>
        )}
        <MenuSection title="설정" items={settingItems} />
        <InsetDivider />

        {user && (
          <NicknameSettingsDialog
            open={isNicknameDialogOpen}
            onOpenChange={setIsNicknameDialogOpen}
            currentNickname={profile?.user_name || ""}
            userId={user.id}
            onSuccess={(newNickname) => setProfile((prev: any) => ({ ...prev, user_name: newNickname }))}
          />
        )}
      </main>

      <StudentBottomNavigation />
    </div>
  );
};

export default StudentMyPage;
