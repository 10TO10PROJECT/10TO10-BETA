import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import AppHeader from "@/components/app/AppHeader";
import { AccountNotice } from "@/components/app/academy-seminar/AcademyUi";
import { Loader2, Users } from "lucide-react";
import { useAcademyMembership } from "@/hooks/useAcademyMembership";
import AcademyMemberManagement from "@/components/AcademyMemberManagement";

const MemberManagementPage = () => {
  const navigate = useNavigate();
  const { loading: membershipLoading, primaryAcademy, isOwner, hasPermission } = useAcademyMembership();

  const canManageMembers = useMemo(() => {
    if (!primaryAcademy) return false;
    return isOwner(primaryAcademy.id) || hasPermission(primaryAcademy.id, "manage_members");
  }, [primaryAcademy, isOwner, hasPermission]);

  if (membershipLoading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-app-green2" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <AppHeader title="학원 멤버 관리" showLogo onBack={() => navigate('/admin/home')} />

      {/* Main Content */}
      <main className="max-w-lg mx-auto">
        {!primaryAcademy ? (
          <AccountNotice
            className="px-5 py-[100px]"
            icon={<Users strokeWidth={1.75} className="text-app-gray-400" />}
            title="등록된 학원이 없습니다"
            message="학원을 먼저 등록해주세요"
          />
        ) : !canManageMembers ? (
          <AccountNotice
            className="px-5 py-[100px]"
            icon={<Users strokeWidth={1.75} className="text-app-gray-400" />}
            title="권한이 없습니다"
            message="멤버 관리 권한이 없습니다. 학원 원장님에게 문의해주세요."
          />
        ) : (
          <AcademyMemberManagement academyId={primaryAcademy.id} />
        )}
      </main>

      <AdminBottomNavigation />
    </div>
  );
};

export default MemberManagementPage;
