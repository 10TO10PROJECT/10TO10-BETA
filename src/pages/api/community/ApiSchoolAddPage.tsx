import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import AppHeader from "@/components/app/AppHeader";
import MaskIcon from "@/components/app/community/MaskIcon";
import searchIcon from "@/assets/app/signup/search.png";
import schoolIcon from "@/assets/app/community/school.png";
import { apiErrorMessage } from "@/lib/api/client";
import { searchCommunitySchools, subscribeSchool, unsubscribeSchool } from "@/lib/api/community";
import type { CommunitySchool } from "@/lib/api/communityModels";
import { logError } from "@/lib/errorLogger";
import OptionSelectSheet from "./OptionSelectSheet";
import { EmptyMessageText, ErrorRetryView, LoadingView, PageFrame, SelectionCheckBox } from "./parts";
import { communityKeys, useQueryClient } from "./queries";

const ALL = "전체";
/** 지역 필터 선택지. 지역 목록 API 가 생기면 교체한다(앱과 같은 고정 목록). */
const REGIONS = [ALL, "화성시", "오산시", "수원시", "용인시", "평택시"] as const;
/** 학교 종류 필터 선택지 (API `schoolType` enum) */
const SCHOOL_TYPES = [ALL, "초등학교", "중학교", "고등학교"] as const;
const DEFAULT_REGION = "화성시";
const DEFAULT_SCHOOL_TYPE = "고등학교";
const SEARCH_DEBOUNCE_MS = 300;
const METRO_SUFFIXES = ["특별시", "광역시", "특별자치시"];
const DISTRICT_SUFFIXES = ["시", "군", "구"];

type FilterKind = "region" | "schoolType";

/** `경기도 화성시 동탄대로 100` → `화성시`. 시·군·구를 못 찾으면 빈 문자열. */
function regionOf(address: string): string {
  const token = address
    .split(" ")
    .find(
      (part) =>
        !METRO_SUFFIXES.some((suffix) => part.endsWith(suffix)) &&
        DISTRICT_SUFFIXES.some((suffix) => part.endsWith(suffix)),
    );
  return token ?? "";
}

interface FilterButtonProps {
  label?: string;
  value: string;
  onClick: () => void;
}

/** `지역 | 화성시 ⌄` 형태의 필터 칩. label 이 없으면 값만 보여준다. */
const FilterButton = ({ label, value, onClick }: FilterButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    className="flex items-center rounded-xl bg-app-gray-50 py-[7px] pl-3 pr-2 text-body-md font-medium text-app-gray-800"
  >
    {label && (
      <>
        {label}
        <span className="px-1.5 text-app-gray-300">|</span>
      </>
    )}
    {value}
    <ChevronDown className="ml-1.5 h-5 w-5 text-app-gray-700" />
  </button>
);

interface SchoolTileProps {
  school: CommunitySchool;
  onToggle: () => void;
}

const SchoolTile = ({ school, onToggle }: SchoolTileProps) => {
  const subtitle = [regionOf(school.address), school.type].filter((text) => text.length > 0).join(" | ");
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={school.isSubscribed}
      onClick={onToggle}
      className="flex w-full items-center py-[13px] text-left"
    >
      <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-app-mint">
        <MaskIcon src={schoolIcon} size={24} className="bg-app-green2" />
      </span>
      <span className="mx-3 min-w-0 flex-1">
        <span className="block truncate text-title-lg font-medium text-app-gray-900">{school.name}</span>
        {subtitle && <span className="mt-0.5 block truncate text-body-sm text-app-gray-600">{subtitle}</span>}
      </span>
      <SelectionCheckBox selected={school.isSubscribed} size={28} />
    </button>
  );
};

interface SchoolFilters {
  region: string;
  schoolType: string;
}

/**
 * 커뮤니티 학부모 탭 '내 학교 게시판'의 + 버튼으로 진입하는 학교 추가 화면.
 * 체크박스를 누르면 바로 구독/구독 해제된다.
 */
