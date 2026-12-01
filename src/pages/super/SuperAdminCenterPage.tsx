import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import AppHeader from "@/components/app/AppHeader";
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
import SuperAdminBottomNavigation from "@/components/SuperAdminBottomNavigation";

interface PlatformStats {
  totalUsers: number;
  parentUsers: number;
  adminUsers: number;
  studentUsers: number;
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

const SuperAdminCenterPage = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const { data: rolesData } = await supabase
        .from('user_roles')
        .select('role');

      const totalUsers = rolesData?.length || 0;
      const parentUsers = rolesData?.filter(r => r.role === 'parent').length || 0;
      const adminUsers = rolesData?.filter(r => r.role === 'admin').length || 0;
      const studentUsers = rolesData?.filter(r => r.role === 'student').length || 0;

      const { count: academyCount } = await supabase
        .from('academies')
        .select('*', { count: 'exact', head: true });

      const { data: consultationsData } = await supabase
        .from('consultations')
        .select('status');

      const totalConsultations = consultationsData?.length || 0;
      const pendingConsultations = consultationsData?.filter(c => c.status === 'pending').length || 0;

      const { count: seminarCount } = await supabase
        .from('seminars')
        .select('*', { count: 'exact', head: true });

      setStats({
        totalUsers,
        parentUsers,
        adminUsers,
        studentUsers,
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

  const menuItems = [
    {
      title: "사업자 인증 심사",
      description: "학원 사업자 인증 요청을 심사합니다",
      icon: FileCheck,
      path: "/super/verification-review",
      color: "text-primary"
    },
    {
      title: "사용자 관리",
      description: "등록된 사용자 및 역할을 관리합니다",
      icon: Users,
      path: "/super/users",
      color: "text-primary"
    },
    {
      title: "커뮤니티 게시물",
      description: "슈퍼관리자 명의로 소식을 등록합니다",
      icon: MessageSquare,
      path: "/super/posts/create",
      color: "text-primary"
    },
    {
      title: "설명회 관리",
      description: "슈퍼관리자 명의로 설명회를 등록합니다",
      icon: Calendar,
      path: "/super/seminars/manage",
      color: "text-primary"
    },
    {
      title: "등록 학원 관리",
      description: "학원 프로필, 강사, 강좌 정보 관리",
      icon: Building2,
      path: "/super/academies",
      color: "text-primary"
    },
    {
      title: "전체 게시물 관리",
      description: "모든 커뮤니티 게시물을 관리합니다",
      icon: Newspaper,
      path: "/super/posts",
      color: "text-primary"
    },
    {
      title: "시스템 설정",
      description: "플랫폼 공지사항 및 설정을 관리합니다",
      icon: Settings,
      path: "/super/settings",
      color: "text-primary"
    }
  ];

  const userChartData = stats ? [
    { name: '학부모', value: stats.parentUsers, color: 'hsl(var(--chart-2))' },
    { name: '학생', value: stats.studentUsers, color: 'hsl(var(--chart-3))' },
    { name: '학원', value: stats.adminUsers, color: 'hsl(var(--primary))' }
  ] : [];

  const statsBarData = stats ? [
    { name: '학원', value: stats.totalAcademies, fill: 'hsl(var(--primary))' },
    { name: '상담', value: stats.totalConsultations, fill: 'hsl(var(--chart-2))' },
    { name: '설명회', value: stats.totalSeminars, fill: 'hsl(var(--chart-3))' }
  ] : [];

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <AppHeader
        title="슈퍼관리자 센터"
        onBack={() => navigate('/super/home')}
        trailing={
          <span className="flex h-11 w-11 items-center justify-center">
            <Shield className="h-5 w-5 text-app-green2" strokeWidth={1.75} />
          </span>
        }
      />

      <main className="mx-auto max-w-lg px-5 py-5">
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
                <div className="mt-2 flex flex-wrap justify-center gap-2">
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

      <SuperAdminBottomNavigation />
    </div>
  );
};

export default SuperAdminCenterPage;
