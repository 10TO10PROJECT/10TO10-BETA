import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import ConsultationSettingsSection from "@/components/ConsultationSettingsSection";
import AcademyPageHeader from "@/components/app/academy-home/AcademyPageHeader";
import {
  ACADEMY_CARD_CLASS,
  AcademyEmptyMessage,
  AcademyLoadingSpinner,
  ReservationCardButton,
  ReservationGradeBadge,
  ReservationStatusPill,
} from "@/components/app/academy-home/AcademyReservationParts";
import { Collapsible, CollapsibleContent } from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { MoreVertical } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";
import { formatStudentGrade } from "@/lib/formatStudentGrade";

type ConsultationReservation = Database["public"]["Tables"]["consultation_reservations"]["Row"];

const ConsultationManagementPage = () => {
  const navigate = useNavigate();
  const [reservations, setReservations] = useState<ConsultationReservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [academyId, setAcademyId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [openingChatFor, setOpeningChatFor] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const getUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
    };
    getUser();
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;

      try {
        // Check if user has approved academy membership
        const { data: memberData } = await supabase
          .from("academy_members")
          .select("academy_id")
          .eq("user_id", user.id)
          .eq("status", "approved")
          .maybeSingle();

        let fetchedAcademyId = memberData?.academy_id;

        if (!fetchedAcademyId) {
          // Fallback: check if user is owner
          const { data: academy } = await supabase
            .from("academies")
            .select("id")
            .eq("owner_id", user.id)
            .maybeSingle();
          fetchedAcademyId = academy?.id;
        }

        if (fetchedAcademyId) {
          setAcademyId(fetchedAcademyId);
          
          // Fetch visit reservations
          const { data: reservationData } = await supabase
            .from("consultation_reservations")
            .select("*")
            .eq("academy_id", fetchedAcademyId)
            .order("reservation_date", { ascending: false });

          setReservations(reservationData || []);
        }
      } catch (error) {
        toast({
          title: "오류",
          description: "상담 목록을 불러오는데 실패했습니다.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, toast]);

  const handleUpdateReservation = async (id: string, status: string) => {
    try {
      const { error } = await supabase
        .from("consultation_reservations")
        .update({ status })
        .eq("id", id);

      if (error) throw error;

      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r))
      );

      const statusText = status === "confirmed" ? "확정" : status === "completed" ? "완료" : "취소";
      toast({ title: "완료", description: `예약이 ${statusText} 처리되었습니다.` });
    } catch {
      toast({ title: "오류", description: "상태 변경에 실패했습니다.", variant: "destructive" });
    }
  };

  const handleOpenChat = async (reservation: ConsultationReservation) => {
    if (!user?.id || !academyId) return;
    if (!reservation.parent_id) return;

    setOpeningChatFor(reservation.id);
    try {
      // 1) Prefer my assigned room first
      const { data: myRoom, error: myRoomError } = await supabase
        .from("chat_rooms")
        .select("id, staff_user_id")
        .eq("academy_id", academyId)
        .eq("parent_id", reservation.parent_id)
        .eq("staff_user_id", user.id)
        .limit(1)
        .maybeSingle();

      if (myRoomError) throw myRoomError;

      if (myRoom?.id) {
        navigate(`/admin/chats/${myRoom.id}`);
        return;
      }

      // 2) Fallback to any existing room for this parent
      const { data: rooms, error: roomsError } = await supabase
        .from("chat_rooms")
        .select("id, staff_user_id")
        .eq("academy_id", academyId)
        .eq("parent_id", reservation.parent_id)
        .order("updated_at", { ascending: false })
        .limit(1);

      if (roomsError) throw roomsError;

      const fallbackRoom = rooms?.[0];
      if (fallbackRoom?.id) {
        // If unassigned room exists, claim it as current staff.
        if (!fallbackRoom.staff_user_id) {
          const { error: assignError } = await supabase
            .from("chat_rooms")
            .update({ staff_user_id: user.id, status: "active" })
            .eq("id", fallbackRoom.id);
          if (assignError) {
            console.error("Error assigning staff to chat room:", assignError);
          }
        }

        navigate(`/admin/chats/${fallbackRoom.id}`);
        return;
      }

      // 3) Create new room with current staff as 담당자
      const { data: newRoom, error: createError } = await supabase
        .from("chat_rooms")
        .insert({
          academy_id: academyId,
          parent_id: reservation.parent_id,
          staff_user_id: user.id,
          status: "active",
        })
        .select("id")
        .single();

      if (createError) throw createError;
      navigate(`/admin/chats/${newRoom.id}`);
    } catch (error) {
      console.error("Error opening chat room:", error);
      toast({
        title: "오류",
        description: "채팅방을 열지 못했습니다. 잠시 후 다시 시도해주세요.",
        variant: "destructive",
      });
    } finally {
      setOpeningChatFor(null);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatReservationDate = (dateStr: string, timeStr: string) => {
    const date = new Date(dateStr);
    return `${date.toLocaleDateString("ko-KR", { month: "long", day: "numeric" })} ${timeStr}`;
  };

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <AcademyPageHeader
        title="상담 예약"
        onBack={() => navigate("/admin/home")}
        trailing={
          academyId ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="더보기"
                  className="flex h-9 w-9 shrink-0 items-center justify-center text-app-gray-900"
                >
                  <MoreVertical className="h-[22px] w-[22px]" />
                </button>
              </DropdownMenuTrigger>
              {/* 앱의 더보기 메뉴: 흰 배경, radius 8, 그림자, 좌우 18px·상하 12px */}
              <DropdownMenuContent
                align="end"
                sideOffset={0}
                className="min-w-0 rounded-lg border-0 p-0 shadow-[0_4px_12px_rgba(0,0,0,0.2)]"
              >
                <DropdownMenuItem
                  onSelect={() => setSettingsOpen(!settingsOpen)}
                  className="cursor-pointer rounded-lg px-[18px] py-3 text-body-md font-medium text-app-gray-900 focus:bg-app-gray-50 focus:text-app-gray-900"
                >
                  {settingsOpen ? "예약 시간 설정 닫기" : "예약 시간 설정"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : undefined
        }
      />

      <main className="mx-auto max-w-lg px-5 pb-6 pt-4">
        {/* 예약 시간 설정 (헤더 더보기 메뉴로 여닫는다) */}
        {academyId && (
          <Collapsible open={settingsOpen} onOpenChange={setSettingsOpen}>
            <CollapsibleContent className="pb-6">
              <ConsultationSettingsSection academyId={academyId} />
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* 예약 목록 */}
        {loading ? (
          <AcademyLoadingSpinner />
        ) : reservations.length === 0 ? (
          <AcademyEmptyMessage>예약이 없습니다</AcademyEmptyMessage>
        ) : (
          <div className="space-y-3">
            {reservations.map((reservation) => {
              const gradeLabel = formatStudentGrade(reservation.student_grade);
              return (
                <div key={reservation.id} className={ACADEMY_CARD_CLASS}>
                  <div className="flex items-center gap-1.5">
                    <ReservationStatusPill status={reservation.status} />
                    {gradeLabel && <ReservationGradeBadge>{gradeLabel}</ReservationGradeBadge>}
                  </div>
                  <h4 className="mt-2.5 text-[15px] font-bold leading-5 text-app-text">
                    {reservation.student_name} 학생
                  </h4>
                  <p className="mt-1 text-caption-lg font-medium text-app-text">
                    {formatReservationDate(reservation.reservation_date, reservation.reservation_time)}
                  </p>
                  {reservation.message && (
                    <p className="mt-2 whitespace-pre-line break-words text-[13px] leading-[1.45] text-app-text-sub">
                      {reservation.message}
                    </p>
                  )}
                  <p className="mt-2 text-caption-md text-app-gray-500">
                    신청 {formatDate(reservation.created_at)}
                  </p>

                  <div className="mt-3.5 space-y-2">
                    {reservation.status === "pending" && (
                      <div className="flex gap-2">
                        <ReservationCardButton
                          tone="approve"
                          onClick={() => handleUpdateReservation(reservation.id, "confirmed")}
                        >
                          승인
                        </ReservationCardButton>
                        <ReservationCardButton
                          tone="reject"
                          onClick={() => handleUpdateReservation(reservation.id, "cancelled")}
                        >
                          거절
                        </ReservationCardButton>
                      </div>
                    )}
                    <div className="flex gap-2">
                      <ReservationCardButton
                        tone="plain"
                        onClick={() => handleOpenChat(reservation)}
                        disabled={openingChatFor === reservation.id}
                      >
                        채팅하기
                      </ReservationCardButton>
                      {reservation.status === "confirmed" && (
                        <ReservationCardButton
                          tone="approve"
                          onClick={() => handleUpdateReservation(reservation.id, "completed")}
                        >
                          상담 완료
                        </ReservationCardButton>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <AdminBottomNavigation />
    </div>
  );
};

export default ConsultationManagementPage;
