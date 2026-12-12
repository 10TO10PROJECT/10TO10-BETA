// 앱 내 예약 화면의 예약 카드(`_buildReservationCard`): 종류 태그 → 제목 → 시간·장소 → 버튼 두 개.
import clockIcon from "@/assets/app/common/clock.png";
import locationIcon from "@/assets/app/common/location.png";
import { cn } from "@/lib/utils";

/** 앱 아이콘 PNG 를 마스크로 써서 gray400 으로 칠한다. */
const MaskIcon = ({ src }: { src: string }) => (
  <span
    aria-hidden
    className="block h-[18px] w-[18px] shrink-0 bg-app-gray-400"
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

const CARD_BUTTON_CLASS =
  "h-[42px] flex-1 rounded bg-app-gray-50 text-body-sm font-medium text-app-gray-600 disabled:cursor-default";

interface ReservationListCardProps {
  isVisit: boolean;
  title: string;
  timeText: string;
  address: string;
  onOpenDetail: () => void;
}

const ReservationListCard = ({ isVisit, title, timeText, address, onOpenDetail }: ReservationListCardProps) => (
  <div className="rounded-lg border border-app-gray-100 bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
    <span
      className={cn(
        "inline-flex h-[22px] items-center rounded-[20px] border bg-white px-2.5 text-caption-ss font-medium",
        isVisit ? "border-app-green2 text-app-green2" : "border-app-blue text-app-blue",
      )}
    >
      {isVisit ? "방문상담" : "설명회"}
    </span>
    <h4 className="mt-1 text-title-md font-medium text-app-text">{title}</h4>
    <div className="mt-2 space-y-1.5">
      <InfoRow icon={clockIcon} text={timeText} />
      <InfoRow icon={locationIcon} text={address} />
    </div>
    <div className="mt-4 flex gap-[9px]">
      <button type="button" onClick={onOpenDetail} className={CARD_BUTTON_CLASS}>
        예약 내역
      </button>
      {/* 앱에서도 동작이 연결되지 않은 버튼이다(눌러도 반응 없음). */}
      <button type="button" disabled className={CARD_BUTTON_CLASS}>
        {isVisit ? "학원 정보" : "설명회 정보"}
      </button>
    </div>
  </div>
);

export default ReservationListCard;
