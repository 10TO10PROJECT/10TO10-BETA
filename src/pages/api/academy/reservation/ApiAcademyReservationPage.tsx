// 앱 features/academy/presentation/reservation/academy_reservation_page.dart: 상담 예약 관리 화면.
import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, MoreVertical } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  ACADEMY_CONSULTATION_CONFIRMED,
  ACADEMY_CONSULTATION_PENDING,
  confirmAcademyConsultation,
  fetchAcademyConsultations,
  isConsultationConfirmed,
  isConsultationPending,
  rejectAcademyConsultation,
  type AcademyConsultation,
} from "@/lib/api/academyConsultation";
import {
  ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  AcademyBranchSelectorSection,
  AcademyFilterChip,
  AcademyHeaderIconButton,
  AcademyInlineAsync,
  AcademyLoadingView,
  AcademyPageFrame,
  AcademyPageHeader,
  AcademyPalette,
  acaText,
  useAcademyBranchSelection,
  useAcademyOverlays,
  useRunListAction,
} from "../shared";
import { DayCell, ReservationCard, ReservationMenuButton, WeekArrowButton } from "./reservationParts";
import {
  DAYS_PER_WEEK,
  RESERVATION_SETTING_PATH,
  addDays,
  consultationsKey,
  dateOnly,
  defaultSelectedDate,
  isSameDay,
  pathWithBranch,
  sundayFirstWeekdayLabels,
  weekDaysFrom,
  weekStartOf,
} from "./reservationShared";

/** 구분선 1px 을 포함한 헤더 높이 */
const HEADER_HEIGHT_PX = 49;

/** 상담 예약 진행 상태 (상태 칩). code 가 null 이면 전체 */
interface StatusFilter {
  label: string;
  code: string | null;
}

const STATUS_FILTERS: readonly StatusFilter[] = [
  { label: "전체", code: null },
  { label: "대기", code: ACADEMY_CONSULTATION_PENDING },
  { label: "확정", code: ACADEMY_CONSULTATION_CONFIRMED },
];

const isActive = (reservation: AcademyConsultation): boolean =>
  isConsultationPending(reservation) || isConsultationConfirmed(reservation);

/** 고른 날짜·상태 칩에 맞는 대기·확정 예약 (시간 오름차순) */
function visibleReservations(
  reservations: readonly AcademyConsultation[],
  selectedDate: Date,
  filterCode: string | null,
): AcademyConsultation[] {
  return reservations
    .filter(
      (reservation) =>
        isSameDay(reservation.scheduledAt, selectedDate) &&
        isActive(reservation) &&
        (filterCode === null || reservation.status === filterCode),
    )
    .sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
}

interface WeekCalendarProps {
  weekStart: Date;
  selectedDate: Date;
  reservations: readonly AcademyConsultation[];
  onMoveWeek: (delta: number) => void;
  onSelectDate: (date: Date) => void;
}

/** `2026년 7월` + 주 이동 화살표 + 일~토 한 줄 */
const WeekCalendar = ({ weekStart, selectedDate, reservations, onMoveWeek, onSelectDate }: WeekCalendarProps) => {
  // 상태 칩과 무관하게 대기·확정 예약이 있는 날에 점을 찍는다.
  const reservedDates = new Set(
    reservations.filter(isActive).map((reservation) => dateOnly(reservation.scheduledAt).getTime()),
  );

  return (
    <>
      <div className="mt-5 flex items-center">
        <span className="min-w-0 flex-1" style={acaText(15, 700, AcademyPalette.text)}>
          {selectedDate.getFullYear()}년 {selectedDate.getMonth() + 1}월
        </span>
        <WeekArrowButton label="이전 주" icon={<ChevronLeft size={20} />} onTap={() => onMoveWeek(-1)} />
        <WeekArrowButton label="다음 주" icon={<ChevronRight size={20} />} onTap={() => onMoveWeek(1)} />
      </div>
      <div className="mt-2 flex gap-1">
        {weekDaysFrom(weekStart).map((date) => (
          <div key={date.getTime()} className="min-w-0 flex-1">
            <DayCell
              date={date}
              weekday={sundayFirstWeekdayLabels[date.getDay()]}
              isSelected={isSameDay(date, selectedDate)}
              hasReservation={reservedDates.has(date.getTime())}
              onTap={() => onSelectDate(date)}
            />
          </div>
        ))}
      </div>
    </>
  );
};

