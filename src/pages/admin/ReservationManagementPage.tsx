import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import AcademyPageHeader from "@/components/app/academy-home/AcademyPageHeader";
import {
  ACADEMY_CARD_CLASS,
  AcademyEmptyMessage,
  AcademyFilterChip,
  AcademyLoadingSpinner,
  ReservationCardButton,
  ReservationGradeBadge,
  ReservationStatusPill,
} from "@/components/app/academy-home/AcademyReservationParts";
import { useToast } from "@/hooks/use-toast";
import type { Database } from "@/integrations/supabase/types";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

type ConsultationReservation = Database["public"]["Tables"]["consultation_reservations"]["Row"];

interface ReservationWithParent extends ConsultationReservation {
  parent?: {
    user_name: string | null;
    phone: string | null;
  };
}

const STATUS_TABS = [
  { value: "pending", label: "예정" },
  { value: "completed", label: "완료" },
  { value: "cancelled", label: "취소" },
] as const;

const ReservationManagementPage = () => {
  const [reservations, setReservations] = useState<ReservationWithParent[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("pending");
  const { toast } = useToast();

  useEffect(() => {
    const getUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
    };
    getUser();
  }, []);

  useEffect(() => {
    const fetchReservations = async () => {
      if (!user) return;

      try {
        const { data: academy } = await supabase
          .from("academies")
          .select("id")
          .eq("owner_id", user.id)
          .maybeSingle();

        if (academy) {
          const { data, error } = await supabase
            .from("consultation_reservations")
            .select("*")
            .eq("academy_id", academy.id)
            .order("reservation_date", { ascending: true })
            .order("reservation_time", { ascending: true });

          if (error) throw error;

          // Fetch parent profiles for each reservation
          if (data && data.length > 0) {
            const parentIds = [...new Set(data.map(r => r.parent_id))];
            const { data: profilesData } = await supabase
              .from("profiles")
              .select("id, user_name, phone")
              .in("id", parentIds);

            const reservationsWithParents = data.map(reservation => ({
              ...reservation,
              parent: profilesData?.find(p => p.id === reservation.parent_id)
            }));

            setReservations(reservationsWithParents);
          } else {
            setReservations([]);
          }
        }
      } catch (error) {
        console.error("Error fetching reservations:", error);
        toast({
          title: "오류",
          description: "예약 목록을 불러오는데 실패했습니다.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchReservations();
  }, [user, toast]);

  const updateReservationStatus = async (id: string, status: string) => {
    try {
      const { error } = await supabase
        .from("consultation_reservations")
        .update({ status })
        .eq("id", id);

      if (error) throw error;

      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r))
      );

      const statusMessages: Record<string, string> = {
        confirmed: "예약이 확정되었습니다.",
        completed: "상담이 완료 처리되었습니다.",
        cancelled: "예약이 취소되었습니다.",
      };

      toast({
        title: "완료",
        description: statusMessages[status] || "상태가 변경되었습니다.",
      });
    } catch (error) {
      console.error("Error updating reservation:", error);
      toast({
        title: "오류",
        description: "상태 변경에 실패했습니다.",
        variant: "destructive",
      });
    }
  };

  const formatReservationDateTime = (dateStr: string, timeStr: string) => {
    const date = new Date(dateStr);
    return format(date, "M월 d일 (EEE)", { locale: ko }) + ` ${timeStr}`;
  };

  const filteredReservations = reservations.filter(r => {
    if (activeTab === "pending") return r.status === "pending" || r.status === "confirmed";
    if (activeTab === "completed") return r.status === "completed";
    if (activeTab === "cancelled") return r.status === "cancelled";
    return true;
  });

  const pendingCount = reservations.filter(r => r.status === "pending" || r.status === "confirmed").length;
  const completedCount = reservations.filter(r => r.status === "completed").length;

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <AcademyPageHeader title="상담 예약" showLogo />

      <main className="mx-auto max-w-lg px-5 pb-6 pt-4">
        <h2 className="text-[15px] font-bold leading-5 text-app-text">방문 상담 예약 목록</h2>

        {/* 집계 (WEB 전용): 앱 집계 바와 같은 #F5F5F5 배경 */}
        <div className="mt-3 grid grid-cols-2 divide-x divide-app-gray-200 rounded-xl bg-app-gray-50 py-3.5 text-center">
          <div>
            <div className="text-headline font-bold text-app-text">{pendingCount}</div>
            <div className="text-body-sm text-app-text-sub">예정된 상담</div>
          </div>
          <div>
            <div className="text-headline font-bold text-app-text">{completedCount}</div>
            <div className="text-body-sm text-app-text-sub">완료된 상담</div>
          </div>
        </div>

        {/* 상태 필터: 앱 AcademyFilterChip */}
        <div className="my-4 flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <AcademyFilterChip
              key={tab.value}
              selected={activeTab === tab.value}
              onClick={() => setActiveTab(tab.value)}
            >
              {tab.label}
            </AcademyFilterChip>
          ))}
        </div>

        {loading ? (
          <AcademyLoadingSpinner />
        ) : filteredReservations.length === 0 ? (
          <AcademyEmptyMessage>
            {activeTab === "pending" && "예정된 상담이 없습니다."}
            {activeTab === "completed" && "완료된 상담이 없습니다."}
            {activeTab === "cancelled" && "취소된 상담이 없습니다."}
          </AcademyEmptyMessage>
        ) : (
          <div className="space-y-3">
            {filteredReservations.map((reservation) => (
              <div key={reservation.id} className={ACADEMY_CARD_CLASS}>
                <div className="flex items-center gap-1.5">
                  <ReservationStatusPill status={reservation.status} />
                  {reservation.student_grade && (
                    <ReservationGradeBadge>{reservation.student_grade}</ReservationGradeBadge>
                  )}
                </div>
                <h4 className="mt-2.5 text-[15px] font-bold leading-5 text-app-text">
                  {reservation.parent && `${reservation.parent.user_name || "학부모"} · `}
                  {reservation.student_name} 학생
                </h4>
                <p className="mt-1 text-caption-lg font-medium text-app-text">
                  {formatReservationDateTime(reservation.reservation_date, reservation.reservation_time)}
                </p>
                {reservation.parent?.phone && (
                  <p className="mt-1 text-caption-lg text-app-text-sub">{reservation.parent.phone}</p>
                )}
                {reservation.message && (
                  <p className="mt-2 whitespace-pre-line break-words text-[13px] leading-[1.45] text-app-text-sub">
                    {reservation.message}
                  </p>
                )}

                {reservation.status === "pending" && (
                  <div className="mt-3.5 flex gap-2">
                    <ReservationCardButton
                      tone="approve"
                      onClick={() => updateReservationStatus(reservation.id, "confirmed")}
                    >
                      승인
                    </ReservationCardButton>
                    <ReservationCardButton
                      tone="reject"
                      onClick={() => updateReservationStatus(reservation.id, "cancelled")}
                    >
                      거절
                    </ReservationCardButton>
                  </div>
                )}

                {reservation.status === "confirmed" && (
                  <div className="mt-3.5 flex">
                    <ReservationCardButton
                      tone="approve"
                      onClick={() => updateReservationStatus(reservation.id, "completed")}
                    >
                      상담 완료
                    </ReservationCardButton>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      <AdminBottomNavigation />
    </div>
  );
};

export default ReservationManagementPage;
