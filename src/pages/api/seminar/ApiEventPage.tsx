// 앱 `features/event/presentation/event_page.dart` 의 이벤트 목록 화면.
import { useQuery } from "@tanstack/react-query";
import { Image as ImageIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppHeader from "@/components/app/AppHeader";
import EmptyState from "@/components/app/EmptyState";
import eventEmptyImage from "@/assets/app/home/event-no.png";
import { apiErrorMessage } from "@/lib/api/client";
import { eventListImageUrl, eventsQueryKey, getEvents, type ParentEvent } from "@/lib/api/events";
import { cn } from "@/lib/utils";
import { eventDDay, formatEventDateRange } from "./format";
import { ErrorRetryView, ImageOrPlaceholder, LoadingView, PageFrame } from "./parts";

const URGENT_DDAY_MAX = 3;
const LOAD_ERROR_MESSAGE = "이벤트 정보를 불러오지 못했어요.";

const DDayBadge = ({ dDay }: { dDay: number }) => (
  <span
    className={cn(
      "inline-flex rounded-xl px-3 py-[3px] text-body-sm font-semibold",
      dDay <= URGENT_DDAY_MAX ? "bg-app-error-bg text-app-error" : "bg-app-blue-bg text-[#0EA3DE]",
    )}
  >
    {dDay === 0 ? "D-day" : `D-${dDay}`}
  </span>
);

const thumbnailFallback = (
  <div className="flex h-full w-full items-center justify-center bg-app-gray-100">
    <ImageIcon className="h-7 w-7 text-app-gray-400" strokeWidth={1.5} />
  </div>
);

interface EventListTileProps {
  event: ParentEvent;
  onOpen: () => void;
}

const EventListTile = ({ event, onOpen }: EventListTileProps) => (
  <button type="button" onClick={onOpen} className="flex w-full items-start gap-5 px-5 py-4 text-left">
    <div className="h-[93px] w-[93px] shrink-0 overflow-hidden rounded-[10px]">
      <ImageOrPlaceholder url={eventListImageUrl(event)} placeholder={thumbnailFallback} />
    </div>
    <div className="min-w-0 flex-1">
      <DDayBadge dDay={eventDDay(event.endAt)} />
      <p className="mt-1 truncate text-title-md font-medium text-app-gray-900">{event.title}</p>
      <p className="mt-1 truncate text-body-sm text-app-gray-600">{event.content}</p>
      <p className="text-caption-md text-app-gray-500">{formatEventDateRange(event.startAt, event.endAt)}</p>
    </div>
  </button>
);

const ApiEventPage = () => {
  const navigate = useNavigate();
  const eventsQuery = useQuery({ queryKey: eventsQueryKey, queryFn: getEvents });

  const renderBody = () => {
    if (eventsQuery.isPending) return <LoadingView />;
    if (eventsQuery.isError) {
      return (
        <ErrorRetryView
          message={apiErrorMessage(eventsQuery.error, LOAD_ERROR_MESSAGE)}
          onRetry={() => void eventsQuery.refetch()}
        />
      );
    }
    if (eventsQuery.data.length === 0) {
      return (
        <EmptyState
          className="flex-1"
          image={eventEmptyImage}
          title="이벤트가 없어요"
          message="새로운 소식으로 금방 찾아올게요."
        />
      );
    }
    return (
      <div className="py-6">
        <h2 className="px-5 text-title-lg font-semibold text-app-gray-900">진행 중인 이벤트</h2>
        <ul className="mt-3">
          {eventsQuery.data.map((event, index) => (
            <li key={event.id}>
              {index > 0 && <div className="mx-5 h-px bg-app-gray-100" />}
              <EventListTile event={event} onOpen={() => navigate(`/p/events/${event.id}`)} />
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <PageFrame>
      <AppHeader title="이벤트" />
      {renderBody()}
    </PageFrame>
  );
};

export default ApiEventPage;
