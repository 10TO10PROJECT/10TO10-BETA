import type { ReactNode } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Map, Copy } from "lucide-react";
import { toast } from "sonner";
import { formatStudentGrade } from "@/lib/formatStudentGrade";
import { ReservationStatusChip } from "@/components/app/reservation/ReservationCard";

interface ReservationDetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: "reservation" | "seminar";
  data: {
    // Common
    id: string;
    studentName: string;
    studentGrade?: string | null;
    message?: string | null;
    // Reservation specific
    academyName?: string;
    academyAddress?: string | null;
    reservationDate?: string;
    reservationTime?: string;
    status?: string;
    // Seminar specific
    seminarTitle?: string;
    seminarDate?: string;
    seminarTime?: string;
    seminarLocation?: string | null;
    seminarAcademyName?: string;
    seminarAcademyAddress?: string | null;
    attendeeCount?: number | null;
    seminarStatus?: string;
  } | null;
  onCancel?: () => void;
  canCancel?: boolean;
}

/** 앱 LabelValueRow: 64px 폭 라벨(#6F7173) + 값(#1A1A1A) */
const InfoRow = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-start text-body-md">
    <dt className="w-16 shrink-0 text-app-gray-600">{label}</dt>
    <dd className="min-w-0 flex-1 whitespace-pre-wrap break-words text-app-gray-900">{children}</dd>
  </div>
);

const SectionCard = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="px-5 pb-3 pt-[30px]">
    <h3 className="text-title-lg font-semibold text-app-gray-900">{title}</h3>
    <dl className="mt-3.5 space-y-3">{children}</dl>
  </section>
);

const ADDRESS_ACTION_CLASS =
  "flex h-[42px] flex-1 items-center justify-center gap-1.5 rounded bg-app-gray-50 text-body-sm font-medium text-app-gray-600";

interface AddressActionsProps {
  onCopy: () => void;
  onOpenMap: () => void;
}

const AddressActions = ({ onCopy, onOpenMap }: AddressActionsProps) => (
  <div className="mt-3 flex gap-[9px]">
    <button type="button" className={ADDRESS_ACTION_CLASS} onClick={onCopy}>
      <Copy className="h-3.5 w-3.5" />
      주소 복사
    </button>
    <button type="button" className={ADDRESS_ACTION_CLASS} onClick={onOpenMap}>
      <Map className="h-3.5 w-3.5" />
      지도로 보기
    </button>
  </div>
);

