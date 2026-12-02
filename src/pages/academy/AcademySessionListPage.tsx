import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import AppHeader from "@/components/app/AppHeader";
import AcademyTimeline, {
  AcademySeminarCard,
  formatKoreanTime,
  groupByMonth,
} from "@/components/app/academy-seminar/AcademyTimeline";
import {
  AcademyEmptyText,
  AcademyFilterChip,
  AcademyInfoLine,
  AcademyLoading,
  AcademyStatusBadge,
  type AcademyBadgeTone,
} from "@/components/app/academy-seminar/AcademyUi";
import { supabase } from "@/integrations/supabase/client";
import {
  classifySessionTab,
  fetchAcademySessions,
  parseSessionLocation,
  resolveAdminAcademyId,
  type AcademySessionRow,
  type SessionTab,
} from "@/lib/academySession";
import { logError } from "@/lib/errorLogger";
import clockIcon from "@/assets/app/common/clock.png";
import locationIcon from "@/assets/app/common/location.png";

const SESSION_TABS: { value: SessionTab; label: string; tone: AcademyBadgeTone }[] = [
  { value: "active", label: "진행 중", tone: "ongoing" },
  { value: "upcoming", label: "예정", tone: "upcoming" },
  { value: "completed", label: "완료", tone: "closed" },
];

const AcademySessionListPage = () => {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<AcademySessionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<SessionTab>("active");

  useEffect(() => {
    const load = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) {
          navigate("/auth?role=admin&mode=email", { replace: true });
          return;
        }

        const academyId = await resolveAdminAcademyId(session.user.id);
        if (!academyId) {
          toast.error("학원 정보를 찾을 수 없습니다.");
          navigate("/admin/home", { replace: true });
          return;
        }

        setSessions(await fetchAcademySessions(academyId));
      } catch (error) {
        logError("fetch-academy-sessions", error);
        toast.error("설명회 목록을 불러올 수 없습니다.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [navigate]);

  const filteredSessions = useMemo(
    () => sessions.filter((session) => classifySessionTab(session) === tab),
    [sessions, tab],
  );

  const activeTab = SESSION_TABS.find((item) => item.value === tab) ?? SESSION_TABS[0];

  const renderSessionCard = (session: AcademySessionRow) => {
    const location = parseSessionLocation(session.location);
    return (
      <AcademySeminarCard onClick={() => navigate(`/admin/sessions/${session.id}`)}>
        <AcademyStatusBadge tone={activeTab.tone}>{activeTab.label}</AcademyStatusBadge>
        <p className="mt-2 text-[15px] font-bold leading-[1.35] text-app-text">{session.title}</p>
        <p className="mt-1.5 text-[13px] font-medium leading-[18px] text-app-text">
          발급 {session.issued_count ?? 0} · 사용 {session.used_count ?? 0}
        </p>
        <div className="mt-2.5 space-y-1.5">
          <AcademyInfoLine icon={clockIcon}>{formatKoreanTime(new Date(session.date))}</AcademyInfoLine>
          {location.name && <AcademyInfoLine icon={locationIcon}>{location.name}</AcademyInfoLine>}
        </div>
      </AcademySeminarCard>
    );
  };

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <AppHeader
        title="설명회"
        onBack={() => navigate("/admin/home")}
        trailing={
          <button
            type="button"
            aria-label="새 설명회 생성"
            onClick={() => navigate("/admin/sessions/create")}
            className="flex h-9 w-9 items-center justify-center text-app-gray-900"
          >
            <Plus className="h-6 w-6" strokeWidth={1.75} />
          </button>
        }
      />

      <main className="max-w-lg mx-auto px-5 pt-4 pb-6">
        <div className="flex gap-2">
          {SESSION_TABS.map((item) => (
            <AcademyFilterChip
              key={item.value}
              selected={tab === item.value}
              onClick={() => setTab(item.value)}
            >
              {item.label}
            </AcademyFilterChip>
          ))}
        </div>

        <div className="mt-5">
          {loading ? (
            <AcademyLoading />
          ) : filteredSessions.length === 0 ? (
            <AcademyEmptyText className="pt-10">첫 설명회를 만들어보세요</AcademyEmptyText>
          ) : (
            <AcademyTimeline
              groups={groupByMonth(filteredSessions, (session) => new Date(session.date))}
              getDate={(session) => new Date(session.date)}
              getKey={(session) => session.id}
              renderCard={renderSessionCard}
            />
          )}
        </div>
      </main>

      <AdminBottomNavigation />
    </div>
  );
};

export default AcademySessionListPage;
