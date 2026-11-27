import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import clockIcon from "@/assets/app/common/clock.png";
import locationIcon from "@/assets/app/common/location.png";

type ReservationStatusTone = "waiting" | "confirmed" | "done" | "cancelled";

const STATUS_TONE_CLASS: Record<ReservationStatusTone, string> = {
  waiting: "bg-app-yellow-bg text-app-yellow",
  confirmed: "bg-app-mint text-app-primary-deep",
  done: "bg-app-gray-50 text-app-gray-700",
  cancelled: "bg-app-error-bg text-app-error",
};

interface ReservationStatusChipProps {
  tone: ReservationStatusTone;
  children: ReactNode;
}

/** 앱 예약 상세의 상태 칩: 높이 24px, radius 12px, 12px Medium. */
export const ReservationStatusChip = ({ tone, children }: ReservationStatusChipProps) => (
  <span
    className={cn(
      "inline-flex h-6 shrink-0 items-center rounded-xl px-2 text-body-sm font-medium",
      STATUS_TONE_CLASS[tone],
    )}
  >
    {children}
  </span>
);

/** 앱 아이콘 PNG 를 마스크로 써서 #A1A3A5 로 칠한다. */
const MaskIcon = ({ src }: { src: string }) => (
  <span
    aria-hidden
    className="mt-px block h-[18px] w-[18px] shrink-0 bg-app-gray-400"
    style={{
      WebkitMaskImage: `url(${src})`,
      maskImage: `url(${src})`,
      WebkitMaskSize: "contain",
      maskSize: "contain",
      WebkitMaskRepeat: "no-repeat",
      maskRepeat: "no-repeat",
      WebkitMaskPosition: "center",
      maskPosition: "center",
    }}
  />
);

const InfoRow = ({ icon, text }: { icon: string; text: string }) => (
  <div className="flex items-start gap-1">
    <MaskIcon src={icon} />
    <span className="min-w-0 flex-1 text-body-sm text-app-text">{text}</span>
  </div>
);

interface ReservationCardProps {
  kind: "visit" | "seminar";
  title: string;
  /** 제목 아래 보조 줄(학생 이름·학년 등) */
  subText?: string;
  timeText?: string;
  address?: string | null;
  /** 요청사항 등 덧붙이는 메모 */
  note?: string | null;
  /** 오른쪽 위 상태 칩 */
  status?: ReactNode;
  /** 지난 예약처럼 흐리게 표시 */
  muted?: boolean;
  onClick: () => void;
}

/**
 * 앱 내 예약 화면의 예약 카드.
 * radius 8px, #ECEEF0 테두리, 옅은 그림자, 종류 태그 → 제목 → 시간·장소 → "예약 내역" 버튼.
 */
const ReservationCard = ({
  kind,
  title,
  subText,
  timeText,
  address,
  note,
  status,
  muted = false,
  onClick,
}: ReservationCardProps) => {
  const isVisit = kind === "visit";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
      className={cn(
        "cursor-pointer rounded-lg border border-app-gray-100 bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]",
        muted && "opacity-60",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex h-[22px] items-center rounded-[20px] border bg-white px-2.5 text-caption-ss font-medium",
            isVisit ? "border-app-green2 text-app-green2" : "border-app-blue text-app-blue",
          )}
        >
          {isVisit ? "방문상담" : "설명회"}
        </span>
        {status}
      </div>
      <h4 className="mt-1 line-clamp-2 text-title-md font-medium text-app-text">{title}</h4>
      {subText && <p className="mt-0.5 text-body-sm text-app-gray-600">{subText}</p>}
      {(timeText || address) && (
        <div className="mt-2 space-y-1.5">
          {timeText && <InfoRow icon={clockIcon} text={timeText} />}
          {address && <InfoRow icon={locationIcon} text={address} />}
        </div>
      )}
      {note && (
        <p className="mt-2 line-clamp-2 rounded bg-app-gray-50 px-2 py-1.5 text-body-sm text-app-gray-600">
          {note}
        </p>
      )}
      <div className="mt-4 flex h-[42px] w-full items-center justify-center rounded bg-app-gray-50 text-body-sm font-medium text-app-gray-600">
        예약 내역
      </div>
    </div>
  );
};

export default ReservationCard;