const ReservationDetailSheet = ({
  open,
  onOpenChange,
  type,
  data,
  onCancel,
  canCancel = false
}: ReservationDetailSheetProps) => {
  if (!data) return null;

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
      case "recruiting":
        return <ReservationStatusChip tone="confirmed">모집중</ReservationStatusChip>;
      case "closed":
        return <ReservationStatusChip tone="done">마감</ReservationStatusChip>;
      default:
        return <ReservationStatusChip tone="done">{status}</ReservationStatusChip>;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const dayNames = ["일", "월", "화", "수", "목", "금", "토"];
    const dayName = dayNames[date.getDay()];
    return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일(${dayName})`;
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const hours = date.getHours();
    const minutes = date.getMinutes();
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("주소가 복사되었습니다");
    } catch (err) {
      toast.error("복사에 실패했습니다");
    }
  };

  // Parse location JSON (same format as detail page)
  const parseLocation = (location: string | null | undefined) => {
    if (!location) return { name: null, address: null };
    try {
      const parsed = JSON.parse(location);
      return { name: parsed.name || null, address: parsed.address || null };
    } catch {
      // Legacy format: "name | address"
      const parts = location.split(" | ");
      return { name: parts[0] || null, address: parts[1] || null };
    }
  };

  const locationParts = parseLocation(data.seminarLocation);
  const isReservation = type === "reservation";
  const hasSeminarLocation = !isReservation && !!(locationParts.name || locationParts.address);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="rounded-t-[20px] max-h-[80vh] flex flex-col gap-0 p-0 overflow-hidden bg-white sm:max-w-md sm:mx-auto"
      >
        <SheetHeader className="flex-shrink-0 space-y-0 border-b border-app-gray-100 px-5 py-4">
          <SheetTitle className="text-center text-title-md font-medium text-app-gray-900">
            {isReservation ? "방문 상담 예약 내역" : "설명회 예약 내역"}
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 min-h-0 overflow-y-auto pb-6">
          <div className="px-5 pb-3 pt-6">
            {/* 상태 + 제목 */}
            <div className="flex items-center gap-2">
              {isReservation && data.status && getStatusBadge(data.status)}
              {!isReservation && data.seminarStatus && getStatusBadge(data.seminarStatus)}
              <h3 className="min-w-0 flex-1 line-clamp-2 text-title-lg font-semibold text-app-gray-900">
                {isReservation ? data.academyName : data.seminarTitle}
              </h3>
            </div>
            <div className="mt-2.5 h-px bg-app-gray-100" />

            {/* 일정 · 장소 */}
            <dl className="mt-3 space-y-2">
              {isReservation && data.reservationDate && (
                <>
                  <InfoRow label="일정">
                    {formatDate(data.reservationDate)}
                    {data.reservationTime && ` ${data.reservationTime}`}
                  </InfoRow>
                  {data.academyAddress && <InfoRow label="장소">{data.academyAddress}</InfoRow>}
                </>
              )}

              {!isReservation && data.seminarDate && (
                <InfoRow label="일정">
                  {formatDate(data.seminarDate)} {formatTime(data.seminarDate)}
                </InfoRow>
              )}

              {hasSeminarLocation && (
                <InfoRow label="장소">
                  {locationParts.name && <span className="block">{locationParts.name}</span>}
                  {locationParts.address && (
                    <span className={locationParts.name ? "block text-body-sm text-app-gray-600" : "block"}>
                      {locationParts.address}
                    </span>
                  )}
                </InfoRow>
              )}
            </dl>

            {isReservation && data.reservationDate && data.academyAddress && (
              <AddressActions
                onCopy={() => copyToClipboard(data.academyAddress || "")}
                onOpenMap={() => {
                  const encodedAddress = encodeURIComponent(data.academyAddress || "");
                  window.open(`https://map.naver.com/v5/search/${encodedAddress}`, "_blank");
                }}
              />
            )}

            {hasSeminarLocation && (
              <AddressActions
                onCopy={() => copyToClipboard(locationParts.address || locationParts.name || "")}
                onOpenMap={() => {
                  const encodedLocation = encodeURIComponent(locationParts.address || locationParts.name || "");
                  window.open(`https://map.naver.com/v5/search/${encodedLocation}`, "_blank");
                }}
              />
            )}

            {/* Cancel Button */}
            {canCancel && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="mt-5 flex h-[46px] w-full items-center justify-center rounded-lg bg-app-gray-50 text-body-md font-medium text-app-gray-800"
              >
                {isReservation ? "예약 취소" : "신청 취소"}
              </button>
            )}
          </div>

          <div className="mt-3 h-3 bg-app-gray-100" />

          {/* 설명회 주최 정보 */}
          {!isReservation && data.seminarAcademyName && (
            <SectionCard title="설명회 정보">
              <InfoRow label="주최">{data.seminarAcademyName}</InfoRow>
            </SectionCard>
          )}

          {/* Student Info */}
          <SectionCard title="학생 정보">
            <InfoRow label="학생명">{data.studentName}</InfoRow>
            {data.studentGrade && (
              <InfoRow label="학년">{formatStudentGrade(data.studentGrade)}</InfoRow>
            )}
            {!isReservation && data.attendeeCount && (
              <InfoRow label="참석 인원">{data.attendeeCount}명</InfoRow>
            )}
            {data.message && (
              <InfoRow label={isReservation ? "요청사항" : "문의사항"}>{data.message}</InfoRow>
            )}
          </SectionCard>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default ReservationDetailSheet;
