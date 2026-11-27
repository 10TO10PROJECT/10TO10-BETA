import { useEffect, useState } from "react";
import Logo from "@/components/Logo";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import { Input } from "@/components/ui/input";
import { User, Building2, Users, FileCheck, Loader2, Lock, Clock, UserX } from "lucide-react";
import AppTag from "@/components/app/AppTag";
import { MenuSection, type MenuListItem } from "@/components/app/MenuList";
import MyProfileHeader from "@/components/app/my/MyProfileHeader";
import InsetDivider from "@/components/app/my/InsetDivider";
import OptionCard from "@/components/app/my/OptionCard";
import settingIcon from "@/assets/app/academy/my_setting.png";
import serviceIcon from "@/assets/app/academy/my_service.png";
import logoutIcon from "@/assets/app/academy/my_logout.png";
import { toast } from "sonner";
import NicknameSettingsDialog from "@/components/NicknameSettingsDialog";
import { useAcademyMembership } from "@/hooks/useAcademyMembership";
import { useBusinessVerification } from "@/hooks/useBusinessVerification";

const MENU_ICON_CLASS = "h-[22px] w-[22px]";
// 앱 초대코드 화면의 '확인' 버튼 형태(94×44, gray600 채움)
const CODE_SUBMIT_BUTTON_CLASS =
  "flex h-11 w-[94px] shrink-0 items-center justify-center rounded-lg bg-app-gray-600 text-body-md font-medium text-white disabled:bg-app-gray-300";

