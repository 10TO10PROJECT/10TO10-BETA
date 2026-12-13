// 앱 `my_reservation_page.dart` 의 ReservationDetailPage: 방문상담 예약·설명회 신청 내역 상세.
// 경로: /p/my/reservations/:type/:id  (type = consultation | seminar, 설명회의 id 는 applicationId)
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import AppHeader from "@/components/app/AppHeader";
import { ReservationStatusChip } from "@/components/app/reservation/ReservationCard";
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
import { apiErrorMessage } from "@/lib/api/client";
import {
  cancelConsultationReservation,
  cancelSeminarReservation,
  getConsultationReservationDetail,
  getSeminarReservationDetail,
  reservationDetailQueryKey,
  reservationsQueryKey,
  type ConsultationReservationDetail,
  type ParentReservationKind,
  type ReservationStudentInfo,
  type SeminarReservationDetail,
} from "@/lib/api/reservations";
import { formatChildGradeLabel } from "@/lib/api/seminarSchemas";
import { logError } from "@/lib/errorLogger";
import { formatReservationSchedule } from "./format";
import { ErrorRetryView, LabelValueRow, LoadingView, PageFrame, parseRouteId } from "./parts";

const HEADER_TITLE = "예약 내역";
const EMPTY_VALUE = "-";
const UNAVAILABLE_MESSAGE = "예약 정보를 불러올 수 없어요.";
const LOAD_ERROR_MESSAGE = "예약 내역을 불러오지 못했어요.";
const CANCEL_ERROR_MESSAGE = "오류가 발생했습니다.";
const INVALID_RESERVATION_ID = -1;

/** 화면에 그릴 값. 방문상담·설명회 상세를 같은 모양으로 맞춘다. */
interface ReservationDetailView {
  title: string;
  status: string;
  scheduleText: string;
  place: string;
  canCancel: boolean;
  organizationTitle: string;
  representativeName: string;
  organizationAddress: string;
  organizationPhone: string;
  organizationEmail: string;
  studentName: string;
  studentGrade: string;
  inquiry: string;
  cancelDoneMessage: string;
}

function studentFields(info: ReservationStudentInfo | null) {
  return {
    studentName: info?.childName ?? EMPTY_VALUE,
    studentGrade: info ? formatChildGradeLabel(info.childGrade) : EMPTY_VALUE,
    inquiry: info?.notes ?? EMPTY_VALUE,
  };
}

function consultationView(detail: ConsultationReservationDetail): ReservationDetailView {
  return {
    title: detail.organization.name,
    status: detail.displayStatus ?? EMPTY_VALUE,
    scheduleText: formatReservationSchedule(detail.scheduledAt),
    place: detail.address ?? detail.organization.address ?? "",
    canCancel: detail.canCancel,
    organizationTitle: "학원 정보",
    representativeName: detail.organization.representativeName ?? EMPTY_VALUE,
    organizationAddress: detail.organization.address ?? detail.address ?? EMPTY_VALUE,
    organizationPhone: detail.organization.phone ?? EMPTY_VALUE,
    organizationEmail: detail.organization.email ?? EMPTY_VALUE,
    ...studentFields(detail.studentInfo),
    cancelDoneMessage: "예약이 취소되었습니다.",
  };
}

function seminarView(detail: SeminarReservationDetail): ReservationDetailView {
  return {
    title: detail.seminar.title,
    status: detail.displayStatus ?? EMPTY_VALUE,
    scheduleText: formatReservationSchedule(detail.seminar.scheduledAt),
    place: detail.seminar.location ?? "",
    canCancel: detail.canCancel,
    organizationTitle: "설명회 정보",
    representativeName: detail.seminar.organizationName ?? EMPTY_VALUE,
    organizationAddress: detail.seminar.location ?? EMPTY_VALUE,
    organizationPhone: detail.seminar.phone ?? EMPTY_VALUE,
    organizationEmail: EMPTY_VALUE,
    ...studentFields(detail.studentInfo),
    cancelDoneMessage: "설명회 신청이 취소되었습니다.",
  };
}

async function fetchDetailView(kind: ParentReservationKind, id: number): Promise<ReservationDetailView> {
  return kind === "consultation"
    ? consultationView(await getConsultationReservationDetail(id))
    : seminarView(await getSeminarReservationDetail(id));
}

function parseKind(value: string | undefined): ParentReservationKind | null {
  return value === "consultation" || value === "seminar" ? value : null;
}

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <LabelValueRow label={label} value={value} labelColorClass="text-app-gray-600" />
);

