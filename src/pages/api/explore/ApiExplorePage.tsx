// 탐색 탭 메인 화면 (앱 explore_page.dart). 학원 / 설명회 탭 + 우측 지역 선택.
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import BottomNavigation from "@/components/BottomNavigation";
import type { ExploreQuery } from "@/lib/api/explore";
import { ApiRegionSelector, useApiRegion } from "@/lib/api/region";
import { cn } from "@/lib/utils";
import ExploreAcademyContent from "./ExploreAcademyContent";
import ExploreSeminarResults from "./ExploreSeminarResults";
import {
  CategoryChips,
  EXPLORE_CATEGORY_SUBJECTS,
  SearchBar,
  TargetDropdown,
  ViewToggle,
  targetGradeApiValue,
  type AcademyView,
  type TargetOption,
} from "./exploreParts";

/** 탐색 하위 콘텐츠 종류. 홈의 "전체보기"는 `/p/explore?tab=seminar` 로 설명회 탭을 연다. */
type ExploreContentKind = "academy" | "seminar";

const TAB_PARAM = "tab";
const CONTENT_TABS: readonly { kind: ExploreContentKind; label: string }[] = [
  { kind: "academy", label: "학원" },
  { kind: "seminar", label: "설명회" },
];
const SEARCH_HINTS: Record<ExploreContentKind, string> = {
  academy: "어떤 학원을 찾으세요?",
  seminar: "설명회 제목으로 검색해보세요!",
};
const SEARCH_DEBOUNCE_MS = 400;

/** 입력이 멈춘 뒤에만 검색어를 바꾼다. */
function useDebouncedKeyword(text: string): string {
  const [keyword, setKeyword] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setKeyword(text.trim()), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [text]);
  return keyword;
}

/** 학원/설명회 탭 공통 콘텐츠 (검색·과목 칩은 같고 그 아래만 탭별로 다르다) */
const ExploreContentTab = ({ kind }: { kind: ExploreContentKind }) => {
  const { region } = useApiRegion();
  const [searchText, setSearchText] = useState("");
  const keyword = useDebouncedKeyword(searchText);
  const [target, setTarget] = useState<TargetOption | null>(null);
  const [categoryIndex, setCategoryIndex] = useState(0);
  const [academyView, setAcademyView] = useState<AcademyView>("list");

  const query = useMemo<ExploreQuery>(
    () => ({
      keyword: keyword === "" ? null : keyword,
      subject: EXPLORE_CATEGORY_SUBJECTS[categoryIndex] ?? null,
      grade: targetGradeApiValue(target),
      regionId: region.regionId,
      subRegionId: region.subRegionId,
    }),
    [keyword, categoryIndex, target, region.regionId, region.subRegionId],
  );
  const targetDropdown = <TargetDropdown selected={target} onChange={setTarget} />;

  return (
    <>
      <div className="h-2 shrink-0" />
      <SearchBar value={searchText} placeholder={SEARCH_HINTS[kind]} onChange={setSearchText} />
      <CategoryChips selectedIndex={categoryIndex} onChange={setCategoryIndex} />
      {kind === "academy" ? (
        <>
          <div className="mb-2 mt-2.5 flex shrink-0 items-center justify-between px-5">
            <ViewToggle value={academyView} onChange={setAcademyView} />
            {targetDropdown}
          </div>
          <ExploreAcademyContent query={query} view={academyView} />
        </>
      ) : (
        <>
          <div className="h-[9px] shrink-0" />
          <ExploreSeminarResults
            keyword={query.keyword}
            subject={query.subject}
            grade={query.grade}
            trailing={targetDropdown}
          />
        </>
      )}
    </>
  );
};

const ApiExplorePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const kind: ExploreContentKind = searchParams.get(TAB_PARAM) === "seminar" ? "seminar" : "academy";

  const selectKind = (next: ExploreContentKind) =>
    setSearchParams(next === "seminar" ? { [TAB_PARAM]: next } : {}, { replace: true });

  return (
    <div className="min-h-screen bg-app-shell">
      <div className="mx-auto flex h-dvh max-w-lg flex-col bg-white">
        <div className="flex shrink-0 items-center px-5 pt-2">
          <div role="tablist" className="flex">
            {CONTENT_TABS.map((tab) => (
              <button
                key={tab.kind}
                type="button"
                role="tab"
                aria-selected={tab.kind === kind}
                onClick={() => selectKind(tab.kind)}
                className={cn(
                  "h-12 pr-3 text-headline font-semibold",
                  tab.kind === kind ? "text-app-text" : "text-app-gray-200",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="ml-auto">
            <ApiRegionSelector />
          </div>
        </div>
        {/* 탭마다 검색어·필터를 따로 가진다. */}
        <ExploreContentTab key={kind} kind={kind} />
      </div>
      <BottomNavigation />
    </div>
  );
};

export default ApiExplorePage;