const ApiSchoolAddPage = () => {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<SchoolFilters>({ region: DEFAULT_REGION, schoolType: DEFAULT_SCHOOL_TYPE });
  const [schools, setSchools] = useState<CommunitySchool[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  /** 필터 선택 시트. 닫히는 동안에도 제목·선택지가 바뀌지 않게 종류는 그대로 둔다. */
  const [filterSheet, setFilterSheet] = useState<{ kind: FilterKind; open: boolean }>({ kind: "region", open: false });
  /** 늦게 도착한 이전 검색 응답을 버리기 위한 요청 번호 */
  const requestSeq = useRef(0);
  /** 구독 요청이 진행 중인 학교 id → 바꾸려는 구독 상태. 그 사이 도착한 검색 결과에도 이 상태를 덮어쓴다. */
  const pendingDesired = useRef<ReadonlyMap<number, boolean>>(new Map());
  const latestQuery = useRef(query);
  latestQuery.current = query;

  const search = useCallback(async (q: string, current: SchoolFilters) => {
    requestSeq.current += 1;
    const seq = requestSeq.current;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const found = await searchCommunitySchools({
        q,
        region: current.region === ALL ? undefined : current.region,
        schoolType: current.schoolType === ALL ? undefined : current.schoolType,
      });
      if (seq !== requestSeq.current) return;
      setSchools(
        found.map((school) => {
          const desired = pendingDesired.current.get(school.id);
          return desired === undefined ? school : { ...school, isSubscribed: desired };
        }),
      );
      setIsLoading(false);
    } catch (error) {
      if (seq !== requestSeq.current) return;
      logError("community.schools.search", error);
      setErrorMessage(apiErrorMessage(error, "학교를 불러오지 못했어요."));
      setIsLoading(false);
    }
  }, []);

  // 검색어는 입력이 잠시 멈춘 뒤에 검색한다.
  const debounceTimer = useRef<number | null>(null);
  const clearDebounce = useCallback(() => {
    if (debounceTimer.current !== null) window.clearTimeout(debounceTimer.current);
    debounceTimer.current = null;
  }, []);
  useEffect(() => clearDebounce, [clearDebounce]);

  // 필터가 바뀌면(처음 포함) 기다리던 검색을 취소하고 바로 검색한다.
  useEffect(() => {
    clearDebounce();
    void search(latestQuery.current, filters);
  }, [filters, search, clearDebounce]);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    clearDebounce();
    debounceTimer.current = window.setTimeout(() => void search(value, filters), SEARCH_DEBOUNCE_MS);
  };

  const searchNow = () => {
    clearDebounce();
    void search(query, filters);
  };

  const setSubscribed = (schoolId: number, subscribed: boolean) => {
    setSchools((current) =>
      current.map((school) => (school.id === schoolId ? { ...school, isSubscribed: subscribed } : school)),
    );
  };

  const setPending = (schoolId: number, desired: boolean | null) => {
    const next = new Map(pendingDesired.current);
    if (desired === null) next.delete(schoolId);
    else next.set(schoolId, desired);
    pendingDesired.current = next;
  };

  const toggleSubscription = async (school: CommunitySchool) => {
    if (pendingDesired.current.has(school.id)) return;
    const subscribe = !school.isSubscribed;
    setPending(school.id, subscribe);
    setSubscribed(school.id, subscribe);
    try {
      await (subscribe ? subscribeSchool(school.id) : unsubscribeSchool(school.id));
      // 커뮤니티 탭 '내 학교 게시판'과 글쓰기의 학교 목록이 바뀐다.
      void queryClient.invalidateQueries({ queryKey: communityKeys.main });
      void queryClient.invalidateQueries({ queryKey: communityKeys.subscribedSchools });
    } catch (error) {
      logError("community.schools.toggle", error);
      setSubscribed(school.id, !subscribe);
      toast(apiErrorMessage(error, subscribe ? "학교를 추가하지 못했어요." : "학교 구독을 해제하지 못했어요."));
    } finally {
      setPending(school.id, null);
    }
  };

  const renderResults = () => {
    if (isLoading && schools.length === 0) return <LoadingView />;
    if (errorMessage) return <ErrorRetryView message={errorMessage} onRetry={searchNow} />;
    if (schools.length === 0) return <EmptyMessageText message="검색 결과가 없어요." className="text-app-gray-500" />;
    return (
      <div className="px-5 pb-6 pt-1">
        {schools.map((school) => (
          <SchoolTile key={school.id} school={school} onToggle={() => void toggleSubscription(school)} />
        ))}
      </div>
    );
  };

  const openFilterSheet = (kind: FilterKind) => setFilterSheet({ kind, open: true });
  const closeFilterSheet = () => setFilterSheet((current) => ({ ...current, open: false }));

  const selectFilter = (value: string) => {
    const key = filterSheet.kind;
    closeFilterSheet();
    setFilters((current) => (current[key] === value ? current : { ...current, [key]: value }));
  };

  return (
    <PageFrame>
      <AppHeader title="학교 추가" />
      <div className="flex gap-3 px-5 pt-5">
        <FilterButton label="지역" value={filters.region} onClick={() => openFilterSheet("region")} />
        <FilterButton
          value={filters.schoolType === ALL ? "학교 종류" : filters.schoolType}
          onClick={() => openFilterSheet("schoolType")}
        />
      </div>
      <form
        className="px-5 pb-2 pt-3.5"
        onSubmit={(event) => {
          event.preventDefault();
          searchNow();
        }}
      >
        <label className="flex h-[54px] items-center rounded border border-app-gray-200 pl-4 pr-3 focus-within:border-app-gray-300">
          <MaskIcon src={searchIcon} size={22} className="bg-app-gray-500" />
          <input
            type="search"
            value={query}
            onChange={(event) => handleQueryChange(event.target.value)}
            enterKeyHint="search"
            placeholder="학교명 검색"
            className="ml-2.5 min-w-0 flex-1 bg-transparent text-title-md text-app-gray-900 outline-none placeholder:text-app-gray-300 [&::-webkit-search-cancel-button]:hidden"
          />
        </label>
      </form>
      <div className="h-0.5 overflow-hidden">
        {isLoading && schools.length > 0 && <div className="h-full w-full animate-pulse bg-app-green2" />}
      </div>
      {renderResults()}
      <OptionSelectSheet
        open={filterSheet.open}
        title={filterSheet.kind === "schoolType" ? "학교 종류 선택" : "지역 선택"}
        options={filterSheet.kind === "schoolType" ? SCHOOL_TYPES : REGIONS}
        labelOf={(option) => option}
        keyOf={(option) => option}
        selectedKey={filters[filterSheet.kind]}
        onSelect={selectFilter}
        onClose={closeFilterSheet}
      />
    </PageFrame>
  );
};

export default ApiSchoolAddPage;
