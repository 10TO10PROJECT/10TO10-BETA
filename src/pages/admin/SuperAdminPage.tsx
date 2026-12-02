import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import AppHeader from "@/components/app/AppHeader";
import { Button } from "@/components/ui/button";
import {
  Shield,
  ChevronRight,
  FileCheck, 
  Users, 
  Settings,
  Loader2,
  Building2,
  MessageSquare,
  Calendar,
  Newspaper
} from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";

interface PlatformStats {
  totalUsers: number;
  parentUsers: number;
  adminUsers: number;
  totalAcademies: number;
  totalConsultations: number;
  pendingConsultations: number;
  totalSeminars: number;
}

const STAT_CARD_CLASS = "flex min-w-0 flex-col items-center rounded-xl px-1 py-4 text-center";
const STAT_VALUE_CLASS = "mt-2 text-headline font-bold text-app-text";
const STAT_LABEL_CLASS = "mt-0.5 text-caption-md font-medium text-app-text-sub";
const CHART_CARD_CLASS = "rounded-xl border border-app-gray-100 bg-white p-3";
const CHART_TITLE_CLASS = "px-1 text-body-md font-semibold text-app-gray-900";
const CHART_TOOLTIP_STYLE = {
  background: "#FFFFFF",
  border: "1px solid #ECEEF0",
  borderRadius: "8px",
  fontSize: "12px",
};

