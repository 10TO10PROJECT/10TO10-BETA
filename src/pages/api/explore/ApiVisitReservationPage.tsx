// 학원 상세 → 방문 상담 예약 (앱 visit_consultation_reservation_page.dart).
// 앱은 날짜·시간 화면과 학생 정보 화면 두 개지만, 웹은 한 경로 안에서 두 단계로 처리한다.
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import AppHeader from "@/components/app/AppHeader";
import { apiErrorMessage } from "@/lib/api/client";
import { exploreKeys, getConsultationSlots, type ConsultationAvailableDate } from "@/lib/api/explore";
import { cn } from "@/lib/utils";
import { APP_QUERY_OPTIONS, ErrorRetryView, LoadingView, formatApiDate, formatApiMonth } from "./common";
import { parseRouteId, readAcademyRouteState } from "./routes";
import VisitStudentInfoStep, { ReservationBottomBar } from "./VisitStudentInfoStep";

const PAGE_TITLE = "방문 상담 예약";
const SUNDAY_FIRST_WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;
const DAYS_PER_WEEK = 7;
const NOON_HOUR = 12;

const startOfDay = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const startOfMonth = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), 1);
const addMonths = (month: Date, delta: number): Date => new Date(month.getFullYear(), month.getMonth() + delta, 1);
const isSameDay = (a: Date, b: Date): boolean => startOfDay(a).getTime() === startOfDay(b).getTime();

const slotsOn = (dates: ConsultationAvailableDate[], day: Date): string[] =>
  dates.find((entry) => entry.date === formatApiDate(day))?.slots ?? [];

/** `14:00` 의 시. 읽지 못하면 null. */
function slotHour(slot: string): number | null {
  const hour = Number.parseInt(slot.split(":")[0] ?? "", 10);
  return Number.isNaN(hour) ? null : hour;
}

interface CalendarCell {
  key: string;
  label: number;
  /** 이번 달 날짜. 앞뒤 달의 날짜 칸이면 null. */
  date: Date | null;
}

/** 일요일부터 시작하는 달력 칸. 앞뒤 빈칸은 이전·다음 달 날짜로 채운다. */
function calendarCells(month: Date): CalendarCell[] {
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const leading = month.getDay();
  const previousMonthDays = new Date(month.getFullYear(), month.getMonth(), 0).getDate();
  const total = Math.ceil((leading + daysInMonth) / DAYS_PER_WEEK) * DAYS_PER_WEEK;
  return Array.from({ length: total }, (_, index): CalendarCell => {
    if (index < leading) return { key: `p${index}`, label: previousMonthDays - leading + index + 1, date: null };
    const dayOfMonth = index - leading + 1;
    if (dayOfMonth > daysInMonth) return { key: `n${index}`, label: dayOfMonth - daysInMonth, date: null };
    return { key: `d${dayOfMonth}`, label: dayOfMonth, date: new Date(month.getFullYear(), month.getMonth(), dayOfMonth) };
  });
}

interface MonthHeaderProps {
  month: Date;
  canGoPrevious: boolean;
  onMove: (delta: number) => void;
}

const MonthHeader = ({ month, canGoPrevious, onMove }: MonthHeaderProps) => (
  <div className="flex items-center justify-center">
    <button
      type="button"
      aria-label="이전 달"
      disabled={!canGoPrevious}
      onClick={() => onMove(-1)}
      className={cn("flex h-9 w-9 items-center justify-center", canGoPrevious ? "text-app-gray-800" : "text-app-gray-300")}
    >
      <ChevronLeft className="h-7 w-7" />
    </button>
    <span className="text-title-lg font-medium text-app-gray-900">
      {month.getFullYear()}년 {month.getMonth() + 1}월
    </span>
    <button
      type="button"
      aria-label="다음 달"
      onClick={() => onMove(1)}
      className="flex h-9 w-9 items-center justify-center text-app-gray-800"
    >
      <ChevronRight className="h-7 w-7" />
    </button>
  </div>
);

interface CalendarGridProps {
  month: Date;
  availableDates: ConsultationAvailableDate[];
  selectedDate: Date | null;
  onSelect: (date: Date) => void;
}

