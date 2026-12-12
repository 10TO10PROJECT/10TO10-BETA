import { useState, type ReactNode } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import BottomNavigation from "@/components/BottomNavigation";
import UnderlineTabs from "@/components/app/UnderlineTabs";
import MaskIcon from "@/components/app/community/MaskIcon";
import { PostListTile, PostMetaRow } from "@/components/app/community/PostListTile";
import searchIcon from "@/assets/app/signup/search.png";
import schoolIcon from "@/assets/app/community/school.png";
import { apiErrorMessage } from "@/lib/api/client";
import type { CommunitySubscribedSchool } from "@/lib/api/communityModels";
import { cn } from "@/lib/utils";
import CommunityPostTile from "./CommunityPostTile";
import { EmptyMessageText, ErrorRetryView, LoadingView, PageFrame } from "./parts";
import { communityPaths, toPostItem, type CommunityPostItem, type SchoolNameState } from "./postItem";
import { useAcademyPosts, useCommunityMain } from "./queries";

type CommunityTab = "academy" | "parent";

const TABS = [
  { value: "academy", label: "학원" },
  { value: "parent", label: "학부모" },
] as const;

const ACADEMY_CATEGORIES = ["전체", "공지", "설명회", "이벤트"] as const;
const LIST_ERROR_MESSAGE = "목록을 불러오지 못했어요.";
const TAB_PARAM = "tab";

