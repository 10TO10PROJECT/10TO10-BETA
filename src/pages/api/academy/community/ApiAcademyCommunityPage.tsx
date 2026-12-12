// 앱 features/academy/presentation/community/academy_community_page.dart: 학원 계정 커뮤니티 탭.
import { Plus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import { PostListTile, PostMetaRow } from "@/components/app/community/PostListTile";
import type { AcademyPost } from "@/lib/api/academyPosts";
import { apiErrorMessage } from "@/lib/api/client";
import { formatTimeAgo } from "@/lib/researchFeed/format";
import { AcademyAsync, AcademyErrorRetryView, AcademyPageFrame, useAcademyHome } from "../shared";
import AcademyPinnedChip from "./AcademyPinnedChip";
import { academyCommunityPaths, setAcademyPostPreview, useAcademyPosts } from "./queries";

const LOAD_ERROR_MESSAGE = "소식을 불러오지 못했어요.";
const EMPTY_MESSAGE = "아직 작성한 소식이 없어요";

interface NewsTileProps {
  post: AcademyPost;
  academyName: string;
  onOpen: (post: AcademyPost) => void;
}

const NewsTile = ({ post, academyName, onOpen }: NewsTileProps) => {
  const meta = [academyName, formatTimeAgo(post.createdAt)].filter((text) => text.length > 0);
  // 좋아요·댓글 수는 응답에 둘 다 있을 때만 보여 준다.
  const hasCounts = post.likeCount !== null && post.commentCount !== null;
  return (
    <PostListTile
      header={post.isPinned ? <AcademyPinnedChip /> : undefined}
      title={post.title}
      preview={post.content}
      previewMaxLines={4}
      meta={
        <PostMetaRow
          // 학원명·시간이 모두 비어도 메타 줄 높이는 유지한다.
          texts={meta.length === 0 ? [""] : meta}
          likeCount={hasCounts ? post.likeCount : null}
          commentCount={post.commentCount ?? 0}
          isLiked={post.isLiked ?? false}
        />
      }
      onClick={() => onOpen(post)}
    />
  );
};

/** 학원 계정 커뮤니티 탭: 우리 학원 소식 목록과 작성 버튼 */
const ApiAcademyCommunityPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const postsQuery = useAcademyPosts();
  const academyName = useAcademyHome().data?.organization?.name ?? "";

  const openDetail = (post: AcademyPost) => {
    // 상세가 목록의 글을 먼저 보여 줄 수 있게 넘긴다.
    setAcademyPostPreview(queryClient, post);
    navigate(academyCommunityPaths.detail(post.id));
  };

  return (
    <AcademyPageFrame className="pb-28">
      <header className="flex items-center px-5 py-2.5">
        <h1 className="text-headline font-semibold text-app-text">커뮤니티</h1>
      </header>
      <AcademyAsync
        query={postsQuery}
        error={(error) => (
          <AcademyErrorRetryView
            message={apiErrorMessage(error, LOAD_ERROR_MESSAGE)}
            onRetry={() => void postsQuery.refetch()}
          />
        )}
      >
        {(posts) =>
          posts.length === 0 ? (
            <p className="pt-[120px] text-center text-title-md text-app-gray-600">{EMPTY_MESSAGE}</p>
          ) : (
            <div className="divide-y divide-app-gray-100 pb-[72px] pt-2">
              {posts.map((post) => (
                <NewsTile key={post.id} post={post} academyName={academyName} onOpen={openDetail} />
              ))}
            </div>
          )
        }
      </AcademyAsync>
      {/* 하단 탭 위에 떠 있는 작성 버튼 */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+7rem)] z-50">
        <div className="mx-auto flex max-w-lg justify-end px-4">
          <button
            type="button"
            aria-label="게시글 작성"
            onClick={() => navigate(academyCommunityPaths.write)}
            className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-app-mint text-app-gray-900 shadow-[0_2px_6px_rgba(0,0,0,0.2)]"
          >
            <Plus size={28} />
          </button>
        </div>
      </div>
      <AdminBottomNavigation />
    </AcademyPageFrame>
  );
};

export default ApiAcademyCommunityPage;
