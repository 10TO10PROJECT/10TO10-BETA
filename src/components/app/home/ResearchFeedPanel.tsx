import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ResearchArticleCard from "@/components/app/home/ResearchArticleCard";
import SeminarCatalogTile from "@/components/app/home/SeminarCatalogTile";
import { useRegion } from "@/contexts/RegionContext";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import { logError } from "@/lib/errorLogger";
import {
  getResearchFeedRepository,
  type FeedArticle,
  type FeedCategory,
  type SeminarCatalogItem,
} from "@/lib/researchFeed";
import { cn } from "@/lib/utils";

type FeedTab = "admissions" | "academy" | "seminar";

const TABS: readonly { value: FeedTab; label: string }[] = [
  { value: "admissions", label: "입시뉴스" },
  { value: "academy", label: "학원소식" },
  { value: "seminar", label: "설명회" },
];

const TAB_CATEGORY: Record<Exclude<FeedTab, "seminar">, FeedCategory> = {
  admissions: "ADMISSIONS_NEWS",
  academy: "ACADEMY_NEWS",
};

/**
 * 앱 홈의 ResearchFeedPanel: 입시뉴스 / 학원소식 / 설명회 탭과 글 목록.
 * 탭이나 지역이 바뀌면 처음부터 다시 읽고, "더 보기"로 다음 쪽을 이어 붙인다.
 */
interface ResearchFeedPanelProps {
  /** 조회할 지역 id. 넘기지 않으면 웹의 기존 지역 선택(RegionContext)을 쓴다. */
  regionId?: string | null;
}

const ResearchFeedPanel = ({ regionId }: ResearchFeedPanelProps) => {
  const navigate = useNavigate();
  const routePrefix = useRoutePrefix();
  const { selectedRegion: legacyRegion } = useRegion();
  const selectedRegion = regionId === undefined ? legacyRegion : regionId;

  const [tab, setTab] = useState<FeedTab>("admissions");
  const [articles, setArticles] = useState<FeedArticle[]>([]);
  const [seminars, setSeminars] = useState<SeminarCatalogItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // 탭·지역을 바꾼 뒤 늦게 도착한 이전 응답을 버리기 위한 요청 번호
  const generationRef = useRef(0);

  const load = useCallback(
    async (fromCursor: string | null) => {
      const reset = fromCursor === null;
      const generation = reset ? ++generationRef.current : generationRef.current;
      setLoading(true);
      setFailed(false);
      if (reset) {
        setArticles([]);
        setSeminars([]);
        setCursor(null);
      }

      const repository = getResearchFeedRepository();
      const pageQuery = { regionId: selectedRegion, cursor: fromCursor, routePrefix };
      try {
        if (tab === "seminar") {
          const page = await repository.seminars(pageQuery);
          if (generation !== generationRef.current) return;
          setSeminars((previous) => [...previous, ...page.items]);
          setCursor(page.nextCursor);
        } else {
          const page = await repository.feed({ ...pageQuery, category: TAB_CATEGORY[tab] });
          if (generation !== generationRef.current) return;
          setArticles((previous) => [...previous, ...page.items]);
          setCursor(page.nextCursor);
        }
      } catch (error) {
        if (generation !== generationRef.current) return;
        logError("ResearchFeedPanel", error);
        setFailed(true);
      } finally {
        if (generation === generationRef.current) setLoading(false);
      }
    },
    [tab, selectedRegion, routePrefix],
  );

  useEffect(() => {
    void load(null);
  }, [load]);

  const isEmpty = articles.length === 0 && seminars.length === 0;

  return (
    <section className="px-5">
      <div role="tablist" className="flex gap-2 pb-3">
        {TABS.map((item) => {
          const selected = item.value === tab;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(item.value)}
              className={cn(
                "rounded-[30px] border px-3.5 py-[7px] text-title-md font-medium",
                selected
                  ? "border-app-text bg-app-text text-white"
                  : "border-app-gray-100 bg-white text-app-text",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === "seminar"
        ? seminars.map((item) => (
            <SeminarCatalogTile
              key={item.key}
              item={item}
              onClick={item.detailPath ? () => navigate(item.detailPath as string) : undefined}
            />
          ))
        : articles.map((article, index) => (
            <ResearchArticleCard
              key={article.id}
              article={article}
              featured={index === 0}
              onClick={article.detailPath ? () => navigate(article.detailPath as string) : undefined}
            />
          ))}

      {failed ? (
        <div className="py-6 text-center">
          <p className="text-body-md text-app-gray-600">소식을 불러오지 못했어요.</p>
          <button
            type="button"
            onClick={() => void load(isEmpty ? null : cursor)}
            className="mt-2 px-4 py-2 text-body-md font-medium text-app-green2"
          >
            다시 시도
          </button>
        </div>
      ) : loading ? (
        <div className="flex justify-center p-6">
          <Loader2 className="h-7 w-7 animate-spin text-app-main" />
        </div>
      ) : isEmpty ? (
        <p className="p-6 text-center text-body-md text-app-gray-600">표시할 소식이 아직 없어요.</p>
      ) : null}

      {cursor !== null && !loading && !failed && (
        <button
          type="button"
          onClick={() => void load(cursor)}
          className="block w-full py-2 text-center text-body-md font-medium text-app-green2"
        >
          더 보기
        </button>
      )}
      <div className="h-8" />
    </section>
  );
};

export default ResearchFeedPanel;
