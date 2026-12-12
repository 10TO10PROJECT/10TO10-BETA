// 탐색 > 학원 탭의 목록·지도 (앱 _ExploreContentTab 의 학원 부분).
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api/client";
import {
  exploreKeys,
  getExploreAcademies,
  toggleAcademyBookmark,
  type ExploreAcademy,
  type ExploreQuery,
} from "@/lib/api/explore";
import { APP_QUERY_OPTIONS, EmptyMessageText, ErrorRetryView, LoadingView } from "./common";
import { AcademyListTile, AcademyMapCard, type AcademyView } from "./exploreParts";
import { ExploreAcademyMap, type MapAcademy } from "./maps";
import { academyDetailPath, chatConsultationPath, visitReservationPath, type AcademyRouteState } from "./routes";

const EMPTY_ACADEMIES: ExploreAcademy[] = [];
/** 지도 카드가 떠 있는 하단 탭(72px + 아래 여백 24px) 위로 10px 띄운다. */
const MAP_CARD_POSITION = "absolute inset-x-2 bottom-[calc(env(safe-area-inset-bottom)+106px)]";

const routeStateOf = (academy: ExploreAcademy): Partial<AcademyRouteState> => ({
  academyName: academy.name,
  subject: academy.subjectLabel ?? "",
  tags: academy.tags,
  address: academy.address ?? "",
});

function toMapAcademies(academies: ExploreAcademy[]): MapAcademy[] {
  return academies.flatMap((academy) =>
    academy.lat !== null && academy.lng !== null ? [{ id: academy.id, lat: academy.lat, lng: academy.lng }] : [],
  );
}

interface ExploreAcademyContentProps {
  query: ExploreQuery;
  view: AcademyView;
}

const ExploreAcademyContent = ({ query, view }: ExploreAcademyContentProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const queryKey = exploreKeys.academies(query);
  const academiesQuery = useQuery({ queryKey, queryFn: () => getExploreAcademies(query), ...APP_QUERY_OPTIONS });
  const academies = academiesQuery.data ?? EMPTY_ACADEMIES;
  const mapAcademies = useMemo(() => toMapAcademies(academies), [academies]);

  /** 찜 토글 직후 목록을 다시 받기 전까지 보여 줄 찜 상태 (학원 id → 찜 여부) */
  const [bookmarkOverrides, setBookmarkOverrides] = useState<Record<number, boolean>>({});
  /** 지도에서 마커를 눌러 카드로 띄운 학원 */
  const [mapAcademy, setMapAcademy] = useState<ExploreAcademy | null>(null);

  const setBookmarkOverride = (academyId: number, value: boolean | null) =>
    setBookmarkOverrides((previous) => {
      const { [academyId]: _removed, ...rest } = previous;
      return value === null ? rest : { ...rest, [academyId]: value };
    });

  /** 방금 바꾼 값 → 최신 목록의 값 → 넘겨받은 학원의 값 순으로 찜 여부를 본다. */
  const isBookmarked = (academy: ExploreAcademy): boolean => {
    const override = bookmarkOverrides[academy.id];
    if (override !== undefined) return override;
    return (academies.find((item) => item.id === academy.id) ?? academy).isBookmarked;
  };

  /** 하트를 바로 바꾸고, 서버 반영 뒤 목록을 다시 불러온다. 실패하면 원래대로 돌린다. */
  const toggleBookmark = async (academy: ExploreAcademy) => {
    setBookmarkOverride(academy.id, !isBookmarked(academy));
    try {
      await toggleAcademyBookmark(academy.id);
      await queryClient.invalidateQueries({ queryKey });
    } catch (error) {
      toast(apiErrorMessage(error, "찜을 변경하지 못했어요."));
    }
    // 새 목록이 오면(또는 실패하면) 서버 값을 그대로 쓴다.
    setBookmarkOverride(academy.id, null);
  };

  const openDetail = (academy: ExploreAcademy) =>
    navigate(academyDetailPath(academy.id), { state: routeStateOf(academy) });

  if (view === "map") {
    return (
      <div className="relative min-h-0 flex-1">
        <ExploreAcademyMap
          academies={mapAcademies}
          regionKey={`${query.regionId ?? ""}/${query.subRegionId ?? ""}`}
          onSelect={(academyId) => setMapAcademy(academies.find((item) => item.id === academyId) ?? null)}
          onBackgroundClick={() => setMapAcademy(null)}
        />
        {mapAcademy && (
          <div className={MAP_CARD_POSITION}>
            <AcademyMapCard
              academy={mapAcademy}
              isBookmarked={isBookmarked(mapAcademy)}
              onDetail={() => openDetail(mapAcademy)}
              onBookmark={() => void toggleBookmark(mapAcademy)}
              onChat={
                mapAcademy.ctaChatEnabled
                  ? () => navigate(chatConsultationPath(mapAcademy.id), { state: routeStateOf(mapAcademy) })
                  : null
              }
              onVisit={
                mapAcademy.ctaConsultationEnabled
                  ? () => navigate(visitReservationPath(mapAcademy.id), { state: routeStateOf(mapAcademy) })
                  : null
              }
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto pb-28">
      {academiesQuery.isPending && <LoadingView />}
      {academiesQuery.isError && (
        <ErrorRetryView
          message={apiErrorMessage(academiesQuery.error, "학원 목록을 불러오지 못했어요.")}
          onRetry={() => void academiesQuery.refetch()}
        />
      )}
      {academiesQuery.isSuccess && academies.length === 0 && <EmptyMessageText>검색 결과가 없습니다.</EmptyMessageText>}
      {academiesQuery.isSuccess && academies.length > 0 && (
        <ul className="divide-y divide-app-gray-100">
          {academies.map((academy) => (
            <li key={academy.id}>
              <AcademyListTile
                item={academy}
                isBookmarked={isBookmarked(academy)}
                onOpen={() => openDetail(academy)}
                onBookmark={() => void toggleBookmark(academy)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ExploreAcademyContent;