const CalendarGrid = ({ month, availableDates, selectedDate, onSelect }: CalendarGridProps) => {
  const today = startOfDay(new Date());
  return (
    <div>
      <div className="grid grid-cols-7 text-center text-body-sm text-app-gray-500">
        {SUNDAY_FIRST_WEEKDAYS.map((weekday) => (
          <span key={weekday}>{weekday}</span>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-y-1.5">
        {calendarCells(month).map((cell) => {
          // 오늘 이후이면서 예약 가능한 시간이 있는 날만 고를 수 있다.
          const selectable = cell.date !== null && cell.date >= today && slotsOn(availableDates, cell.date).length > 0;
          const selected = cell.date !== null && selectedDate !== null && isSameDay(cell.date, selectedDate);
          const date = cell.date;
          return (
            <button
              key={cell.key}
              type="button"
              disabled={!selectable || date === null}
              onClick={() => date && onSelect(date)}
              className={cn(
                "mx-auto flex h-9 w-9 items-center justify-center rounded-full text-body-md",
                selected && "bg-app-green2 font-semibold text-white",
                !selected && (selectable ? "text-app-gray-900" : "text-app-gray-300"),
              )}
            >
              {cell.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface TimeSlotsProps {
  label: string;
  slots: string[];
  selectedTime: string | null;
  onSelect: (time: string) => void;
}

const TimeSlots = ({ label, slots, selectedTime, onSelect }: TimeSlotsProps) => (
  <div className="mb-5 last:mb-0">
    <p className="text-body-md text-app-text">{label}</p>
    <div className="mt-2.5 grid grid-cols-4 gap-2">
      {slots.map((slot) => (
        <button
          key={slot}
          type="button"
          aria-pressed={selectedTime === slot}
          onClick={() => onSelect(slot)}
          className={cn(
            "aspect-[2.35] rounded-lg border text-body-sm text-app-gray-900",
            selectedTime === slot ? "border-app-green2 bg-app-mint font-medium" : "border-transparent bg-app-gray-50",
          )}
        >
          {slot}
        </button>
      ))}
    </div>
  </div>
);

interface DateTimeStepProps {
  academyId: number;
  selectedDate: Date | null;
  selectedTime: string | null;
  onSelectDate: (date: Date) => void;
  onSelectTime: (time: string | null) => void;
  onNext: () => void;
}

/** 1단계: 날짜·시간 선택 */
const DateTimeStep = ({ academyId, selectedDate, selectedTime, onSelectDate, onSelectTime, onNext }: DateTimeStepProps) => {
  const currentMonth = startOfMonth(new Date());
  // 학생 정보 단계에서 돌아오면 고른 날짜의 달을 다시 보여 준다.
  const [displayMonth, setDisplayMonth] = useState(() => (selectedDate ? startOfMonth(selectedDate) : currentMonth));
  const monthKey = formatApiMonth(displayMonth);
  const slotsQuery = useQuery({
    queryKey: exploreKeys.consultationSlots(academyId, monthKey),
    queryFn: () => getConsultationSlots(academyId, monthKey),
    ...APP_QUERY_OPTIONS,
  });

  const moveMonth = (delta: number) => {
    const next = addMonths(displayMonth, delta);
    if (next < currentMonth) return;
    setDisplayMonth(next);
    onSelectTime(null);
  };

  if (slotsQuery.isPending) return <LoadingView className="flex-1" />;
  if (slotsQuery.isError) {
    return (
      <div className="flex-1">
        <ErrorRetryView
          message={apiErrorMessage(slotsQuery.error, "상담 가능 시간을 불러오지 못했어요.")}
          onRetry={() => void slotsQuery.refetch()}
        />
      </div>
    );
  }

  const availableDates = slotsQuery.data.availableDates;
  const daySlots = selectedDate ? slotsOn(availableDates, selectedDate) : [];
  const morning = daySlots.filter((slot) => (slotHour(slot) ?? NOON_HOUR) < NOON_HOUR);
  const afternoon = daySlots.filter((slot) => (slotHour(slot) ?? -1) >= NOON_HOUR);

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="px-5 pb-5 pt-3">
          <MonthHeader month={displayMonth} canGoPrevious={displayMonth > currentMonth} onMove={moveMonth} />
          <div className="mt-4">
            <CalendarGrid
              month={displayMonth}
              availableDates={availableDates}
              selectedDate={selectedDate}
              onSelect={onSelectDate}
            />
          </div>
        </div>
        {selectedDate && (
          <div className="border-t border-app-gray-100 px-5 pb-6 pt-5">
            {daySlots.length === 0 && (
              <p className="text-body-md text-app-gray-600">선택한 날짜에 예약 가능한 시간이 없습니다.</p>
            )}
            {morning.length > 0 && (
              <TimeSlots label="오전" slots={morning} selectedTime={selectedTime} onSelect={onSelectTime} />
            )}
            {afternoon.length > 0 && (
              <TimeSlots label="오후" slots={afternoon} selectedTime={selectedTime} onSelect={onSelectTime} />
            )}
          </div>
        )}
      </div>
      <ReservationBottomBar label="다음" disabled={selectedDate === null || selectedTime === null} onClick={onNext} />
    </>
  );
};

type Step = "datetime" | "student";

const VisitReservation = ({ academyId }: { academyId: number }) => {
  const navigate = useNavigate();
  const { announceSubmit } = readAcademyRouteState(useLocation().state);
  const [step, setStep] = useState<Step>("datetime");
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  const selectDate = (date: Date) => {
    setSelectedDate(startOfDay(date));
    setSelectedTime(null);
  };

  const finish = () => {
    // 학원 상세의 하단 버튼에서 열었을 때만 접수 안내를 띄운다(앱과 같다).
    if (announceSubmit) toast("상담 신청이 접수되었습니다.");
    navigate(-1);
  };

  return (
    <div className="min-h-screen bg-app-shell">
      <div className="mx-auto flex h-dvh max-w-lg flex-col bg-white">
        <AppHeader
          title={PAGE_TITLE}
          className="shrink-0"
          onBack={step === "student" ? () => setStep("datetime") : undefined}
        />
        {step === "student" && selectedDate && selectedTime ? (
          <VisitStudentInfoStep
            academyId={academyId}
            selectedDate={selectedDate}
            selectedTime={selectedTime}
            onSubmitted={finish}
          />
        ) : (
          <DateTimeStep
            academyId={academyId}
            selectedDate={selectedDate}
            selectedTime={selectedTime}
            onSelectDate={selectDate}
            onSelectTime={setSelectedTime}
            onNext={() => setStep("student")}
          />
        )}
      </div>
    </div>
  );
};

const ApiVisitReservationPage = () => {
  const academyId = parseRouteId(useParams().id);
  if (academyId === null) {
    return (
      <div className="min-h-screen bg-app-shell">
        <div className="mx-auto min-h-screen max-w-lg bg-white">
          <AppHeader title={PAGE_TITLE} />
          <ErrorRetryView message="상담 가능 시간을 불러오지 못했어요." />
        </div>
      </div>
    );
  }
  return <VisitReservation academyId={academyId} />;
};

export default ApiVisitReservationPage;