const ApiAcademyReservationPage = () => {
  const navigate = useNavigate();
  const branch = useAcademyBranchSelection();
  const { overlays, showAcademyDeleteConfirm } = useAcademyOverlays();
  const runListAction = useRunListAction();

  const [today] = useState(() => dateOnly(new Date()));
  /** 보고 있는 주의 일요일 */
  const [weekStart, setWeekStart] = useState(() => weekStartOf(today));
  const [selectedDate, setSelectedDate] = useState(today);
  const [isBranchDropdownOpen, setIsBranchDropdownOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [filterCode, setFilterCode] = useState<string | null>(null);
  /** 승인·거절 요청 중인 예약 id */
  const [processingIds, setProcessingIds] = useState<ReadonlySet<number>>(new Set());

  // 요청이 끝났을 때 그사이 지점을 바꿨는지 보려고 최신 지점을 기억해 둔다.
  const branchIdRef = useRef(branch.branchId);
  branchIdRef.current = branch.branchId;

  const listQuery = useQuery({
    queryKey: consultationsKey(branch.branchId),
    queryFn: () => fetchAcademyConsultations(branch.branchId),
    enabled: branch.branchReady,
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });
  const reservations = listQuery.data?.reservations ?? [];

  const moveWeek = (delta: number) => {
    const nextWeekStart = addDays(weekStart, DAYS_PER_WEEK * delta);
    setWeekStart(nextWeekStart);
    setSelectedDate(defaultSelectedDate(nextWeekStart, today));
  };

  const closeOverlays = () => {
    setIsBranchDropdownOpen(false);
    setIsMenuOpen(false);
  };

  const openReservationSetting = () => {
    setIsMenuOpen(false);
    navigate(pathWithBranch(RESERVATION_SETTING_PATH, branch.branchId));
  };

  const process = async (reservation: AcademyConsultation, isConfirm: boolean) => {
    if (processingIds.has(reservation.id)) return;
    const selectedBranchId = branch.branchId;
    setProcessingIds((ids) => new Set([...ids, reservation.id]));
    // 새 목록이 올 때까지 버튼을 비활성으로 둔다. 그사이 지점을 바꿨으면 기다리지 않는다.
    await runListAction({
      listQueryKey: consultationsKey(selectedBranchId),
      request: () =>
        isConfirm ? confirmAcademyConsultation(reservation.id) : rejectAcademyConsultation(reservation.id),
      successMessage: isConfirm ? "예약을 승인했어요" : "예약을 거절했어요",
      shouldWaitRefresh: () => selectedBranchId === branchIdRef.current,
    });
    setProcessingIds((ids) => new Set([...ids].filter((id) => id !== reservation.id)));
  };

  const reject = async (reservation: AcademyConsultation) => {
    const confirmed = await showAcademyDeleteConfirm({
      title: "예약을 거절할까요?",
      message: "거절한 예약은 되돌릴 수 없어요.",
      confirmLabel: "거절",
    });
    if (confirmed) await process(reservation, false);
  };

  const renderReservationList = (items: readonly AcademyConsultation[]) => {
    const visible = visibleReservations(items, selectedDate, filterCode);
    if (visible.length === 0) {
      return (
        <p className="py-10 text-center" style={acaText(14, 400, AcademyPalette.textMuted)}>
          예약이 없습니다
        </p>
      );
    }
    return (
      <div className="flex flex-col gap-3">
        {visible.map((reservation) => (
          <ReservationCard
            key={reservation.id}
            reservation={reservation}
            isProcessing={processingIds.has(reservation.id)}
            onConfirm={() => void process(reservation, true)}
            onReject={() => void reject(reservation)}
          />
        ))}
      </div>
    );
  };

  return (
    <AcademyPageFrame onClick={closeOverlays}>
      <div className="sticky top-0 z-40">
        <AcademyPageHeader
          title="상담 예약"
          height={HEADER_HEIGHT_PX}
          trailing={
            // 화면 틀의 "아무 곳이나 눌러 닫기"가 방금 연 메뉴를 다시 닫지 않게 전파를 막는다.
            <span onClick={(event) => event.stopPropagation()}>
              <AcademyHeaderIconButton
                label="더보기"
                icon={<MoreVertical size={22} />}
                onTap={() => {
                  setIsMenuOpen((open) => !open);
                  setIsBranchDropdownOpen(false);
                }}
              />
            </span>
          }
        />
        {isMenuOpen && (
          <div className="absolute right-3 top-12">
            <ReservationMenuButton onTap={openReservationSetting} />
          </div>
        )}
      </div>
      {!branch.branchReady ? (
        <AcademyLoadingView />
      ) : (
        <div className="px-5 pb-6 pt-4">
          <AcademyBranchSelectorSection
            selected={branch.selectedBranchLabel}
            branches={branch.branchLabels}
            canSwitch={branch.canSwitchBranch}
            isOpen={isBranchDropdownOpen}
            onToggle={() => {
              setIsBranchDropdownOpen(branch.canSwitchBranch && !isBranchDropdownOpen);
              setIsMenuOpen(false);
            }}
            onSelect={(label) => {
              branch.selectBranchLabel(label);
              setIsBranchDropdownOpen(false);
            }}
          >
            <WeekCalendar
              weekStart={weekStart}
              selectedDate={selectedDate}
              reservations={reservations}
              onMoveWeek={moveWeek}
              onSelectDate={setSelectedDate}
            />
            <div className="my-4 flex flex-wrap gap-2">
              {STATUS_FILTERS.map((filter) => (
                <AcademyFilterChip
                  key={filter.label}
                  label={filter.label}
                  isSelected={filterCode === filter.code}
                  onTap={() => setFilterCode(filter.code)}
                />
              ))}
            </div>
            <AcademyInlineAsync query={listQuery} errorMessage="예약 목록을 불러오지 못했어요.">
              {(list) => renderReservationList(list.reservations)}
            </AcademyInlineAsync>
          </AcademyBranchSelectorSection>
        </div>
      )}
      {overlays}
    </AcademyPageFrame>
  );
};

export default ApiAcademyReservationPage;
