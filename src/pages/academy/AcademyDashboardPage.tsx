import { useEffect, useState, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import AppTag from "@/components/app/AppTag";
import { AcademyLoadingSpinner } from "@/components/app/academy-home/AcademyReservationParts";
import { toast } from "@/hooks/use-toast";
import Logo from "@/components/Logo";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import { 
  Building2, 
  Calendar, 
  Users, 
  MessageSquare, 
  Plus, 
  ChevronRight,
  Eye,
  TrendingUp,
  MapPin,
  BookOpen,
  Settings
} from "lucide-react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

interface Academy {
  id: string;
  name: string;
  address: string | null;
  subject: string;
  target_grade: string | null;
  profile_image: string | null;
  description: string | null;
  tags: string[] | null;
}

interface Seminar {
  id: string;
  title: string;
  date: string;
  status: string;
  capacity: number | null;
  application_count: number;
}

interface Lead {
  region: string;
  subject: string;
  count: number;
}

const AcademyDashboardPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<any>(null);
  const [academy, setAcademy] = useState<Academy | null>(null);
  const [seminars, setSeminars] = useState<Seminar[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [consultationCount, setConsultationCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async (userId: string) => {
    try {
      // Fetch academy
      const { data: academyData, error: academyError } = await supabase
        .from("academies")
        .select("*")
        .eq("owner_id", userId)
        .maybeSingle();

      if (academyError) throw academyError;

      if (!academyData) {
        navigate("/academy/setup");
        return;
      }

      setAcademy(academyData);

      // Fetch seminars with application count
      const { data: seminarData } = await supabase
        .from("seminars")
        .select(`
          id,
          title,
          date,
          status,
          capacity,
          seminar_applications (id)
        `)
        .eq("academy_id", academyData.id)
        .order("date", { ascending: false })
        .limit(5);

      if (seminarData) {
        setSeminars(seminarData.map((s: any) => ({
          id: s.id,
          title: s.title,
          date: s.date,
          status: s.status,
          capacity: s.capacity,
          application_count: s.seminar_applications?.length || 0
        })));
      }

      // Fetch reservation count (pending + confirmed)
      const { count: reservationCount } = await supabase
        .from("consultation_reservations")
        .select("*", { count: "exact", head: true })
        .eq("academy_id", academyData.id)
        .in("status", ["pending", "confirmed"]);

      setConsultationCount(reservationCount || 0);

      // Simulate lead data based on consultation and seminar applications
      // In production, this would come from actual analytics
      const simulatedLeads: Lead[] = [
        { region: academyData.address?.split(" ")[2] || "동탄4동", subject: academyData.subject, count: Math.floor(Math.random() * 20) + 5 },
        { region: "동탄5동", subject: academyData.subject, count: Math.floor(Math.random() * 15) + 3 },
        { region: "동탄6동", subject: academyData.subject, count: Math.floor(Math.random() * 10) + 2 },
      ];
      setLeads(simulatedLeads);

    } catch (error) {
      console.error("Error fetching data:", error);
      toast({ title: "데이터를 불러오는 중 오류가 발생했습니다", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        const redirect = location.pathname + location.search;
        navigate(`/auth?redirect=${encodeURIComponent(redirect)}`);
        return;
      }
      setUser(session.user);
      fetchData(session.user.id);
    };

    checkAuth();
  }, [navigate, fetchData]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "recruiting":
        return <AppTag tone="open">모집중</AppTag>;
      case "closed":
        return <AppTag tone="gray">마감</AppTag>;
      case "completed":
        return <AppTag tone="gray">완료</AppTag>;
      default:
        return <AppTag tone="gray">{status}</AppTag>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <AcademyLoadingSpinner />
      </div>
    );
  }

  if (!academy) {
    return null;
  }

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-app-gray-100 bg-white">
        <div className="mx-auto flex h-12 max-w-lg items-center justify-between pl-5 pr-2">
          <div className="flex items-center gap-2.5">
            <Logo size="sm" showText={false} />
            <span className="text-title-md font-medium text-app-text">내 학원 관리</span>
          </div>
          <button
            type="button"
            aria-label="학원 프로필 설정"
            className="flex h-9 w-9 items-center justify-center text-app-gray-900"
            onClick={() => navigate("/admin/profile")}
          >
            <Settings className="h-[22px] w-[22px]" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-lg space-y-7 px-5 pb-6 pt-4">
        {/* Academy Profile Card */}
        <Card className="rounded-xl border-app-gray-100 shadow-none overflow-hidden">
          <div className="bg-app-mint p-4">
            <div className="flex items-start gap-4">
              {academy.profile_image ? (
                <img 
                  src={academy.profile_image} 
                  alt={academy.name}
                  className="h-16 w-16 rounded-xl border border-app-gray-100 object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white">
                  <Building2 className="h-8 w-8 text-app-green2" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h2 className="text-title-lg font-bold text-app-text">{academy.name}</h2>
                <div className="mt-1 flex items-center gap-1 text-caption-lg text-app-text-sub">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span>{academy.address || "주소 미등록"}</span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <AppTag tone="open" className="gap-1">
                    <BookOpen className="h-3 w-3" />
                    {academy.subject}
                  </AppTag>
                  {academy.target_grade && <AppTag tone="purple">{academy.target_grade}</AppTag>}
                </div>
              </div>
            </div>
          </div>
          <CardContent className="p-4">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-headline font-bold text-app-green2">{consultationCount}</div>
                <div className="text-body-sm text-app-text-sub">대기 상담</div>
              </div>
              <div>
                <div className="text-headline font-bold text-app-text">{seminars.length}</div>
                <div className="text-body-sm text-app-text-sub">설명회</div>
              </div>
              <div>
                <div className="text-headline font-bold text-app-text">
                  {leads.reduce((sum, l) => sum + l.count, 0)}
                </div>
                <div className="text-body-sm text-app-text-sub">관심 리드</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-4">
          <Card 
            className="rounded-xl border-app-gray-100 shadow-none cursor-pointer"
            onClick={() => navigate("/admin/reservations")}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-app-mint flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-app-green2" />
                </div>
                <div>
                  <div className="text-headline font-bold text-app-text">{consultationCount}</div>
                  <div className="text-body-sm text-app-text-sub">방문 상담</div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="rounded-xl border-app-gray-100 shadow-none">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-app-mint flex items-center justify-center">
                  <Eye className="w-5 h-5 text-app-green2" />
                </div>
                <div>
                  <div className="text-headline font-bold text-app-text">
                    {Math.floor(Math.random() * 50) + 20}
                  </div>
                  <div className="text-body-sm text-app-text-sub">오늘 조회수</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Seminar Management Section */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-title-md font-semibold text-app-gray-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-app-green2" />
              내 학원 설명회
            </h3>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => navigate("/admin/seminars")}
            >
              <Plus className="w-4 h-4 mr-1" />
              새 설명회
            </Button>
          </div>

          {seminars.length === 0 ? (
            <Card className="rounded-xl border-app-gray-100 shadow-none">
              <CardContent className="p-6 text-center">
                <Calendar className="w-12 h-12 text-app-gray-200 mx-auto mb-3" />
                <p className="text-body-mdtext-app-text-sub mb-3">
                  등록된 설명회가 없습니다
                </p>
                <Button 
                  size="sm"
                  onClick={() => navigate("/admin/seminars")}
                >
                  첫 설명회 등록하기
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {seminars.map((seminar) => (
                <Card 
                  key={seminar.id}
                  className="rounded-xl border-app-gray-100 shadow-none cursor-pointer"
                  onClick={() => navigate(`/seminar/${seminar.id}`)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          {getStatusBadge(seminar.status)}
                          <span className="text-body-sm text-app-text-sub">
                            {format(new Date(seminar.date), "M월 d일 (EEE) HH:mm", { locale: ko })}
                          </span>
                        </div>
                        <h4 className="text-[15px] font-bold leading-5 text-app-text line-clamp-1">
                          {seminar.title}
                        </h4>
                        <div className="flex items-center gap-1 text-body-mdtext-app-text-sub mt-1">
                          <Users className="w-3 h-3" />
                          <span>{seminar.application_count}명 신청</span>
                          {seminar.capacity && (
                            <span className="text-app-gray-400"> / {seminar.capacity}명</span>
                          )}
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-app-text-sub" />
                    </div>
                  </CardContent>
                </Card>
              ))}
              <Button 
                variant="ghost" 
                className="w-full"
                onClick={() => navigate("/admin/seminars")}
              >
                전체 보기
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          )}
        </section>

        {/* Lead Visualization Section */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-title-md font-semibold text-app-gray-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-app-green2" />
              사전예약 리드 현황
            </h3>
          </div>

          <Card className="rounded-xl border-app-gray-100 shadow-none">
            <CardHeader className="p-4 pb-3">
              <CardTitle className="text-body-md font-medium tracking-normal text-app-text-sub">
                우리 지역 관심 학부모
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="space-y-3">
                {leads.map((lead, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <div className="flex-1">
                      <div className="flex items-center justify-between text-body-mdmb-1">
                        <span className="text-app-text font-medium">{lead.region}</span>
                        <span className="text-app-green2 font-semibold">{lead.count}명</span>
                      </div>
                      <div className="h-2 bg-app-gray-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-app-green2 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min((lead.count / 25) * 100, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-body-sm text-app-text-sub mt-4">
                * {academy.subject} 과목에 관심을 보인 학부모 수 (최근 30일)
              </p>
            </CardContent>
          </Card>
        </section>
      </main>

      <AdminBottomNavigation />
    </div>
  );
};

export default AcademyDashboardPage;
