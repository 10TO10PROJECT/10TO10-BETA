// 앱 `features/event/presentation/event_detail_page.dart` 의 이벤트 상세 화면.
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, Image as ImageIcon } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import textLogo from "@/assets/app/common/textlogo-black.png";
import { apiErrorMessage } from "@/lib/api/client";
import { eventBodyParagraphs, eventDetailQueryKey, getEventDetail, type ParentEvent } from "@/lib/api/events";
import { formatEventDateRange } from "./format";
import { ErrorRetryView, ImageOrPlaceholder, LoadingView, PageFrame, parseRouteId } from "./parts";

const LOAD_ERROR_MESSAGE = "이벤트 정보를 불러오지 못했어요.";
const INVALID_EVENT_ID = -1;

const bannerFallback = (
  <div className="flex h-full w-full items-center justify-center bg-app-gray-900">
    <ImageIcon className="h-10 w-10 text-app-gray-400" strokeWidth={1.5} />
  </div>
);

const EventDetailBody = ({ detail }: { detail: ParentEvent }) => (
  <div className="px-6 pb-6 pt-2 text-center">
    <h1 className="text-headline font-bold text-app-gray-900">{detail.title}</h1>
    <p className="mt-2 text-body-md text-app-gray-500">{formatEventDateRange(detail.startAt, detail.endAt)}</p>
    <div className="mt-6 aspect-[335/200] overflow-hidden rounded-2xl">
      <ImageOrPlaceholder url={detail.thumbnailUrl} placeholder={bannerFallback} />
    </div>
    <div className="mt-7">
      {eventBodyParagraphs(detail.content).map((paragraph, index) => (
        <p key={index} className="whitespace-pre-line pb-5 text-[14px] leading-[1.6] text-app-gray-800">
          {paragraph}
        </p>
      ))}
    </div>
  </div>
);

const ApiEventDetailPage = () => {
  const navigate = useNavigate();
  const eventId = parseRouteId(useParams().id);
  const detailQuery = useQuery({
    queryKey: eventDetailQueryKey(eventId ?? INVALID_EVENT_ID),
    queryFn: () => getEventDetail(eventId ?? INVALID_EVENT_ID),
    enabled: eventId !== null,
  });

  const renderBody = () => {
    if (eventId === null) return <ErrorRetryView message={LOAD_ERROR_MESSAGE} />;
    if (detailQuery.isPending) return <LoadingView />;
    if (detailQuery.isError) {
      return (
        <ErrorRetryView
          message={apiErrorMessage(detailQuery.error, LOAD_ERROR_MESSAGE)}
          onRetry={() => void detailQuery.refetch()}
        />
      );
    }
    return <EventDetailBody detail={detailQuery.data} />;
  };

  return (
    <PageFrame className="bg-gradient-to-b from-app-mint to-white">
      <header className="relative flex h-14 shrink-0 items-center justify-center">
        <button
          type="button"
          aria-label="뒤로가기"
          onClick={() => navigate(-1)}
          className="absolute left-1 flex h-11 w-11 items-center justify-center text-app-gray-600"
        >
          <ChevronLeft className="h-7 w-7" strokeWidth={1.75} />
        </button>
        <img src={textLogo} alt="10to10" className="h-[22px] object-contain" />
      </header>
      {renderBody()}
    </PageFrame>
  );
};

export default ApiEventDetailPage;
