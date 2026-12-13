// 앱 `features/reservation/presentation/my_reservation_page.dart` 의 내 예약 목록 화면.
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { HelpCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppHeader from "@/components/app/AppHeader";
import EmptyState from "@/components/app/EmptyState";
import consultationImage from "@/assets/app/common/colsultant.png";
import seminarImage from "@/assets/app/common/orientation.png";
import reservationEmptyImage from "@/assets/app/home/reservation-no.png";
import { apiErrorMessage } from "@/lib/api/client";
import {
  getReservations,
  isCancelledReservation,
  reservationsQueryKey,
  type ParentReservationItem,
  type ParentReservationSummary,
} from "@/lib/api/reservations";
import { cn } from "@/lib/utils";
import { formatKoreanTime, formatReservationDateLabel, parseLocalDate } from "./format";
import { ErrorRetryView, LoadingView, PageFrame } from "./parts";
import ReservationListCard from "./ReservationListCard";

const LOAD_ERROR_MESSAGE = "예약 내역을 불러오지 못했어요.";
/** 상세 경로에 넣을 id 가 없을 때 쓰는 자리 표시. 상세 화면이 "불러올 수 없어요" 를 보여 준다. */
const MISSING_ID_SEGMENT = "unknown";

type ReservationTab = "all" | "consultation" | "seminar";

const TABS: ReadonlyArray<{ value: ReservationTab; label: string }> = [
  { value: "all", label: "전체" },
  { value: "consultation", label: "방문 상담" },
  { value: "seminar", label: "설명회" },
];

interface ReservationDateGroup {
  dateLabel: string;
  items: ParentReservationItem[];
}

/** 취소된 예약은 요약 숫자에서도 빠지므로 카드도 보여 주지 않는다. 날짜 문구가 같은 것끼리 묶는다. */
function groupByDate(items: ParentReservationItem[], tab: ReservationTab): ReservationDateGroup[] {
  const visible = items.filter((item) => !isCancelledReservation(item) && (tab === "all" || item.kind === tab));
  return visible.reduce<ReservationDateGroup[]>((groups, item) => {
    const date = parseLocalDate(item.scheduledAt);
    const dateLabel = date ? formatReservationDateLabel(date) : "";
    const exists = groups.some((group) => group.dateLabel === dateLabel);
    if (!exists) return [...groups, { dateLabel, items: [item] }];
    return groups.map((group) => (group.dateLabel === dateLabel ? { ...group, items: [...group.items, item] } : group));
  }, []);
}

/** 방문상담: `오후 2:30 예약` / 설명회: `오후 4:00 시작` */
function reservationTimeText(item: ParentReservationItem): string {
  const date = parseLocalDate(item.scheduledAt);
  if (!date) return "";
  return `${formatKoreanTime(date)} ${item.kind === "seminar" ? "시작" : "예약"}`;
}

function reservationDetailPath(item: ParentReservationItem): string {
  const id = item.kind === "consultation" ? item.id : item.applicationId;
  return `/p/my/reservations/${item.kind}/${id ?? MISSING_ID_SEGMENT}`;
}

const StatusCard = ({ label, count, image }: { label: string; count: number; image: string }) => (
  <div className="flex-1 rounded-lg bg-app-gray-50 p-4">
    <p className="text-body-md font-semibold text-app-text">{label}</p>
    <div className="mt-2 flex items-center justify-between">
      <span className="text-headline-main font-bold text-app-text">{count}</span>
      <img src={image} alt="" className="h-9 w-9 object-contain" />
    </div>
  </div>
);

const StatusSection = ({ summary }: { summary: ParentReservationSummary }) => (
  <section className="px-5 pt-4">
    <div className="flex items-center gap-1.5">
      <h2 className="text-title-lg font-semibold text-app-gray-900">예약내역</h2>
      <HelpCircle className="h-4 w-4 text-app-gray-400" aria-hidden />
    </div>
    <div className="mt-3 flex gap-3">
      <StatusCard label="방문 상담" count={summary.consultationCount} image={consultationImage} />
      <StatusCard label="설명회" count={summary.seminarCount} image={seminarImage} />
    </div>
  </section>
);

const TabBar = ({ value, onChange }: { value: ReservationTab; onChange: (tab: ReservationTab) => void }) => (
  <div role="tablist" className="mt-9 flex border-b border-app-gray-100">
    {TABS.map((tab) => (
      <button
        key={tab.value}
        type="button"
        role="tab"
        aria-selected={tab.value === value}
        onClick={() => onChange(tab.value)}
        className={cn(
          "flex-1 border-b-2 py-2.5 text-body-md text-app-text",
          tab.value === value ? "border-app-gray-900" : "border-transparent",
        )}
      >
        {tab.label}
      </button>
    ))}
  </div>
);

const ApiMyReservationPage = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<ReservationTab>("all");
  const reservationsQuery = useQuery({ queryKey: reservationsQueryKey, queryFn: getReservations });

  const renderBody = () => {
    if (reservationsQuery.isPending) return <LoadingView />;
    if (reservationsQuery.isError) {
      return (
        <ErrorRetryView
          message={apiErrorMessage(reservationsQuery.error, LOAD_ERROR_MESSAGE)}
          onRetry={() => void reservationsQuery.refetch()}
        />
      );
    }
    const groups = groupByDate(reservationsQuery.data.items, tab);
    return (
      <>
        <StatusSection summary={reservationsQuery.data.summary} />
        <TabBar value={tab} onChange={setTab} />
        {groups.length === 0 ? (
          <EmptyState
            className="flex-1"
            image={reservationEmptyImage}
            title="예약이 없어요"
            message="탐색 탭에서 원하는 학원을 찾아보세요"
          />
        ) : (
          <div className="px-5 pb-6 pt-5">
            {groups.map((group) => (
              <section key={group.dateLabel} className="pb-6">
                <h3 className="pb-4 text-body-md font-semibold text-app-text">{group.dateLabel}</h3>
                {group.items.map((item, index) => (
                  <div key={`${item.kind}-${item.id ?? item.applicationId ?? index}`} className="pb-3">
                    <ReservationListCard
                      isVisit={item.kind === "consultation"}
                      title={item.title}
                      timeText={reservationTimeText(item)}
                      address={item.address ?? ""}
                      onOpenDetail={() => navigate(reservationDetailPath(item))}
                    />
                  </div>
                ))}
              </section>
            ))}
          </div>
        )}
      </>
    );
  };

  return (
    <PageFrame>
      <AppHeader title="내 예약" />
      {renderBody()}
    </PageFrame>
  );
};

export default ApiMyReservationPage;
