import { useEffect, useState } from "react";
import Logo from "@/components/Logo";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAcademyMembership } from "@/hooks/useAcademyMembership";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import AppTag from "@/components/app/AppTag";
import EmptyState from "@/components/app/EmptyState";
import {
  AcademyHomeMenuCard,
  AcademyHomeStatCard,
  type AcademyHomeMenuVisual,
} from "@/components/app/academy-home/AcademyHomeCards";
import { AcademyLoadingSpinner } from "@/components/app/academy-home/AcademyReservationParts";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MessageSquare, Calendar, Users, FileText } from "lucide-react";
import textLogo from "@/assets/app/common/textlogo-black.png";
import homeProfileImage from "@/assets/app/academy/home_profile.png";
import homeSeminarImage from "@/assets/app/academy/home_seminar.png";
import homeReservationImage from "@/assets/app/academy/home_reservation.png";
import homeChatImage from "@/assets/app/academy/home_chat.png";

interface QuickAction extends AcademyHomeMenuVisual {
  label: string;
  path: string;
  requiresEditPermission?: boolean;
}

// 앱 학원 홈과 같은 순서(프로필·설명회·상담 예약·채팅) 뒤에 WEB 전용 메뉴를 둔다.
// imageWidthPercent 는 앱의 일러스트 크기 / 카드 한 변(149px) 비율이다.
const QUICK_ACTIONS: readonly QuickAction[] = [
  {
    image: homeProfileImage,
    imageWidthPercent: 44,
    label: "학원 프로필",
    // 하단 탭에서 "학원 프로필"이 빠져 이 메뉴가 프로필 열람의 진입점이다.
    // 앱처럼 열람 화면으로 보내고, 수정은 그 화면의 수정 버튼(권한 확인)에서 한다.
    path: "/admin/profileread",
  },
  {
    image: homeSeminarImage,
    imageWidthPercent: 60,
    label: "설명회 · 쿠폰",
    path: "/admin/sessions",
  },
  {
    image: homeReservationImage,
    imageWidthPercent: 63,
    label: "상담 예약",
    path: "/admin/consultations",
  },
  {
    image: homeChatImage,
    imageWidthPercent: 63,
    label: "학원 채팅",
    path: "/admin/chat-management",
  },
  {
    icon: Users,
    label: "학원 멤버",
    path: "/admin/members",
  },
  {
    icon: FileText,
    label: "게시물",
    path: "/admin/feed-posts",
  },
];

