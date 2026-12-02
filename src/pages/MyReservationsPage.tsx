import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import BottomNavigation from "@/components/BottomNavigation";
import ReservationDetailSheet from "@/components/ReservationDetailSheet";
import AppHeader from "@/components/app/AppHeader";
import EmptyState from "@/components/app/EmptyState";
import ReservationCard, { ReservationStatusChip } from "@/components/app/reservation/ReservationCard";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ChevronDown, ChevronUp, HelpCircle } from "lucide-react";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";
import { formatStudentGrade } from "@/lib/formatStudentGrade";
import consultationImage from "@/assets/app/common/colsultant.png";
import orientationImage from "@/assets/app/common/orientation.png";
import emptyReservationImage from "@/assets/app/home/reservation-no.png";

type ConsultationReservation = Database["public"]["Tables"]["consultation_reservations"]["Row"];
type Academy = Database["public"]["Tables"]["academies"]["Row"];

interface SeminarApplication {
  id: string;
  seminar_id: string;
  student_name: string;
  student_grade: string | null;
  attendee_count: number | null;
  message: string | null;
  created_at: string;
  status?: string;
  seminar?: {
    id: string;
    title: string;
    date: string;
    time?: string | null;
    location: string | null;
    status: "recruiting" | "closed";
    confirmation_mode?: string;
    academy?: {
      name: string;
    };
  };
}

interface ReservationWithAcademy extends ConsultationReservation {
  academy?: Academy;
}

const TAB_LIST_CLASS =
  "grid h-auto w-full grid-cols-3 rounded-none border-b border-app-gray-100 bg-transparent p-0";
const TAB_TRIGGER_CLASS =
  "-mb-px rounded-none border-b-2 border-transparent px-0 py-2.5 text-body-md font-normal text-app-text data-[state=active]:border-app-gray-900 data-[state=active]:bg-transparent data-[state=active]:text-app-text data-[state=active]:shadow-none";

/** 설명회 장소(JSON 또는 일반 문자열)에서 카드에 보여 줄 한 줄을 고른다 */
function getSeminarLocationLabel(location: string): string {
  try {
    const parsed = JSON.parse(location);
    return parsed.name || parsed.address || location;
  } catch {
    return location;
  }
}

/** 앱 요약 카드: #F5F5F5 배경, radius 8px, 라벨 + 큰 숫자 + 36px 일러스트 */
const SummaryCard = ({ label, count, image }: { label: string; count: number; image: string }) => (
  <div className="flex-1 rounded-lg bg-app-gray-50 p-4">
    <p className="text-body-md font-semibold text-app-text">{label}</p>
    <div className="mt-2 flex items-center justify-between">
      <span className="text-headline-main font-bold text-app-text">{count}</span>
      <img src={image} alt="" className="h-9 w-9 object-contain" />
    </div>
  </div>
);

const ListLoading = () => (
  <div className="flex items-center justify-center py-16">
    <div className="h-6 w-6 animate-spin rounded-full border-b-2 border-app-green2" />
  </div>
);

interface ListEmptyProps {
  message: string;
  actionLabel: string;
  onAction: () => void;
}

const ListEmpty = ({ message, actionLabel, onAction }: ListEmptyProps) => (
  <EmptyState
    image={emptyReservationImage}
    title="예약이 없어요"
    message={message}
    action={
      <Button variant="secondary" onClick={onAction}>
        {actionLabel}
      </Button>
    }
  />
);

