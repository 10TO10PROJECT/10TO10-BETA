import { useState, type FormEvent } from "react";
import { ChevronLeft, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { searchSchools, type School } from "@/lib/api/auth";
import { apiErrorMessage } from "@/lib/api/client";

interface SchoolSearchProps {
  onSelect: (school: School) => void;
  onClose: () => void;
}

/** 앱 SchoolSearchPage: 학교 이름으로 검색해 하나를 고른다. */
const SchoolSearch = ({ onSelect, onClose }: SchoolSearchProps) => {
  const [query, setQuery] = useState("");
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSearch = async (event: FormEvent) => {
    event.preventDefault();
    const keyword = query.trim();
    if (!keyword || loading) return;
    setLoading(true);
    setMessage(null);
    try {
      const result = await searchSchools(keyword);
      setSchools(result);
      if (result.length === 0) setMessage("검색 결과가 없습니다.");
    } catch (error) {
      setSchools([]);
      setMessage(apiErrorMessage(error, "학교 정보를 불러오지 못했습니다. 다시 시도해주세요."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-app-shell">
      <div className="mx-auto flex h-full max-w-lg flex-col bg-white">
        <form onSubmit={handleSearch} className="flex h-14 shrink-0 items-center gap-1 border-b border-app-gray-100 pl-1 pr-4">
          <button
            type="button"
            aria-label="뒤로가기"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center text-app-gray-800"
          >
            <ChevronLeft className="h-7 w-7" strokeWidth={1.75} />
          </button>
          <Input
            autoFocus
            type="search"
            enterKeyHint="search"
            placeholder="학교 이름으로 검색"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-10 flex-1 border-0 px-1 text-[14px] focus-visible:border-0"
          />
          <button type="submit" aria-label="검색" className="flex h-10 w-10 shrink-0 items-center justify-center text-app-gray-600">
            <Search className="h-5 w-5" />
          </button>
        </form>

        <div className="flex-1 overflow-y-auto">
          {schools.length === 0 && !loading && (
            <p className="px-6 py-8 text-body-md text-app-gray-600">
              {message ?? (
                <>
                  학교명을 입력해서 검색하시면 더욱 정확한 결과가 검색되니 키워드를 포함해서 검색해주세요!
                  <br />
                  <span className="text-app-gray-400">예) 에듀고등학교, 에듀고</span>
                </>
              )}
            </p>
          )}
          {loading && <p className="px-6 py-8 text-body-md text-app-gray-600">검색 중...</p>}
          <ul className="divide-y divide-app-gray-100">
            {schools.map((school) => (
              <li key={school.id}>
                <button
                  type="button"
                  onClick={() => onSelect(school)}
                  className="block w-full px-6 py-3.5 text-left active:bg-app-gray-50"
                >
                  <span className="block text-title-md font-medium text-app-text">{school.name}</span>
                  {school.address && <span className="mt-0.5 block text-body-sm text-app-gray-600">{school.address}</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default SchoolSearch;