const AdminHomePage = () => {
  const navigate = useNavigate();
  const { memberships, loading: membershipLoading } = useAcademyMembership();
  const [unreadChats, setUnreadChats] = useState(0);
  const [todayVisitConsultations, setTodayVisitConsultations] = useState(0);
  const [upcomingSeminar, setUpcomingSeminar] = useState<{
    daysLeft: number;
    currentAttendees: number;
    capacity: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userGrade, setUserGrade] = useState<string | null>(null);
  const [academyId, setAcademyId] = useState<string | null>(null);
  const [hasEditProfilePermission, setHasEditProfilePermission] = useState(false);
  const [showPermissionDialog, setShowPermissionDialog] = useState(false);

  const roleLabels: Record<string, string> = {
    owner: "원장",
    vice_owner: "부원장",
    admin: "상담실장",
    teacher: "강사"
  };

  useEffect(() => {
    const getUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUser(session.user);
        
        // Fetch user name from profiles
        const { data: profile } = await supabase
          .from("profiles")
          .select("user_name")
          .eq("id", session.user.id)
          .maybeSingle();
        
        setUserName(profile?.user_name || null);
      }
    };
    getUser();
  }, []);

  useEffect(() => {
    const fetchStats = async () => {
      if (!user) return;

      try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayStr = today.toISOString().split('T')[0];

        // Check if user has approved academy membership
        const { data: memberData } = await supabase
          .from("academy_members")
          .select("academy_id, role, grade, status, permissions")
          .eq("user_id", user.id)
          .eq("status", "approved")
          .maybeSingle();

        let academy = null;
        let canEditProfile = false;
        
        if (memberData) {
          academy = { id: memberData.academy_id };
          setUserRole(memberData.role);
          setUserGrade((memberData as any).grade ?? null);
          // Check edit permission: owner has all permissions, or check edit_profile permission
          const permissions = memberData.permissions as Record<string, boolean> | null;
          canEditProfile = memberData.role === 'owner' || (permissions?.edit_profile === true);
        } else {
          // Fallback: check if user is owner
          const { data: ownerData } = await supabase
            .from("academies")
            .select("id")
            .eq("owner_id", user.id)
            .maybeSingle();
          academy = ownerData;
          if (ownerData) {
            setUserRole('owner');
            setUserGrade(null);
            canEditProfile = true; // Owner always has edit permission
          }
        }

        setHasEditProfilePermission(canEditProfile);

        if (academy) {
          setAcademyId(academy.id);
          
          // Count unread chat messages (messages not read by admin)
          const { data: chatRooms } = await supabase
            .from("chat_rooms")
            .select("id")
            .eq("academy_id", academy.id);

          if (chatRooms && chatRooms.length > 0) {
            const roomIds = chatRooms.map(r => r.id);
            const { count: unreadCount } = await supabase
              .from("messages")
              .select("*", { count: "exact", head: true })
              .in("chat_room_id", roomIds)
              .neq("sender_id", user.id)
              .eq("is_read", false);
            
            setUnreadChats(unreadCount || 0);
          }

          // Count today's visit consultations
          const { count: visitCount } = await supabase
            .from("consultation_reservations")
            .select("*", { count: "exact", head: true })
            .eq("academy_id", academy.id)
            .eq("reservation_date", todayStr);

          setTodayVisitConsultations(visitCount || 0);

          // Get upcoming seminar (closest future seminar)
          const { data: seminars } = await supabase
            .from("seminars")
            .select("id, date, capacity")
            .eq("academy_id", academy.id)
            .gte("date", todayStr)
            .order("date", { ascending: true })
            .limit(1);

          if (seminars && seminars.length > 0) {
            const seminar = seminars[0];
            const seminarDate = new Date(seminar.date);
            const diffTime = seminarDate.getTime() - today.getTime();
            const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            // Count applications for this seminar
            const { count: applicationCount } = await supabase
              .from("seminar_applications")
              .select("*", { count: "exact", head: true })
              .eq("seminar_id", seminar.id)
              .neq("status", "rejected");

            setUpcomingSeminar({
              daysLeft,
              currentAttendees: applicationCount || 0,
              capacity: seminar.capacity || 0
            });
          }
        } else {
          setAcademyId(null);
        }
      } catch (error) {
        // Error fetching stats - silently fail
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [user]);

  const handleQuickActionClick = (path: string, requiresEditPermission?: boolean) => {
    if (requiresEditPermission && !hasEditProfilePermission) {
      setShowPermissionDialog(true);
      return;
    }
    navigate(path);
  };

  const hasAcademy = academyId !== null;
  const isLoading = loading || membershipLoading;

  const getUserRoleLabel = (role: string | null, grade: string | null): string => {
    if (role === "owner") return "원장";
    switch (grade) {
      case "admin":
        return "원장";
      case "vice_owner":
        return "부원장";
      case "staff":
        return "상담실장";
      case "teacher":
        return "강사";
      default:
        return "상담실장";
    }
  };

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      {/* 앱 학원 홈 헤더: 텍스트 로고(높이 22px), 좌우 20px·위 12px·아래 20px */}
      <header className="sticky top-0 z-40 bg-white">
        <div className="mx-auto flex max-w-lg items-center justify-between px-5 pb-5 pt-3">
          <div className="flex items-center gap-2">
            <Logo size="sm" showText={false} />
            <img src={textLogo} alt="10to10" className="h-[22px] w-auto object-contain" />
          </div>
          <AppTag tone="mint">관리자 모드</AppTag>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-5">
        {/* 인사말 (WEB 전용) */}
        <div className="mb-7">
          <h2 className="text-headline font-semibold text-app-gray-900">
            안녕하세요, {userName || "관리자"} {getUserRoleLabel(userRole, userGrade)}님 👋
          </h2>
          <p className="mt-1 text-body-md text-app-text-sub">
            오늘도 10to10과 함께 학원을 운영해보세요
          </p>
        </div>

        {isLoading ? (
          <AcademyLoadingSpinner />
        ) : !hasAcademy ? (
          <EmptyState
            title="등록된 학원이 없습니다"
            message="학원을 등록하거나 참여 코드로 학원에 합류해주세요"
          />
        ) : (
          <>
            {/* 요약 카드 (WEB 전용) */}
            <div className={`mb-7 grid gap-3 ${upcomingSeminar ? 'grid-cols-3' : 'grid-cols-2'}`}>
              <AcademyHomeStatCard
                tone="blue"
                icon={MessageSquare}
                value={loading ? "-" : unreadChats}
                label="미응답 채팅"
                onClick={() => navigate("/admin/chats")}
              />
              <AcademyHomeStatCard
                tone="yellow"
                icon={Calendar}
                value={loading ? "-" : todayVisitConsultations}
                label="오늘 방문상담"
                onClick={() => navigate("/admin/consultations")}
              />
              {upcomingSeminar && (
                <AcademyHomeStatCard
                  tone="mint"
                  icon={Users}
                  value={`D-${upcomingSeminar.daysLeft}`}
                  label={`설명회 ${upcomingSeminar.currentAttendees}/${upcomingSeminar.capacity}명`}
                  onClick={() => navigate("/admin/sessions")}
                />
              )}
            </div>

            {/* 앱 '학원 관리' 섹션: 2열, 가로 간격 37px·세로 간격 20px */}
            <h3 className="mb-4 text-title-md font-semibold text-app-gray-900">학원 관리</h3>
            <div className="grid grid-cols-2 gap-x-[37px] gap-y-5">
              {QUICK_ACTIONS.map((action) => (
                <AcademyHomeMenuCard
                  key={action.path}
                  image={action.image}
                  imageWidthPercent={action.imageWidthPercent}
                  icon={action.icon}
                  label={action.label}
                  dimmed={action.requiresEditPermission === true && !hasEditProfilePermission}
                  onClick={() => handleQuickActionClick(action.path, action.requiresEditPermission)}
                />
              ))}
            </div>
          </>
        )}
      </main>

      {/* 권한 안내: 앱 확인 다이얼로그 형태(radius 20, 가운데 정렬, 48px 버튼) */}
      <Dialog open={showPermissionDialog} onOpenChange={setShowPermissionDialog}>
        <DialogContent className="w-[calc(100%-2.5rem)] max-w-sm gap-5 rounded-[20px] border-0 p-6 sm:rounded-[20px]">
          <DialogHeader className="space-y-2 text-center sm:text-center">
            <DialogTitle className="text-title-lg font-semibold text-app-gray-900">
              권한이 없습니다
            </DialogTitle>
            <DialogDescription className="text-body-md text-app-text-sub">
              프로필 편집 권한이 없습니다. 학원 원장님에게 권한을 요청해주세요.
            </DialogDescription>
          </DialogHeader>
          <Button size="lg" onClick={() => setShowPermissionDialog(false)} className="w-full">
            확인
          </Button>
        </DialogContent>
      </Dialog>

      <AdminBottomNavigation />
    </div>
  );
};

export default AdminHomePage;