const MyReservationsPage = () => {
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const [user, setUser] = useState<any>(null);
  const [reservations, setReservations] = useState<ReservationWithAcademy[]>([]);
  const [seminarApplications, setSeminarApplications] = useState<SeminarApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPastReservations, setShowPastReservations] = useState(false);
  const [cancelDialog, setCancelDialog] = useState<{
    isOpen: boolean;
    type: "seminar" | "reservation" | null;
    id: string | null;
    title: string;
  }>({ isOpen: false, type: null, id: null, title: "" });

  // Detail sheet state
  const [detailSheet, setDetailSheet] = useState<{
    open: boolean;
    type: "reservation" | "seminar";
    data: any;
  }>({ open: false, type: "reservation", data: null });

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
        if (session?.user) {
          setTimeout(() => {
            fetchReservations(session.user.id);
            fetchSeminarApplications(session.user.id);
          }, 0);
        } else {
          setLoading(false);
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchReservations(session.user.id);
        fetchSeminarApplications(session.user.id);
      } else {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchReservations = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("consultation_reservations")
        .select("*")
        .eq("parent_id", userId)
        .order("reservation_date", { ascending: false });

      if (error) throw error;

      if (data && data.length > 0) {
        const academyIds = [...new Set(data.map(r => r.academy_id))];
        const { data: academyData } = await supabase
          .from("academies")
          .select("*")
          .in("id", academyIds);

        const reservationsWithAcademies = data.map(reservation => ({
          ...reservation,
          academy: academyData?.find(a => a.id === reservation.academy_id)
        }));

        setReservations(reservationsWithAcademies);
      } else {
        setReservations([]);
      }
    } catch (error) {
      console.error("Error fetching reservations:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSeminarApplications = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("seminar_applications")
        .select(`
          *,
          seminar:seminars (
            id,
            title,
            date,
            location,
            status,
            confirmation_mode,
            academy:academies (
              name
            )
          )
        `)
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setSeminarApplications((data as any) || []);
    } catch (error) {
      console.error("Error fetching seminar applications:", error);
    }
  };

  const cancelReservation = async (reservationId: string) => {
    try {
      const { error } = await supabase
        .from("consultation_reservations")
        .update({ status: "cancelled" })
        .eq("id", reservationId);

      if (error) throw error;

      setReservations(prev => prev.map(r =>
        r.id === reservationId ? { ...r, status: "cancelled" } : r
      ));
      toast.success("방문 상담 예약이 취소되었습니다");
      setDetailSheet({ open: false, type: "reservation", data: null });
    } catch (error) {
      console.error("Error canceling reservation:", error);
      toast.error("예약 취소에 실패했습니다");
    }
  };

  const cancelSeminarApplication = async (applicationId: string) => {
    try {
      const { error } = await supabase
        .from("seminar_applications")
        .delete()
        .eq("id", applicationId);

      if (error) throw error;

      setSeminarApplications(prev => prev.filter(a => a.id !== applicationId));
      toast.success("설명회 신청이 취소되었습니다");
      setDetailSheet({ open: false, type: "seminar", data: null });
    } catch (error) {
      console.error("Error canceling seminar application:", error);
      toast.error("설명회 신청 취소에 실패했습니다");
    }
  };

  const handleCancelConfirm = () => {
    if (cancelDialog.type === "seminar" && cancelDialog.id) {
      cancelSeminarApplication(cancelDialog.id);
    } else if (cancelDialog.type === "reservation" && cancelDialog.id) {
      cancelReservation(cancelDialog.id);
    }
    setCancelDialog({ isOpen: false, type: null, id: null, title: "" });
  };

  const openCancelDialog = (type: "seminar" | "reservation", id: string, title: string) => {
    setCancelDialog({ isOpen: true, type, id, title });
  };

  const openReservationDetail = (reservation: ReservationWithAcademy) => {
    setDetailSheet({
      open: true,
      type: "reservation",
      data: {
        id: reservation.id,
        studentName: reservation.student_name,
        studentGrade: reservation.student_grade,
        message: reservation.message,
        academyName: reservation.academy?.name,
        academyAddress: reservation.academy?.address,
        reservationDate: reservation.reservation_date,
        reservationTime: reservation.reservation_time,
        status: reservation.status,
      }
    });
  };

  const openSeminarDetail = (app: SeminarApplication) => {
    // Determine display status based on confirmation_mode and application status
    const appStatus = (app as any).status || 'confirmed';
    let seminarDisplayStatus = "confirmed";
    if (appStatus === 'pending') {
      seminarDisplayStatus = "pending";
    } else if (appStatus === 'confirmed') {
      seminarDisplayStatus = "confirmed";
    }

    setDetailSheet({
      open: true,
      type: "seminar",
      data: {
        id: app.id,
        studentName: app.student_name,
        studentGrade: app.student_grade,
        message: app.message,
        seminarTitle: app.seminar?.title,
        seminarDate: app.seminar?.date,
        seminarTime: app.seminar?.time || null,
        seminarLocation: app.seminar?.location,
        seminarAcademyName: app.seminar?.academy?.name,
        attendeeCount: app.attendee_count,
        seminarStatus: seminarDisplayStatus,
      }
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <ReservationStatusChip tone="waiting">대기중</ReservationStatusChip>;
      case "confirmed":
        return <ReservationStatusChip tone="confirmed">확정</ReservationStatusChip>;
      case "completed":
        return <ReservationStatusChip tone="done">완료</ReservationStatusChip>;
      case "cancelled":
        return <ReservationStatusChip tone="cancelled">취소됨</ReservationStatusChip>;
      default:
        return <ReservationStatusChip tone="done">{status}</ReservationStatusChip>;
    }
  };

  const formatReservationDate = (dateString: string, timeString: string) => {
    const date = new Date(dateString);
    const dayNames = ["일", "월", "화", "수", "목", "금", "토"];
    const dayName = dayNames[date.getDay()];
    return `${date.getMonth() + 1}월 ${date.getDate()}일(${dayName}) ${timeString}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatSeminarDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const dayNames = ["일", "월", "화", "수", "목", "금", "토"];
    const dayName = dayNames[date.getDay()];
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const timeStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    return `${date.getMonth() + 1}월 ${date.getDate()}일(${dayName}) ${timeStr}`;
  };

  // Check if seminar date has passed (auto-close)
  const isSeminarExpired = (dateString: string) => {
    const seminarDate = new Date(dateString);
    seminarDate.setHours(23, 59, 59, 999); // End of the seminar day
    return seminarDate < new Date();
  };

  // Check if reservation date has passed
  const isReservationExpired = (dateString: string) => {
    const reservationDate = new Date(dateString);
    reservationDate.setHours(23, 59, 59, 999);
    return reservationDate < new Date();
  };

  // Get effective status considering expiration
  const getEffectiveSeminarStatus = (seminar?: SeminarApplication["seminar"]) => {
    if (!seminar) return "closed";
    if (isSeminarExpired(seminar.date)) return "closed";
    return seminar.status;
  };

  // Filter out past reservations and sort by date (earliest first)
  const upcomingReservations = reservations
    .filter(r => !isReservationExpired(r.reservation_date))
    .sort((a, b) => new Date(a.reservation_date).getTime() - new Date(b.reservation_date).getTime());

  // Past reservations
  const pastReservations = reservations
    .filter(r => isReservationExpired(r.reservation_date))
    .sort((a, b) => new Date(b.reservation_date).getTime() - new Date(a.reservation_date).getTime());

  // Filter out past seminars and sort by date (earliest first)
  const upcomingSeminarApplications = seminarApplications
    .filter(app => app.seminar && !isSeminarExpired(app.seminar.date))
    .sort((a, b) => {
      const dateA = a.seminar?.date ? new Date(a.seminar.date).getTime() : 0;
      const dateB = b.seminar?.date ? new Date(b.seminar.date).getTime() : 0;
      return dateA - dateB;
    });

  // Past seminars
  const pastSeminarApplications = seminarApplications
    .filter(app => app.seminar && isSeminarExpired(app.seminar.date))
    .sort((a, b) => {
      const dateA = a.seminar?.date ? new Date(a.seminar.date).getTime() : 0;
      const dateB = b.seminar?.date ? new Date(b.seminar.date).getTime() : 0;
      return dateB - dateA;
    });

  const filteredReservations = upcomingReservations;
  const filteredSeminarApplications = upcomingSeminarApplications;

  const hasPastItems = pastReservations.length > 0 || pastSeminarApplications.length > 0;

  if (!user) {
    return (
      <div className="min-h-screen bg-app-shell pb-28">
        <AppHeader title="내 예약" />
        <main className="max-w-lg mx-auto">
          <EmptyState
            message="로그인이 필요합니다"
            action={
              <Button
                onClick={() => {
                  const redirect = window.location.pathname + window.location.search;
                  navigate(`/auth?redirect=${encodeURIComponent(redirect)}`);
                }}
              >
                로그인하기
              </Button>
            }
          />
        </main>
        <BottomNavigation />
      </div>
    );
  }

  const pastChip = <ReservationStatusChip tone="done">지난 예약</ReservationStatusChip>;

  const seminarStatusChip = (app: SeminarApplication): ReactNode =>
    (app as any).status === 'pending' ? (
      <ReservationStatusChip tone="waiting">대기중</ReservationStatusChip>
    ) : (
      <ReservationStatusChip tone="confirmed">확정</ReservationStatusChip>
    );

  const seminarAddress = (app: SeminarApplication) =>
    app.seminar?.location ? getSeminarLocationLabel(app.seminar.location) : null;

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      {/* Header */}
      <AppHeader title="내 예약" />

      {/* Main Content */}
      <main className="max-w-lg mx-auto">
        {/* Quick Stats */}
        <section className="px-5 pt-4">
          <div className="flex items-center gap-1.5">
            <h2 className="text-title-lg font-semibold text-app-gray-900">예약내역</h2>
            <HelpCircle className="h-4 w-4 text-app-gray-400" aria-hidden />
          </div>
          <div className="mt-3 flex gap-3">
            <SummaryCard
              label="방문 상담"
              count={filteredReservations.filter(r => r.status !== "cancelled").length}
              image={consultationImage}
            />
            <SummaryCard
              label="설명회"
              count={filteredSeminarApplications.length}
              image={orientationImage}
            />
          </div>
        </section>

        <Tabs defaultValue="all" className="mt-9">
          <TabsList className={TAB_LIST_CLASS}>
            <TabsTrigger value="all" className={TAB_TRIGGER_CLASS}>
              전체
            </TabsTrigger>
            <TabsTrigger value="reservations" className={TAB_TRIGGER_CLASS}>
              방문 상담
            </TabsTrigger>
            <TabsTrigger value="seminars" className={TAB_TRIGGER_CLASS}>
              설명회
            </TabsTrigger>
          </TabsList>

          {/* All Tab */}
          <TabsContent value="all" className="mt-0 px-5 pt-5">
            {loading ? (
              <ListLoading />
            ) : filteredReservations.length === 0 && filteredSeminarApplications.length === 0 ? (
              <ListEmpty
                message="탐색 탭에서 원하는 학원을 찾아보세요"
                actionLabel="학원 둘러보기"
                onAction={() => navigate(`${prefix}/explore?tab=academies`)}
              />
            ) : (
              <div className="space-y-3">
                {/* 방문 상담 */}
                {filteredReservations.map((reservation) => (
                  <ReservationCard
                    key={`res-${reservation.id}`}
                    kind="visit"
                    title={reservation.academy?.name || "학원"}
                    subText={`${reservation.student_name} · ${formatStudentGrade(reservation.student_grade) || "학년 미정"}`}
                    timeText={formatReservationDate(reservation.reservation_date, reservation.reservation_time)}
                    address={reservation.academy?.address}
                    status={getStatusBadge(reservation.status)}
                    onClick={() => openReservationDetail(reservation)}
                  />
                ))}

                {/* 설명회 */}
                {filteredSeminarApplications.map((app) => (
                  <ReservationCard
                    key={`sem-${app.id}`}
                    kind="seminar"
                    title={app.seminar?.title || "설명회"}
                    subText={[app.seminar?.academy?.name, app.student_name].filter(Boolean).join(" · ")}
                    timeText={app.seminar?.date ? formatSeminarDateTime(app.seminar.date) : undefined}
                    address={seminarAddress(app)}
                    status={seminarStatusChip(app)}
                    onClick={() => openSeminarDetail(app)}
                  />
                ))}

                {/* Show Past Reservations Button */}
                {hasPastItems && (
                  <button
                    onClick={() => setShowPastReservations(!showPastReservations)}
                    className="flex w-full items-center justify-center gap-1 py-2 text-body-sm font-medium text-app-gray-600"
                  >
                    {showPastReservations ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" />
                        지난 예약 숨기기
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" />
                        지난 예약 보기 ({pastReservations.length + pastSeminarApplications.length})
                      </>
                    )}
                  </button>
                )}

                {/* Past Reservations */}
                {showPastReservations && (
                  <div className="space-y-3 border-t border-app-gray-100 pt-4">
                    <p className="text-body-md font-semibold text-app-text">지난 예약</p>

                    {/* Past 방문 상담 */}
                    {pastReservations.map((reservation) => (
                      <ReservationCard
                        key={`past-res-${reservation.id}`}
                        kind="visit"
                        muted
                        title={reservation.academy?.name || "학원"}
                        subText={`${reservation.student_name} · ${formatStudentGrade(reservation.student_grade) || "학년 미정"}`}
                        timeText={formatReservationDate(reservation.reservation_date, reservation.reservation_time)}
                        status={pastChip}
                        onClick={() => openReservationDetail(reservation)}
                      />
                    ))}

                    {/* Past 설명회 */}
                    {pastSeminarApplications.map((app) => (
                      <ReservationCard
                        key={`past-sem-${app.id}`}
                        kind="seminar"
                        muted
                        title={app.seminar?.title || "설명회"}
                        subText={[app.seminar?.academy?.name, app.student_name].filter(Boolean).join(" · ")}
                        timeText={app.seminar?.date ? formatDate(app.seminar.date) : undefined}
                        status={pastChip}
                        onClick={() => openSeminarDetail(app)}
                      />
                    ))}
                  </div>
                )}

              </div>
            )}
          </TabsContent>

          <TabsContent value="reservations" className="mt-0 px-5 pt-5">
            {loading ? (
              <ListLoading />
            ) : filteredReservations.length === 0 ? (
              <ListEmpty
                message="탐색 탭에서 원하는 학원을 찾아보세요"
                actionLabel="학원 둘러보기"
                onAction={() => navigate(`${prefix}/explore?tab=academies`)}
              />
            ) : (
              <div className="space-y-3">
                {filteredReservations.map((reservation) => (
                  <ReservationCard
                    key={reservation.id}
                    kind="visit"
                    title={reservation.academy?.name || "학원"}
                    subText={`${reservation.student_name} · ${formatStudentGrade(reservation.student_grade) || "학년 미정"}`}
                    timeText={formatReservationDate(reservation.reservation_date, reservation.reservation_time)}
                    address={reservation.academy?.address}
                    note={reservation.message}
                    status={getStatusBadge(reservation.status)}
                    onClick={() => openReservationDetail(reservation)}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="seminars" className="mt-0 px-5 pt-5">
            {loading ? (
              <ListLoading />
            ) : filteredSeminarApplications.length === 0 ? (
              <ListEmpty
                message="탐색 탭에서 원하는 설명회를 찾아보세요"
                actionLabel="설명회 찾아보기"
                onAction={() => navigate(`${prefix}/explore?tab=seminars`)}
              />
            ) : (
              <div className="space-y-3">
                {filteredSeminarApplications.map((app) => (
                  <ReservationCard
                    key={app.id}
                    kind="seminar"
                    title={app.seminar?.title || "설명회"}
                    subText={[
                      app.seminar?.academy?.name,
                      `${app.student_name} · ${app.attendee_count || 1}명`,
                    ].filter(Boolean).join(" · ")}
                    timeText={app.seminar?.date ? formatDate(app.seminar.date) : undefined}
                    address={seminarAddress(app)}
                    status={seminarStatusChip(app)}
                    onClick={() => openSeminarDetail(app)}
                  />
                ))}
              </div>
            )}
          </TabsContent>

        </Tabs>
      </main>

      {/* Reservation Detail Sheet */}
      <ReservationDetailSheet
        open={detailSheet.open}
        onOpenChange={(open) => setDetailSheet(prev => ({ ...prev, open }))}
        type={detailSheet.type}
        data={detailSheet.data}
        canCancel={
          detailSheet.type === "reservation"
            ? detailSheet.data?.status === "pending"
            : true
        }
        onCancel={() => {
          if (detailSheet.data?.id) {
            openCancelDialog(
              detailSheet.type,
              detailSheet.data.id,
              detailSheet.type === "reservation"
                ? detailSheet.data.academyName
                : detailSheet.data.seminarTitle
            );
          }
        }}
      />

      {/* Cancel Confirmation Dialog */}
      <AlertDialog open={cancelDialog.isOpen} onOpenChange={(open) => !open && setCancelDialog({ isOpen: false, type: null, id: null, title: "" })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {cancelDialog.type === "seminar"
                ? "설명회 신청을 취소할까요?"
                : "예약을 취소할까요?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {cancelDialog.type === "seminar"
                ? `"${cancelDialog.title}" 설명회 신청을 취소합니다.`
                : `"${cancelDialog.title}" 방문 상담 예약을 취소합니다.`
              }
              <br />
              취소 후에는 되돌릴 수 없어요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>닫기</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelConfirm}
              className="bg-app-error-bg text-app-error"
            >
              취소하기
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <BottomNavigation />
    </div>
  );
};

export default MyReservationsPage;
