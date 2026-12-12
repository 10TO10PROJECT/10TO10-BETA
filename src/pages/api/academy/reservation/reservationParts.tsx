// 앱 academy_reservation_page.dart 의 화면 전용 위젯(_WeekArrowButton · _ReservationMenuButton · _DayCell · _ReservationCard 등).
import type { ReactNode } from "react";
import { isConsultationPending, type AcademyConsultation } from "@/lib/api/academyConsultation";
import { childGradeFromApiValue } from "@/lib/api/users";
import { cn } from "@/lib/utils";
import { AcademyPalette, AcademyStatusPill, AppColors, acaText } from "../shared";
import { formatKoreanTime } from "./reservationShared";

/** 앱 AppColors.yellow (yellow50) */
const WAITING_TEXT_COLOR = "#F4BE37";
/** 앱 AppPalette.coral80 */
const REJECT_BUTTON_BACKGROUND = "#FFF0EC";
const NOTES_LINE_HEIGHT = 1.45;
const CARD_BUTTON_FONT_SIZE = 13.5;

interface WeekArrowButtonProps {
  label: string;
  icon: ReactNode;
  onTap: () => void;
}

/** 주 이동 화살표 (32px 터치 영역) */
export const WeekArrowButton = ({ label, icon, onTap }: WeekArrowButtonProps) => (
  <button
    type="button"
    aria-label={label}
    onClick={onTap}
    className="flex h-8 w-8 shrink-0 items-center justify-center text-app-gray-600"
  >
    {icon}
  </button>
);

/** 헤더 더보기 메뉴의 `예약 시간 설정` 버튼 */
export const ReservationMenuButton = ({ onTap }: { onTap: () => void }) => (
  <button
    type="button"
    onClick={(event) => {
      event.stopPropagation();
      onTap();
    }}
    className="rounded-lg bg-white px-[18px] py-3 text-body-md font-medium text-app-gray-900 shadow-[0_3px_10px_rgba(0,0,0,0.2)]"
  >
    예약 시간 설정
  </button>
);

interface DayCellProps {
  date: Date;
  weekday: string;
  isSelected: boolean;
  hasReservation: boolean;
  onTap: () => void;
}

/** 주간 달력 한 칸 (날짜 · 요일 · 예약 점) */
export const DayCell = ({ date, weekday, isSelected, hasReservation, onTap }: DayCellProps) => (
  <button
    type="button"
    aria-pressed={isSelected}
    onClick={onTap}
    className={cn("flex w-full flex-col items-center rounded-xl py-2 text-app-gray-900", isSelected && "bg-app-mint")}
  >
    <span className="text-body-md font-semibold">{date.getDate()}</span>
    <span className="text-body-sm">{weekday}</span>
    {/* 점이 없어도 같은 높이를 차지해 칸 높이를 맞춘다. */}
    <span className={cn("mt-0.5 h-1 w-1 rounded-full", hasReservation && "bg-app-green2")} />
  </button>
);

const StatusBadge = ({ isWaiting }: { isWaiting: boolean }) => (
  <AcademyStatusPill
    label={isWaiting ? "대기" : "확정"}
    background={isWaiting ? AcademyPalette.waitingBadgeBg : AppColors.mint}
    textStyle={acaText(11, 600, isWaiting ? WAITING_TEXT_COLOR : AppColors.green2)}
  />
);

const GradeBadge = ({ label }: { label: string }) => (
  <span className="inline-flex h-[22px] items-center justify-center rounded-full border border-app-gray-200 bg-white px-2">
    <span style={acaText(11, 500, AcademyPalette.textSub)}>{label}</span>
  </span>
);

interface CardButtonProps {
  label: string;
  background: string;
  /** 없으면 비활성(반투명)으로 보인다. */
  onTap?: () => void;
}

const CardButton = ({ label, background, onTap }: CardButtonProps) => (
  <button
    type="button"
    disabled={!onTap}
    onClick={onTap}
    className={cn("flex h-10 w-full items-center justify-center rounded border border-app-gray-300", !onTap && "opacity-50")}
    style={{ backgroundColor: background }}
  >
    <span style={acaText(CARD_BUTTON_FONT_SIZE, 600, AppColors.gray800)}>{label}</span>
  </button>
);

interface ReservationCardProps {
  reservation: AcademyConsultation;
  /** 승인·거절 요청 중이면 버튼을 막는다. */
  isProcessing: boolean;
  onConfirm: () => void;
  onReject: () => void;
}

/** 예약 카드: 상태·학년 배지, 보호자·학생 이름, 시간, 메모, (대기일 때) 승인·거절 버튼 */
export const ReservationCard = ({ reservation, isProcessing, onConfirm, onReject }: ReservationCardProps) => {
  const isWaiting = isConsultationPending(reservation);
  const grade = reservation.studentGrade;
  const gradeLabel = childGradeFromApiValue(grade)?.label ?? grade;

  return (
    <div className="w-full rounded-xl border border-app-gray-100 bg-white p-4">
      <div className="flex items-center gap-1.5">
        <StatusBadge isWaiting={isWaiting} />
        {gradeLabel !== "" && <GradeBadge label={gradeLabel} />}
      </div>
      <p className="mt-2.5" style={acaText(15, 700, AcademyPalette.text)}>
        {reservation.guardianName} · {reservation.studentName} 학생
      </p>
      <p className="mt-1" style={acaText(13, 500, AcademyPalette.text)}>
        {formatKoreanTime(reservation.scheduledAt)}
      </p>
      {reservation.notes !== "" && (
        <p
          className="mt-2 whitespace-pre-wrap break-words"
          style={acaText(13, 400, AcademyPalette.textSub, { height: NOTES_LINE_HEIGHT })}
        >
          {reservation.notes}
        </p>
      )}
      {/* 앱과 같이 버튼이 없어도 아래 14px 간격은 남긴다. */}
      <div className="mt-3.5 flex gap-2">
        {isWaiting && (
          <>
            <div className="min-w-0 flex-1">
              <CardButton label="승인" background={AppColors.mint} onTap={isProcessing ? undefined : onConfirm} />
            </div>
            <div className="min-w-0 flex-1">
              <CardButton label="거절" background={REJECT_BUTTON_BACKGROUND} onTap={isProcessing ? undefined : onReject} />
            </div>
          </>
        )}
      </div>
    </div>
  );
};