const SectionCard = ({ title, rows }: { title: string; rows: ReadonlyArray<{ label: string; value: string }> }) => (
  <section className="px-5 pb-3 pt-[30px]">
    <h2 className="text-title-lg font-semibold text-app-gray-900">{title}</h2>
    <div className="mt-3.5 space-y-3">
      {rows.map((row) => (
        <InfoRow key={row.label} label={row.label} value={row.value} />
      ))}
    </div>
  </section>
);

const DetailBody = ({ view, onCancel }: { view: ReservationDetailView; onCancel: () => void }) => {
  const organizationRows = [
    ...(view.representativeName !== EMPTY_VALUE ? [{ label: "대표자", value: view.representativeName }] : []),
    { label: "주소", value: view.organizationAddress },
    { label: "연락처", value: view.organizationPhone },
    ...(view.organizationEmail !== EMPTY_VALUE ? [{ label: "이메일", value: view.organizationEmail }] : []),
  ];
  const studentRows = [
    { label: "학생명", value: view.studentName },
    { label: "학년", value: view.studentGrade },
    { label: "문의사항", value: view.inquiry },
  ];

  return (
    <div className="pb-6">
      <div className="px-5 pb-3 pt-6">
        <div className="flex items-center gap-2">
          <ReservationStatusChip tone="waiting">{view.status}</ReservationStatusChip>
          <h1 className="line-clamp-2 min-w-0 flex-1 text-title-lg font-semibold text-app-gray-900">{view.title}</h1>
        </div>
        <div className="mb-3 mt-2.5 h-px bg-app-gray-100" />
        <div className="space-y-2">
          <InfoRow label="일정" value={view.scheduleText} />
          <InfoRow label="장소" value={view.place} />
        </div>
        {view.canCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="mt-5 h-[46px] w-full rounded-lg bg-app-gray-50 text-body-md font-medium text-app-gray-800"
          >
            예약 취소
          </button>
        )}
      </div>
      <div className="mt-3 h-3 bg-app-gray-100" />
      <SectionCard title={view.organizationTitle} rows={organizationRows} />
      <SectionCard title="학생 정보" rows={studentRows} />
    </div>
  );
};

interface CancelDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const CancelDialog = ({ open, onClose, onConfirm }: CancelDialogProps) => (
  <AlertDialog open={open} onOpenChange={(next) => !next && onClose()}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>예약을 취소할까요?</AlertDialogTitle>
        <AlertDialogDescription>취소 후에는 되돌릴 수 없어요.</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>닫기</AlertDialogCancel>
        <AlertDialogAction className="bg-app-error-bg text-app-error" onClick={onConfirm}>
          취소하기
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

const ApiReservationDetailPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const params = useParams();
  const kind = parseKind(params.type);
  const id = parseRouteId(params.id);
  const valid = kind !== null && id !== null;
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const detailQuery = useQuery({
    queryKey: reservationDetailQueryKey(kind ?? "consultation", id ?? INVALID_RESERVATION_ID),
    queryFn: () => fetchDetailView(kind ?? "consultation", id ?? INVALID_RESERVATION_ID),
    enabled: valid,
  });

  /** 취소 후 목록을 새로 고치고 화면을 닫는다. */
  const cancelReservation = async (doneMessage: string) => {
    if (kind === null || id === null || cancelling) return;
    setCancelling(true);
    try {
      await (kind === "consultation" ? cancelConsultationReservation(id) : cancelSeminarReservation(id));
      void queryClient.invalidateQueries({ queryKey: reservationsQueryKey });
      toast(doneMessage);
      navigate(-1);
    } catch (error) {
      logError("ApiReservationDetailPage.cancel", error);
      toast(apiErrorMessage(error, CANCEL_ERROR_MESSAGE));
    } finally {
      setCancelling(false);
    }
  };

  const renderBody = () => {
    if (!valid) return <ErrorRetryView message={UNAVAILABLE_MESSAGE} />;
    if (detailQuery.isPending) return <LoadingView />;
    if (detailQuery.isError) {
      return (
        <ErrorRetryView
          message={apiErrorMessage(detailQuery.error, LOAD_ERROR_MESSAGE)}
          onRetry={() => void detailQuery.refetch()}
        />
      );
    }
    const view = detailQuery.data;
    return (
      <>
        <DetailBody view={view} onCancel={() => setCancelDialogOpen(true)} />
        <CancelDialog
          open={cancelDialogOpen}
          onClose={() => setCancelDialogOpen(false)}
          onConfirm={() => void cancelReservation(view.cancelDoneMessage)}
        />
      </>
    );
  };

  return (
    <PageFrame>
      <AppHeader title={HEADER_TITLE} />
      {renderBody()}
    </PageFrame>
  );
};

export default ApiReservationDetailPage;