/** 학원 탭 카테고리 칩. 앱과 같이 선택 표시만 바뀌고 목록은 걸러지지 않는다. */
const CategoryChipRow = () => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  return (
    <div className="flex h-10 items-center gap-1.5 overflow-x-auto px-5 scrollbar-hide">
      {ACADEMY_CATEGORIES.map((label, index) => {
        const selected = index === selectedIndex;
        return (
          <button
            key={label}
            type="button"
            aria-pressed={selected}
            onClick={() => setSelectedIndex(index)}
            className={cn(
              "h-9 shrink-0 rounded-[20px] border-[1.2px] px-3 text-body-md font-semibold",
              selected ? "border-transparent bg-app-gray-700 text-white" : "border-app-gray-200 bg-white text-app-gray-700",
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
};

/** 학원 탭: 카테고리 칩 + 학원 게시글 목록 */
const AcademyPostsView = () => {
  const { data, error, isPending, refetch } = useAcademyPosts();

  const renderList = () => {
    if (isPending) return <LoadingView />;
    if (error) return <ErrorRetryView message={apiErrorMessage(error, LIST_ERROR_MESSAGE)} onRetry={() => refetch()} />;
    if (data.posts.length === 0) return <EmptyMessageText message="아직 게시글이 없어요." className="text-app-text" />;
    return (
      <div className="divide-y divide-app-gray-100 pt-2">
        {data.posts.map((post) => (
          <CommunityPostTile key={post.id} post={toPostItem(post)} expandPreviewWithoutImage />
        ))}
      </div>
    );
  };

  return (
    <>
      <div className="pt-2">
        <CategoryChipRow />
      </div>
      {renderList()}
    </>
  );
};

interface SectionHeaderProps {
  title: string;
  trailing: ReactNode;
  onClick: () => void;
}

const SectionHeader = ({ title, trailing, onClick }: SectionHeaderProps) => (
  <button type="button" onClick={onClick} className="flex w-full items-center justify-between py-2 pl-5 pr-4">
    <span className="text-title-md font-semibold text-app-gray-900">{title}</span>
    {trailing}
  </button>
);

/** 학부모 자유게시판 미리보기 타일 (작성자명 · 시간 · 좋아요 · 댓글) */
const FreePostPreviewTile = ({ post }: { post: CommunityPostItem }) => {
  const navigate = useNavigate();
  return (
    <PostListTile
      title={post.title}
      titleMaxLines={1}
      preview={post.preview}
      previewMaxLines={1}
      meta={
        <PostMetaRow texts={[post.displayName, post.timeAgo]} likeCount={post.likeCount} commentCount={post.commentCount} />
      }
      onClick={() => navigate(communityPaths.post(post.id))}
      className="border-b border-app-gray-100"
    />
  );
};

/** `3분 전` → `3분 전 업데이트`. 이미 업데이트가 들어 있으면 그대로 쓴다. */
function formatSchoolUpdated(lastUpdatedAgo: string | null | undefined): string {
  if (!lastUpdatedAgo) return "";
  return lastUpdatedAgo.includes("업데이트") ? lastUpdatedAgo : `${lastUpdatedAgo} 업데이트`;
}

/** 내 학교 게시판 카드 */
const SchoolBoardCard = ({ school }: { school: CommunitySubscribedSchool }) => {
  const navigate = useNavigate();
  const updatedAgo = formatSchoolUpdated(school.lastUpdatedAgo);
  const state: SchoolNameState = { schoolName: school.name };
  return (
    <button
      type="button"
      onClick={() => navigate(communityPaths.board(school.id), { state })}
      className="flex w-full items-center rounded-xl border border-app-gray-100 bg-white p-3.5 text-left"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-app-mint">
        <MaskIcon src={schoolIcon} size={24} className="bg-app-green2" />
      </span>
      <span className="ml-3 min-w-0 flex-1">
        {updatedAgo && <span className="mb-0.5 block text-body-sm text-app-gray-500">{updatedAgo}</span>}
        <span className="block truncate text-title-md font-semibold text-app-gray-900">{school.name}</span>
      </span>
      <ChevronRight className="h-6 w-6 shrink-0 text-app-gray-600" />
    </button>
  );
};

/** 학부모 탭: 자유게시판 미리보기 + 내 학교 게시판 */
const ParentCommunityView = () => {
  const navigate = useNavigate();
  const { data, error, isPending, refetch } = useCommunityMain();

  if (isPending) return <LoadingView />;
  if (error) return <ErrorRetryView message={apiErrorMessage(error, LIST_ERROR_MESSAGE)} onRetry={() => refetch()} />;

  return (
    <div className="pt-2">
      <SectionHeader
        title="자유게시판"
        trailing={<ChevronRight className="h-6 w-6 text-app-gray-600" />}
        onClick={() => navigate(communityPaths.board(null))}
      />
      <div className="mt-1">
        {data.freePosts.length === 0 ? (
          <p className="px-5 pb-6 pt-3 text-body-md text-app-gray-500">아직 게시글이 없어요.</p>
        ) : (
          data.freePosts.map((post) => <FreePostPreviewTile key={post.id} post={toPostItem(post, true)} />)
        )}
      </div>
      <div className="mt-3">
        <SectionHeader
          title="내 학교 게시판"
          trailing={<Plus className="h-6 w-6 text-app-gray-700" />}
          onClick={() => navigate(communityPaths.schoolAdd)}
        />
      </div>
      <div className="mt-3 space-y-3 px-5 pb-3">
        {data.subscribedSchools.length === 0 ? (
          <p className="text-body-md text-app-gray-500">구독한 학교가 없어요.</p>
        ) : (
          data.subscribedSchools.map((school) => <SchoolBoardCard key={school.id} school={school} />)
        )}
      </div>
    </div>
  );
};

/** 커뮤니티 탭 메인 화면 (학원 / 학부모 탭, 카테고리 칩, 게시글 목록) */
const ApiCommunityPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  // 글을 보고 돌아왔을 때 보던 탭이 유지되도록 탭을 주소에 둔다.
  const tab: CommunityTab = searchParams.get(TAB_PARAM) === "parent" ? "parent" : "academy";

  const changeTab = (next: CommunityTab) => {
    setSearchParams(next === "academy" ? {} : { [TAB_PARAM]: next }, { replace: true });
  };

  return (
    <PageFrame className="pb-28">
      <div className="sticky top-0 z-40 bg-white">
        <div className="flex items-center justify-between px-5 py-2.5">
          <h1 className="text-headline font-semibold text-app-text">커뮤니티</h1>
          <button type="button" aria-label="검색" onClick={() => navigate(communityPaths.search)}>
            <MaskIcon src={searchIcon} size={28} className="bg-app-gray-700" />
          </button>
        </div>
        <UnderlineTabs tabs={TABS} value={tab} onChange={changeTab} />
      </div>
      {tab === "academy" ? <AcademyPostsView /> : <ParentCommunityView />}
      <BottomNavigation />
    </PageFrame>
  );
};

export default ApiCommunityPage;