const AdminMyPage = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [userImage, setUserImage] = useState<string | null>(null);
  const [isNicknameDialogOpen, setIsNicknameDialogOpen] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [joining, setJoining] = useState(false);

  const { memberships, loading: membershipLoading, joinByCode } = useAcademyMembership();
  const { isVerified, isPending } = useBusinessVerification();

  const hasAcademy = memberships.length > 0;
  const hasApprovedAcademy = memberships.some(m => m.membership.status === 'approved');
  const hasPendingMembership = memberships.some(m => m.membership.status === 'pending');

  useEffect(() => {
    const fetchUserData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUser(session.user);
        
        const { data: profile } = await supabase
          .from("profiles")
          .select("user_name, image_url")
          .eq("id", session.user.id)
          .maybeSingle();
        
        setUserName(profile?.user_name || null);
        setUserImage((profile as any)?.image_url || null);
      }
    };
    fetchUserData();
  }, []);

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      toast.success("로그아웃되었습니다");
      navigate('/');
    } catch (error) {
      console.error('Logout error:', error);
      toast.error("로그아웃에 실패했습니다");
    }
  };

  const handleNicknameUpdate = (newName: string) => {
    setUserName(newName);
  };

  const handleJoinByCode = async () => {
    if (!joinCode.trim()) {
      toast.error("참여 코드를 입력해주세요");
      return;
    }

    setJoining(true);
    const result = await joinByCode(joinCode.trim());
    setJoining(false);

    if (result.success) {
      if (result.pending) {
        toast.success(`${result.academyName}에 참여 요청을 보냈습니다. 원장님의 승인을 기다려주세요.`);
      } else {
        toast.success(`${result.academyName}에 참여했습니다`);
      }
      setJoinCode("");
    } else {
      toast.error(result.error || "참여에 실패했습니다");
    }
  };

  const handleRegisterNewAcademy = () => {
    if (!isVerified) {
      navigate("/admin/verification");
      return;
    }
    navigate("/academy/setup");
  };

  if (membershipLoading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-app-green2" />
      </div>
    );
  }

  const accountItems: MenuListItem[] = [
    { icon: <User className={MENU_ICON_CLASS} strokeWidth={1.75} />, label: "내 정보", onClick: () => navigate("/admin/my/profile") },
    { icon: <UserX className={MENU_ICON_CLASS} strokeWidth={1.75} />, label: "차단 목록 관리", onClick: () => navigate("/admin/my/blocked-users") },
  ];

  const settingItems: MenuListItem[] = [
    { icon: settingIcon, label: "설정", onClick: () => navigate("/admin/settings") },
    { icon: serviceIcon, label: "고객센터", onClick: () => navigate("/admin/customer-service") },
    { icon: logoutIcon, label: "로그아웃", isLogout: true, onClick: handleLogout },
  ];

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <main className="mx-auto min-h-screen max-w-lg bg-white">
        <div className="flex h-14 items-center justify-center">
          <Logo size="sm" showText={false} />
        </div>
        {/* Profile Section */}
        <MyProfileHeader
          tone="mint"
          imageUrl={userImage}
          name={userName || "원장님"}
          detail={user?.email || ""}
          onClick={() => navigate("/admin/my/profile")}
          onEditName={() => setIsNicknameDialogOpen(true)}
          trailing={<AppTag tone="mint">관리자 모드</AppTag>}
        />

        {/* Pending Membership Notice */}
        {hasPendingMembership && !hasApprovedAcademy && (
          <div className="mx-5 mt-3 flex items-center rounded-xl bg-app-yellow-bg p-4">
            <Clock className="h-5 w-5 shrink-0 text-app-coral" />
            <div className="ml-3 min-w-0 flex-1">
              <h4 className="text-title-md font-semibold text-app-gray-900">승인 대기 중</h4>
              <p className="mt-1 text-body-sm text-app-gray-700">
                학원 원장님의 승인을 기다리고 있습니다
              </p>
            </div>
          </div>
        )}

        {/* Academy Setup Section - Only show if no approved academy */}
        {!hasApprovedAcademy && !hasPendingMembership && (
          <section>
            <h3 className="px-5 pb-2 pt-5 text-body-md text-app-gray-700">학원 등록</h3>
            <div className="space-y-3 px-5">
              {/* Register New Academy */}
              <OptionCard
                icon={
                  !isVerified ? (
                    <Lock className="h-6 w-6 text-app-gray-400" />
                  ) : (
                    <Building2 className="h-6 w-6" />
                  )
                }
                title="새 학원 등록하기"
                description={
                  !isVerified
                    ? isPending
                      ? "사업자 인증 검토 중입니다"
                      : "사업자 인증이 필요합니다"
                    : "직접 학원을 등록하고 운영하세요"
                }
                onClick={handleRegisterNewAcademy}
              />

              {/* Join Existing Academy */}
              <div className="rounded-xl border border-app-gray-100 bg-white px-5 py-4">
                <div className="flex items-center">
                  <span className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-app-gray-50 text-app-green2">
                    <Users className="h-6 w-6" />
                  </span>
                  <div className="ml-4 min-w-0 flex-1">
                    <h4 className="text-title-md font-semibold text-app-gray-900">기존 학원에 참여하기</h4>
                    <p className="mt-1 text-body-sm text-app-gray-700">
                      참여 코드를 입력하여 관리자로 합류하세요
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <Input
                    placeholder="6자리 참여 코드"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    maxLength={6}
                    className="font-mono text-center tracking-widest"
                  />
                  <button
                    type="button"
                    onClick={handleJoinByCode}
                    disabled={joining || joinCode.length < 6}
                    className={CODE_SUBMIT_BUTTON_CLASS}
                  >
                    {joining ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : "참여"}
                  </button>
                </div>
              </div>

              {/* Business Verification Card - Only if not verified */}
              {!isVerified && (
                <OptionCard
                  icon={<FileCheck className="h-6 w-6" />}
                  title="사업자 인증하기"
                  description={isPending ? "인증 검토 중입니다" : "새 학원 등록을 위해 인증하세요"}
                  onClick={() => navigate("/admin/verification")}
                />
              )}
            </div>
            <InsetDivider />
          </section>
        )}

        {/* Menu Items */}
        <MenuSection title="내 계정" items={accountItems} />
        <InsetDivider />
        <MenuSection title="설정" items={settingItems} />
        <InsetDivider />
      </main>

      <NicknameSettingsDialog
        open={isNicknameDialogOpen}
        onOpenChange={setIsNicknameDialogOpen}
        currentNickname={userName || ""}
        userId={user?.id || ""}
        onSuccess={handleNicknameUpdate}
      />

      <AdminBottomNavigation />
    </div>
  );
};

export default AdminMyPage;
