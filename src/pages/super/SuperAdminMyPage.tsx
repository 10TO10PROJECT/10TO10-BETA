import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { User, Loader2 } from "lucide-react";
import AppTag from "@/components/app/AppTag";
import { MenuSection, type MenuListItem } from "@/components/app/MenuList";
import MyProfileHeader from "@/components/app/my/MyProfileHeader";
import InsetDivider from "@/components/app/my/InsetDivider";
import settingIcon from "@/assets/app/academy/my_setting.png";
import serviceIcon from "@/assets/app/academy/my_service.png";
import logoutIcon from "@/assets/app/academy/my_logout.png";
import { toast } from "sonner";
import SuperAdminBottomNavigation from "@/components/SuperAdminBottomNavigation";
import NicknameSettingsDialog from "@/components/NicknameSettingsDialog";

interface Profile {
  id: string;
  user_name: string | null;
  email: string | null;
}

const SuperAdminMyPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showNicknameDialog, setShowNicknameDialog] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        const redirect = location.pathname + location.search;
        navigate(`/auth?redirect=${encodeURIComponent(redirect)}`);
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('id, user_name, email')
        .eq('id', session.user.id)
        .single();

      if (error) throw error;
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      toast.success('로그아웃되었습니다');
      navigate('/auth');
    } catch (error) {
      console.error('Error logging out:', error);
      toast.error('로그아웃에 실패했습니다');
    }
  };

  const accountItems: MenuListItem[] = [
    {
      icon: <User className="h-[22px] w-[22px]" strokeWidth={1.75} />,
      label: "내 정보",
      onClick: () => navigate("/super/my/profile"),
    },
  ];

  const settingItems: MenuListItem[] = [
    { icon: settingIcon, label: "설정", onClick: () => navigate("/super/settings") },
    { icon: serviceIcon, label: "고객센터", onClick: () => navigate("/super/customer-service") },
    { icon: logoutIcon, label: "로그아웃", isLogout: true, onClick: handleLogout },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-app-green2" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <main className="mx-auto min-h-screen max-w-lg bg-white">
        <div className="flex h-14 items-center justify-center">
          <h1 className="text-title-md font-semibold text-app-gray-900">마이페이지</h1>
        </div>

        {/* Profile Section */}
        <MyProfileHeader
          tone="mint"
          name={profile?.user_name || '슈퍼관리자'}
          detail={profile?.email || ""}
          onEditName={() => setShowNicknameDialog(true)}
          trailing={<AppTag tone="mint">슈퍼관리자</AppTag>}
        />

        {/* Menu Items */}
        <MenuSection title="내 계정" items={accountItems} />
        <InsetDivider />
        <MenuSection title="설정" items={settingItems} />
        <InsetDivider />
      </main>

      {profile && (
        <NicknameSettingsDialog
          open={showNicknameDialog}
          onOpenChange={setShowNicknameDialog}
          currentNickname={profile.user_name || ''}
          userId={profile.id}
          onSuccess={(newNickname) => {
            setProfile(prev => prev ? { ...prev, user_name: newNickname } : null);
          }}
        />
      )}

      <SuperAdminBottomNavigation />
    </div>
  );
};

export default SuperAdminMyPage;
