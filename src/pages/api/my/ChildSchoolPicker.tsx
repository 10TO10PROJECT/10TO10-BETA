import { useEffect, useState } from "react";
import { XCircle } from "lucide-react";
import searchIcon from "@/assets/app/signup/search.png";
import MaskIcon from "@/components/app/community/MaskIcon";
import { searchSchools, type School } from "@/lib/api/auth";
import { apiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { LoadingView } from "./parts";

const SEARCH_DEBOUNCE_MS = 250;
const SEARCH_ICON_SIZE = 24;

type SearchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; schools: School[] }
  | { status: "error"; message: string };

/** 입력이 멈춘 뒤 학교를 검색한다. 늦게 온 이전 응답은 버린다. */
function useSchoolSearch(query: string): SearchState {
  const [state, setState] = useState<SearchState>({ status: "idle" });

  useEffect(() => {
    const keyword = query.trim();
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      if (keyword === "") {
        setState({ status: "idle" });
        return;
      }
      setState({ status: "loading" });
      try {
        const schools = await searchSchools(keyword);
        if (!cancelled) setState({ status: "done", schools });
      } catch (error) {
        if (cancelled) return;
        setState({
          status: "error",
          message: apiErrorMessage(error, "학교 정보를 불러오지 못했습니다. 다시 시도해주세요."),
        });
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  return state;
}

interface SchoolResultCardProps {
  school: School;
  selected: boolean;
  onClick: () => void;
}

const SchoolResultCard = ({ school, selected, onClick }: SchoolResultCardProps) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      "block w-full rounded-[10px] border px-4 py-3.5 text-left",
      selected ? "border-app-green2 bg-app-mint" : "border-app-gray-100 bg-white",
    )}
  >
    <span className="block text-title-md font-medium text-app-gray-900">{school.name}</span>
    {school.address !== "" && <span className="mt-1 block truncate text-body-md text-app-gray-500">{school.address}</span>}
  </button>
);

interface ChildSchoolPickerProps {
  /** 지금 선택된 학교 이름. 결과에서 같은 이름을 강조한다. */
  currentSchool: string;
  onSelect: (school: School) => void;
}

/** 앱 ChildSchoolEditPage 본문: 안내 문구 + 검색창 + 결과 카드 목록 */
const ChildSchoolPicker = ({ currentSchool, onSelect }: ChildSchoolPickerProps) => {
  const [query, setQuery] = useState("");
  const search = useSchoolSearch(query);

  return (
    <div className="flex flex-1 flex-col">
      <p className="px-4 pt-5 text-body-md text-app-gray-800">자녀의 소속 학교를 검색하여 선택해주세요</p>
      <div className="mx-4 mt-3 flex h-12 items-center rounded border border-app-gray-200 bg-white px-3">
        <MaskIcon src={searchIcon} size={SEARCH_ICON_SIZE} className="bg-app-gray-400" />
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="학교명"
          aria-label="학교명"
          className="ml-1 min-w-0 flex-1 bg-transparent text-title-md font-medium text-app-gray-900 caret-app-blue outline-none placeholder:font-normal placeholder:text-app-gray-400"
        />
        {query !== "" && (
          <button type="button" aria-label="지우기" onClick={() => setQuery("")} className="pl-2 text-app-gray-300">
            <XCircle className="h-[18px] w-[18px]" />
          </button>
        )}
      </div>
      <div className="mt-4 flex flex-1 flex-col px-4 pb-6">
        {search.status === "loading" && <LoadingView />}
        {search.status === "error" && <p className="text-body-md text-app-gray-500">{search.message}</p>}
        {search.status === "done" && search.schools.length === 0 && (
          <p className="text-body-md text-app-gray-500">검색 결과가 없습니다.</p>
        )}
        {search.status === "done" && (
          <ul className="space-y-2.5">
            {search.schools.map((school) => (
              <li key={school.id}>
                <SchoolResultCard
                  school={school}
                  selected={school.name === currentSchool}
                  onClick={() => onSelect(school)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default ChildSchoolPicker;