const SuperAdminPage = () => {
  const navigate = useNavigate();
  const { isSuperAdmin, loading } = useSuperAdmin();
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    if (!loading && isSuperAdmin) {
      fetchStats();
    }
  }, [loading, isSuperAdmin]);

  const fetchStats = async () => {
    try {
      // Fetch user counts
      const { data: rolesData } = await supabase
        .from('user_roles')
        .select('role');

      const totalUsers = rolesData?.length || 0;
      const parentUsers = rolesData?.filter(r => r.role === 'parent').length || 0;
      const adminUsers = rolesData?.filter(r => r.role === 'admin').length || 0;

      // Fetch academy count
      const { count: academyCount } = await supabase
        .from('academies')
        .select('*', { count: 'exact', head: true });

      // Fetch consultation counts
      const { data: consultationsData } = await supabase
        .from('consultations')
        .select('status');

      const totalConsultations = consultationsData?.length || 0;
      const pendingConsultations = consultationsData?.filter(c => c.status === 'pending').length || 0;

      // Fetch seminar count
      const { count: seminarCount } = await supabase
        .from('seminars')
        .select('*', { count: 'exact', head: true });

      setStats({
        totalUsers,
        parentUsers,
        adminUsers,
        totalAcademies: academyCount || 0,
        totalConsultations,
        pendingConsultations,
        totalSeminars: seminarCount || 0
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setStatsLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-app-green2" />
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="min-h-screen bg-app-shell flex flex-col items-center justify-center px-10">
        <Shield className="mb-4 h-14 w-14 text-app-gray-300" strokeWidth={1.5} />
        <h1 className="text-title-lg font-semibold text-app-gray-900">접근 권한이 없습니다</h1>
        <p className="mb-6 mt-2 text-center text-body-md text-app-gray-600">
          이 페이지는 슈퍼관리자만 접근할 수 있습니다.
        </p>
        <Button size="lg" className="px-6" onClick={() => navigate('/admin/home')}>
          관리자 홈으로 돌아가기
        </Button>
      </div>
    );
  }

  const menuItems = [
    {
      title: "사업자 인증 심사",
      description: "학원 사업자 인증 요청을 심사합니다",
      icon: FileCheck,
      path: "/admin/verification-review",
      color: "text-primary"
    },
    {
      title: "사용자 관리",
      description: "등록된 사용자 및 역할을 관리합니다",
      icon: Users,
      path: "/admin/super/users",
      color: "text-primary"
    },
    {
      title: "커뮤니티 게시물",
      description: "슈퍼관리자 명의로 소식을 등록합니다",
      icon: MessageSquare,
      path: "/admin/super/community",
      color: "text-primary"
    },
    {
      title: "설명회 관리",
      description: "슈퍼관리자 명의로 설명회를 등록합니다",
      icon: Calendar,
      path: "/admin/super/seminars",
      color: "text-primary"
    },
    {
      title: "등록 학원 관리",
      description: "학원 프로필, 강사, 강좌 정보 관리",
      icon: Building2,
      path: "/admin/super/academies",
      color: "text-primary"
    },
    {
      title: "전체 게시물 관리",
      description: "모든 커뮤니티 게시물을 관리합니다",
      icon: Newspaper,
      path: "/admin/super/posts",
      color: "text-primary"
    },
    {
      title: "시스템 설정",
      description: "플랫폼 공지사항 및 설정을 관리합니다",
      icon: Settings,
      path: "/admin/super/settings",
      color: "text-primary"
    }
  ];

  const userChartData = stats ? [
    { name: '학부모', value: stats.parentUsers, color: 'hsl(var(--chart-2))' },
    { name: '관리자', value: stats.adminUsers, color: 'hsl(var(--primary))' }
  ] : [];

  const statsBarData = stats ? [
    { name: '학원', value: stats.totalAcademies, fill: 'hsl(var(--primary))' },
    { name: '상담', value: stats.totalConsultations, fill: 'hsl(var(--chart-2))' },
    { name: '설명회', value: stats.totalSeminars, fill: 'hsl(var(--chart-3))' }
  ] : [];

  return (
    <div className="min-h-screen bg-app-shell pb-10">
      <AppHeader title="슈퍼관리자" showLogo onBack={() => navigate('/admin/home')} />

      <main className="mx-auto max-w-lg px-5 py-5">
        {/* Super Admin Badge */}
        <div className="mb-6 flex items-center gap-3.5">
          <span className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full bg-app-mint">
            <Shield className="h-7 w-7 text-app-green2" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <h2 className="text-headline font-semibold text-app-gray-900">슈퍼관리자 센터</h2>
            <p className="mt-1 text-body-md text-app-text-sub">
              플랫폼 전체를 관리할 수 있는 권한이 있습니다
            </p>
          </div>
        </div>

        {/* Platform Statistics */}
        {statsLoading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-app-green2" />
          </div>
        ) : stats && (
          <>
            {/* Quick Stats */}
            <div className="grid grid-cols-4 gap-2">
              <div className={`${STAT_CARD_CLASS} bg-app-gray-50`}>
                <Users className="h-5 w-5 text-app-gray-800" />
                <p className={STAT_VALUE_CLASS}>{stats.totalUsers}</p>
                <p className={STAT_LABEL_CLASS}>전체 사용자</p>
              </div>
              <div className={`${STAT_CARD_CLASS} bg-app-mint`}>
                <Building2 className="h-5 w-5 text-app-green2" />
                <p className={STAT_VALUE_CLASS}>{stats.totalAcademies}</p>
                <p className={STAT_LABEL_CLASS}>등록 학원</p>
              </div>
              <div className={`${STAT_CARD_CLASS} bg-app-blue-bg`}>
                <MessageSquare className="h-5 w-5 text-app-blue" />
                <p className={STAT_VALUE_CLASS}>{stats.totalConsultations}</p>
                <p className={STAT_LABEL_CLASS}>총 상담</p>
              </div>
              <div className={`${STAT_CARD_CLASS} bg-app-yellow-bg`}>
                <Calendar className="h-5 w-5 text-app-yellow" />
                <p className={STAT_VALUE_CLASS}>{stats.totalSeminars}</p>
                <p className={STAT_LABEL_CLASS}>총 설명회</p>
              </div>
            </div>

            {/* Charts */}
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className={CHART_CARD_CLASS}>
                <h3 className={CHART_TITLE_CLASS}>사용자 분포</h3>
                <div className="mt-2 h-32">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={userChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={25}
                        outerRadius={45}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {userChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => [`${value}명`, '']}
                        contentStyle={CHART_TOOLTIP_STYLE}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 flex flex-wrap justify-center gap-3">
                  {userChartData.map((entry) => (
                    <div key={entry.name} className="flex items-center gap-1">
                      <div
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: entry.color }}
                      />
                      <span className="text-body-sm text-app-text-sub">{entry.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className={CHART_CARD_CLASS}>
                <h3 className={CHART_TITLE_CLASS}>플랫폼 현황</h3>
                <div className="mt-2 h-32">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={statsBarData} layout="vertical">
                      <XAxis type="number" hide />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={35}
                        tick={{ fontSize: 10 }}
                      />
                      <Tooltip
                        formatter={(value: number) => [`${value}개`, '']}
                        contentStyle={CHART_TOOLTIP_STYLE}
                      />
                      <Bar dataKey="value" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Menu Items */}
        <h3 className="mb-3 mt-7 text-title-md font-semibold text-app-gray-900">관리 메뉴</h3>
        <div className="space-y-3">
          {menuItems.map((item) => (
            <button
              key={item.path}
              type="button"
              className="flex w-full items-center rounded-xl border border-app-gray-100 bg-white px-4 py-4 text-left active:bg-app-gray-50"
              onClick={() => navigate(item.path)}
            >
              <span className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-app-gray-50 text-app-green2">
                <item.icon className="h-6 w-6" strokeWidth={1.75} />
              </span>
              <span className="ml-4 min-w-0 flex-1">
                <span className="block text-title-md font-semibold text-app-gray-900">{item.title}</span>
                <span className="mt-1 block text-body-sm text-app-gray-700">{item.description}</span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-app-gray-500" strokeWidth={1.75} />
            </button>
          ))}
        </div>
      </main>

    </div>
  );
};

export default SuperAdminPage;
