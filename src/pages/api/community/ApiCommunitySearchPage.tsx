import { useState, type FormEvent } from "react";
import { History, X } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import MaskIcon from "@/components/app/community/MaskIcon";
import { PostListTile, PostMetaRow } from "@/components/app/community/PostListTile";
import searchIcon from "@/assets/app/signup/search.png";
import { apiErrorMessage } from "@/lib/api/client";
import type { CommunityListPost, CommunitySearchType } from "@/lib/api/communityModels";
import { cn } from "@/lib/utils";
import { CategoryChips } from "./CommunityPostTile";
import { EmptyMessageText, ErrorRetryView, LoadingView, PageFrame } from "./parts";
import { communityPaths, toPostItem } from "./postItem";
import { useCommunitySearch } from "./queries";
import { addRecentSearch, clearRecentSearches, loadRecentSearches, removeRecentSearch } from "./recentSearchStorage";

const TYPE_FILTERS: { type: CommunitySearchType; label: string }[] = [
  { type: "ALL", label: "전체" },
  { type: "ACADEMY", label: "학원" },
  { type: "PARENT", label: "학부모" },
];

const QUERY_PARAM = "q";
const TYPE_PARAM = "type";

function readSearchType(value: string | null): CommunitySearchType {
  return value === "ACADEMY" || value === "PARENT" ? value : "ALL";
}

const SearchResultTile = ({ post }: { post: CommunityListPost }) => {
  const navigate = useNavigate();
  const item = toPostItem(post, true);
  return (
    <PostListTile
      header={item.categoryLabels.length > 0 ? <CategoryChips labels={item.categoryLabels} /> : undefined}
      title={item.title}
      preview={item.preview.length > 0 ? item.preview : null}
      meta={<PostMetaRow texts={[item.displayName, item.timeAgo]} />}
      onClick={() => navigate(communityPaths.post(post.id))}
    />
  );
};

interface SearchResultsProps {
  query: string;
  type: CommunitySearchType;
}

const SearchResults = ({ query, type }: SearchResultsProps) => {
  const { data, error, isPending, refetch } = useCommunitySearch(query, type);

  if (isPending) return <LoadingView />;
  if (error) {
    return <ErrorRetryView message={apiErrorMessage(error, "검색 결과를 불러오지 못했어요.")} onRetry={() => refetch()} />;
  }
  if (data.posts.length === 0) return <EmptyMessageText message="검색 결과가 없습니다." className="text-app-gray-400" />;
  return (
    <div className="divide-y divide-app-gray-100 pb-6 pt-2">
      {data.posts.map((post) => (
        <SearchResultTile key={post.id} post={post} />
      ))}
    </div>
  );
};

interface RecentSearchesProps {
  items: string[];
  onSelect: (query: string) => void;
  onRemove: (query: string) => void;
  onClearAll: () => void;
}

const RecentSearches = ({ items, onSelect, onRemove, onClearAll }: RecentSearchesProps) => (
  <>
    <div className="mt-5 flex items-center justify-between px-5">
      <h2 className="text-title-md font-medium text-app-gray-900">최근 검색어</h2>
      {items.length > 0 && (
        <button type="button" onClick={onClearAll} className="text-body-sm font-medium text-app-gray-400">
          전체 삭제
        </button>
      )}
    </div>
    {items.length === 0 ? (
      <EmptyMessageText message="최근 검색어가 없습니다." className="text-app-gray-400" />
    ) : (
      <ul className="mt-1 divide-y divide-app-gray-100">
        {items.map((query) => (
          <li key={query} className="flex items-center px-5">
            <button type="button" onClick={() => onSelect(query)} className="flex min-w-0 flex-1 items-center py-3.5 text-left">
              <History className="h-5 w-5 shrink-0 text-app-gray-400" />
              <span className="ml-3 truncate text-body-md font-medium text-app-gray-900">{query}</span>
            </button>
            <button type="button" aria-label="검색어 삭제" onClick={() => onRemove(query)} className="p-1">
              <X className="h-[18px] w-[18px] text-app-gray-400" />
            </button>
          </li>
        ))}
      </ul>
    )}
  </>
);

/** 커뮤니티 검색 화면 (최근 검색어 로컬 저장 + API 검색) */
const ApiCommunitySearchPage = () => {
  const navigate = useNavigate();
  // 글을 보고 돌아왔을 때 검색 결과가 유지되도록 검색어·필터를 주소에 둔다.
  const [searchParams, setSearchParams] = useSearchParams();
  const activeQuery = searchParams.get(QUERY_PARAM);
  const searchType = readSearchType(searchParams.get(TYPE_PARAM));
  const [text, setText] = useState(activeQuery ?? "");
  const [recentSearches, setRecentSearches] = useState<string[]>(loadRecentSearches);

  const submitSearch = (value: string) => {
    const query = value.trim();
    if (query.length === 0) return;
    setRecentSearches(addRecentSearch(query));
    setText(query);
    setSearchParams({ [QUERY_PARAM]: query, [TYPE_PARAM]: searchType }, { replace: true });
  };

  const changeType = (type: CommunitySearchType) => {
    if (type === searchType || activeQuery === null) return;
    setSearchParams({ [QUERY_PARAM]: activeQuery, [TYPE_PARAM]: type }, { replace: true });
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    submitSearch(text);
  };

  return (
    <PageFrame>
      <form onSubmit={handleSubmit} className="sticky top-0 z-40 flex items-center bg-white pl-4 pr-3 pt-2">
        <label className="flex h-10 min-w-0 flex-1 items-center rounded-lg bg-app-gray-50 pl-3 pr-3">
          <MaskIcon src={searchIcon} size={24} className="bg-app-gray-400" />
          <input
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            autoFocus={activeQuery === null}
            enterKeyHint="search"
            placeholder="검색"
            className="ml-2 min-w-0 flex-1 bg-transparent text-body-md text-app-gray-900 outline-none placeholder:text-app-gray-400 [&::-webkit-search-cancel-button]:hidden"
          />
        </label>
        <button type="button" onClick={() => navigate(-1)} className="h-10 px-3 text-title-md font-medium text-app-gray-800">
          취소
        </button>
      </form>
      {activeQuery !== null ? (
        <>
          <div className="mt-3 flex gap-2 px-5">
            {TYPE_FILTERS.map((filter) => {
              const selected = filter.type === searchType;
              return (
                <button
                  key={filter.type}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => changeType(filter.type)}
                  className={cn(
                    "rounded-2xl px-3 py-1.5 text-body-sm font-medium",
                    selected ? "bg-app-gray-900 text-white" : "bg-app-gray-50 text-app-gray-600",
                  )}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex flex-1 flex-col">
            <SearchResults query={activeQuery} type={searchType} />
          </div>
        </>
      ) : (
        <RecentSearches
          items={recentSearches}
          onSelect={submitSearch}
          onRemove={(query) => setRecentSearches(removeRecentSearch(query))}
          onClearAll={() => {
            clearRecentSearches();
            setRecentSearches([]);
          }}
        />
      )}
    </PageFrame>
  );
};

export default ApiCommunitySearchPage;
