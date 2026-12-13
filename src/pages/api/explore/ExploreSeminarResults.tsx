// 탐색 > 설명회 탭의 결과 목록 (앱 research_seminar_results.dart 의 ResearchSeminarResults).
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import SeminarCatalogTile from "@/components/app/home/SeminarCatalogTile";
import { apiErrorMessage } from "@/lib/api/client";
import { getExploreSeminars } from "@/lib/api/explore";
import { useApiRegion } from "@/lib/api/region";
import { logError } from "@/lib/errorLogger";
import type { SeminarCatalogItem } from "@/lib/researchFeed/types";

interface ExploreSeminarResultsProps {
  keyword: string | null;
  subject: string | null;
  grade: string | null;
  /** 개수 줄 오른쪽에 놓는 것 (대상 필터) */
  trailing?: ReactNode;
}

const TEXT_BUTTON_CLASS = "block w-full py-3 text-center text-body-md font-medium text-app-primary-dark";

const ExploreSeminarResults = ({ keyword, subject, grade, trailing }: ExploreSeminarResultsProps) => {
  const navigate = useNavigate();
  const { region } = useApiRegion();
  // 동을 골랐으면 동, 아니면 상위 지역으로 거른다.
  const regionId = region.subRegionId ?? region.regionId;

  const [items, setItems] = useState<SeminarCatalogItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  // 조건을 바꾼 뒤 늦게 도착한 이전 응답을 버리기 위한 요청 번호
  const generationRef = useRef(0);

  const load = useCallback(
    async (fromCursor: string | null) => {
      const reset = fromCursor === null;
      const generation = reset ? ++generationRef.current : generationRef.current;
      setLoading(true);
      setError(null);
      if (reset) {
        setItems([]);
        setCursor(null);
        setTotal(null);
      }
      try {
        const page = await getExploreSeminars({ regionId, keyword, subject, grade, cursor: fromCursor });
        if (generation !== generationRef.current) return;
        setItems((previous) => [...previous, ...page.items]);
        setCursor(page.nextCursor);
        setTotal(page.total);
      } catch (caught) {
        if (generation !== generationRef.current) return;
        logError("ExploreSeminarResults", caught);
        setError(caught);
      } finally {
        if (generation === generationRef.current) setLoading(false);
      }
    },
    [regionId, keyword, subject, grade],
  );

  // 검색어·과목·대상·지역이 바뀌면 처음부터 다시 읽는다.
  useEffect(() => {
    void load(null);
  }, [load]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center justify-between px-5">
        <span className="text-body-sm text-app-gray-800">{total === null ? "설명회" : `총 ${total}개 설명회`}</span>
        {trailing}
      </div>
      <div className="mt-1 min-h-0 flex-1 overflow-y-auto px-5 pb-28">
        {items.map((item) => (
          <div key={item.key} className="border-b border-app-gray-100">
            <SeminarCatalogTile
              item={item}
              onClick={item.detailPath ? () => navigate(item.detailPath ?? "") : undefined}
            />
          </div>
        ))}
        {loading && (
          <div className="flex justify-center p-6">
            <Loader2 className="h-8 w-8 animate-spin text-app-green2" />
          </div>
        )}
        {error !== null && (
          <button type="button" onClick={() => void load(items.length === 0 ? null : cursor)} className={TEXT_BUTTON_CLASS}>
            {apiErrorMessage(error, "설명회를 불러오지 못했어요. 다시 시도")}
          </button>
        )}
        {!loading && error === null && items.length === 0 && (
          <p className="p-6 text-body-md text-app-text">검색 결과가 없습니다.</p>
        )}
        {!loading && cursor !== null && (
          <button type="button" onClick={() => void load(cursor)} className={TEXT_BUTTON_CLASS}>
            더 보기
          </button>
        )}
      </div>
    </div>
  );
};

export default ExploreSeminarResults;
