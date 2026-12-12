import { useEffect, useState } from "react";
import Logo from "@/components/Logo";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import BottomNavigation from "@/components/BottomNavigation";
import NicknameSettingsDialog from "@/components/NicknameSettingsDialog";
import { Button } from "@/components/ui/button";
import { MenuSection, type MenuListItem } from "@/components/app/MenuList";
import MyProfileHeader from "@/components/app/my/MyProfileHeader";
import InsetDivider from "@/components/app/my/InsetDivider";
import { Users, FileText, Sparkles, User, UserX } from "lucide-react";
import calendarIcon from "@/assets/app/my/calender.png";
import myClassIcon from "@/assets/app/my/myclass.png";
import favoriteIcon from "@/assets/app/my/favorite.png";
import couponIcon from "@/assets/app/my/coupon.png";
import settingIcon from "@/assets/app/my/setting.png";
import serviceIcon from "@/assets/app/my/service.png";
import logoutIcon from "@/assets/app/my/logout.png";
import { toast } from "sonner";
import { fetchMe, type UserMe } from "@/lib/api/auth";
import { isApiAuthEnabled } from "@/lib/api/config";
import { signOutSession } from "@/lib/session";

const MENU_ICON_CLASS = "h-[22px] w-[22px]";

const MyPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [userRole, setUserRole] = useState<string>("parent");
  const [reservationCount, setReservationCount] = useState(0);
  const [seminarCount, setSeminarCount] = useState(0);
  const [isNicknameDialogOpen, setIsNicknameDialogOpen] = useState(false);
  // 앱 백엔드로 로그인한 경우의 내 정보. 이 화면의 나머지 메뉴는 아직 Supabase 기준이다.
  const [apiMe, setApiMe] = useState<UserMe | null>(null);

  useEffect(() => {
    if (!isApiAuthEnabled) return;
    let cancelled = false;
    fetchMe()
      .then((me) => {
        if (!cancelled) setApiMe(me);
      })
      // 실패하면 로그인하지 않은 상태로 보여 준다. 세션 만료는 공통 처리가 첫 화면으로 보낸다.
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const isLoggedIn = isApiAuthEnabled ? apiMe !== null : Boolean(user);
  const displayName = (isApiAuthEnabled ? apiMe?.nickname || apiMe?.name : profile?.user_name) || "사용자";

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
        if (session?.user) {
          setTimeout(() => {
            fetchProfile(session.user.id);
            fetchRole(session.user.id);
            fetchCounts(session.user.id);
          }, 0);
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
        fetchRole(session.user.id);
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

  const fetchRole = async (userId: string) => {
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .maybeSingle();
    if (data) setUserRole(data.role);
  };

  const fetchCounts = async (userId: string) => {
    try {
      const now = new Date().toISOString();
      
      // Fetch upcoming reservation count (exclude past and cancelled)
      const { count: resCount } = await supabase
        .from("consultation_reservations")
        .select("*", { count: "exact", head: true })
        .eq("parent_id", userId)
        .neq("status", "cancelled")
        .gte("date", now.split('T')[0]);
      setReservationCount(resCount || 0);

      // Fetch upcoming seminar count (only future seminars)
      const { data: applications } = await supabase
        .from("seminar_applications")
        .select(`
          id,
          seminar:seminars!inner(date)
        `)
        .eq("user_id", userId);
      
      const upcomingSeminarCount = (applications || []).filter((app: any) => {
        const seminarDate = new Date(app.seminar?.date);
        return seminarDate >= new Date();
      }).length;
      
      setSeminarCount(upcomingSeminarCount);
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
      onClick: () => navigate("/p/my/reservations"),
      trailing: (
        <span className="mr-1 shrink-0 text-body-sm text-app-gray-600">
          방문 상담 <b className="font-semibold text-app-green2">{reservationCount}</b> · 설명회{" "}
          <b className="font-semibold text-app-green2">{seminarCount}</b>
        </span>
      ),
    },
    ...(user
      ? [
          { icon: <User className={MENU_ICON_CLASS} strokeWidth={1.75} />, label: "내 정보", onClick: () => navigate("/p/my/profile") },
          { icon: myClassIcon, label: "MY CLASS", onClick: () => navigate("/p/my/classes") },
          { icon: favoriteIcon, label: "찜한 학원", onClick: () => navigate("/p/my/bookmarks") },
        ]
      : []),
  ];

  const learningItems: MenuListItem[] = [
    ...(userRole === "parent"
      ? [{ icon: <Users className={MENU_ICON_CLASS} strokeWidth={1.75} />, label: "자녀 관리", onClick: () => navigate("/p/child-connection") }]
      : []),
    { icon: <FileText className={MENU_ICON_CLASS} strokeWidth={1.75} />, label: "성적 등록", onClick: () => toast.info("성적 등록 기능은 준비 중입니다") },
    { icon: <Sparkles className={MENU_ICON_CLASS} strokeWidth={1.75} />, label: "성향 테스트", onClick: () => navigate("/p/preference-test") },
  ];

  const settingItems: MenuListItem[] = [
    ...(user && userRole === "parent"
      ? [{ icon: couponIcon, label: "쿠폰함", onClick: () => navigate("/p/coupons") }]
      : []),
    { icon: <UserX className={MENU_ICON_CLASS} strokeWidth={1.75} />, label: "차단 목록 관리", onClick: () => navigate("/p/my/blocked-users") },
    { icon: settingIcon, label: "설정", onClick: () => navigate("/p/settings") },
    { icon: serviceIcon, label: "고객센터", onClick: () => navigate("/p/customer-service") },
    ...(isLoggedIn ? [{ icon: logoutIcon, label: "로그아웃", isLogout: true, onClick: handleLogout }] : []),
  ];

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <main className="mx-auto min-h-screen max-w-lg bg-white">
        <div className="flex h-14 items-center justify-center">
          <Logo size="sm" showText={false} />
        </div>
        <MyProfileHeader
          imageUrl={isApiAuthEnabled ? apiMe?.profileImageUrl : profile?.image_url}
          name={displayName}
          detail={userRole === "parent" ? "학부모 회원" : userRole === "student" ? "학생 회원" : "학원 원장님"}
          onClick={user ? () => navigate("/p/my/profile") : undefined}
          onEditName={user ? () => setIsNicknameDialogOpen(true) : undefined}
          trailing={
            !isLoggedIn ? (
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

      <BottomNavigation />
    </div>
  );
};

export default MyPage;
