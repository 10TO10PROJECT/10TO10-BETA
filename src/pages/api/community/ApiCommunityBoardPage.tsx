import { Plus } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import AppHeader from "@/components/app/AppHeader";
import MaskIcon from "@/components/app/community/MaskIcon";
import searchIcon from "@/assets/app/signup/search.png";
import { apiErrorMessage } from "@/lib/api/client";
import CommunityPostTile from "./CommunityPostTile";
import { EmptyMessageText, ErrorRetryView, LoadingView, PageFrame } from "./parts";
import { communityPaths, parseBoardKey, toPostItem, type SchoolNameState } from "./postItem";
import { useBoardPosts } from "./queries";
import { useSchoolName } from "./useSchoolName";

const FREE_BOARD_TITLE = "자유게시판";
/** 학교 이름을 아직 모를 때(새로고침 직후) 헤더에 쓰는 이름 */
const SCHOOL_BOARD_FALLBACK_TITLE = "학교 게시판";

interface BoardProps {
  /** null 이면 자유게시판 */
  schoolId: number | null;
}

const BoardPostList = ({ schoolId }: BoardProps) => {
  const { data, error, isPending, refetch } = useBoardPosts(schoolId);

  if (isPending) return <LoadingView />;
  if (error) {
    return <ErrorRetryView message={apiErrorMessage(error, "목록을 불러오지 못했어요.")} onRetry={() => refetch()} />;
  }
  if (data.posts.length === 0) return <EmptyMessageText message="아직 게시글이 없어요." className="text-app-text" />;
  return (
    <div className="pb-[120px] pt-2">
      {data.posts.map((post) => (
        <div key={post.id} className="border-b border-app-gray-100">
          <CommunityPostTile post={toPostItem(post, true)} isSchoolPost={schoolId !== null} />
        </div>
      ))}
    </div>
  );
};

const Board = ({ schoolId }: BoardProps) => {
  const navigate = useNavigate();
  const schoolName = useSchoolName(schoolId);
  const title = schoolId === null ? FREE_BOARD_TITLE : (schoolName ?? SCHOOL_BOARD_FALLBACK_TITLE);

  const openWrite = () => {
    const state: SchoolNameState = schoolName ? { schoolName } : {};
    navigate(communityPaths.write(schoolId), { state });
  };

  return (
    <PageFrame>
      <AppHeader
        title={title}
        trailing={
          <button
            type="button"
            aria-label="검색"
            onClick={() => navigate(communityPaths.search)}
            className="flex h-11 w-11 items-center justify-center"
          >
            <MaskIcon src={searchIcon} size={24} className="bg-app-gray-800" />
          </button>
        }
      />
      <BoardPostList schoolId={schoolId} />
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40">
        <div className="mx-auto flex max-w-lg justify-end px-4">
          <button
            type="button"
            aria-label="게시글 작성"
            onClick={openWrite}
            className="pointer-events-auto flex h-[50px] w-[50px] items-center justify-center rounded-full bg-app-primary-70"
          >
            <Plus className="h-6 w-6 text-app-gray-700" />
          </button>
        </div>
      </div>
    </PageFrame>
  );
};

/** 게시판 전체 글 목록 화면. 자유게시판(`free`)과 학교별 게시판(`school-<id>`)이 같은 화면을 쓴다. */
const ApiCommunityBoardPage = () => {
  const { boardKey } = useParams();
  const schoolId = parseBoardKey(boardKey);

  if (schoolId === undefined) {
    return (
      <PageFrame>
        <AppHeader title="커뮤니티" />
        <ErrorRetryView message="게시판을 찾을 수 없어요." />
      </PageFrame>
    );
  }
  return <Board schoolId={schoolId} />;
};

export default ApiCommunityBoardPage;
