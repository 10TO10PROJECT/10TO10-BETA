// 소식 상세 본문 (앱 PostBody + PostAuthorRow + _buildActionBar).
import MaskIcon from "@/components/app/community/MaskIcon";
import likeIcon from "@/assets/app/community/like.png";
import likeFilledIcon from "@/assets/app/community/like-yes.png";
import commentIcon from "@/assets/app/community/comment.png";
import type { AcademyPost } from "@/lib/api/academyPosts";
import { formatTimeAgo } from "@/lib/researchFeed/format";
import { cn } from "@/lib/utils";
import AcademyPinnedChip from "./AcademyPinnedChip";

interface NewsPostSectionProps {
  post: AcademyPost;
  academyName: string;
  /** 화면에 보이는 댓글 수. 모르면 null (숫자를 숨긴다) */
  commentCount: number | null;
  onLike: () => void;
}

/** 작성자 줄(학원 이름 첫 글자 아바타) · 고정 칩 · 제목 · 내용 · 좋아요/댓글 수 */
const NewsPostSection = ({ post, academyName, commentCount, onLike }: NewsPostSectionProps) => {
  const isLiked = post.isLiked ?? false;
  const subtitle = [formatTimeAgo(post.createdAt), post.viewCount === null ? "" : `조회수 ${post.viewCount}`]
    .filter((text) => text.length > 0)
    .join(" | ");

  return (
    <div className="px-5 pb-4 pt-5">
      <div className="flex items-center">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-mint text-title-md font-semibold text-app-primary-dark">
          {Array.from(academyName)[0] ?? ""}
        </span>
        <div className="ml-2.5 min-w-0 flex-1">
          <p className="text-title-md font-semibold text-app-gray-900">{academyName}</p>
          <p className="mt-0.5 min-h-[18px] text-body-sm text-app-gray-500">{subtitle}</p>
        </div>
      </div>
      <div className="mt-5">
        {post.isPinned && (
          <div className="mb-2">
            <AcademyPinnedChip />
          </div>
        )}
        <h2 className="break-words text-title-lg font-semibold text-app-gray-900">{post.title}</h2>
      </div>
      <p className="mt-4 whitespace-pre-wrap break-words text-body-md leading-[1.5] text-app-gray-800">{post.content}</p>
      <div className="mt-5 flex items-center">
        {/* 좋아요 수를 모르면 하트만 보여 준다. */}
        <button
          type="button"
          aria-label={isLiked ? "좋아요 취소" : "좋아요"}
          aria-pressed={isLiked}
          onClick={onLike}
          className={cn(
            "flex items-center gap-1 text-body-md font-medium",
            isLiked ? "text-[#FF7A66]" : "text-app-gray-800",
          )}
        >
          {isLiked ? (
            <img src={likeFilledIcon} alt="" className="h-[23px] w-[23px]" />
          ) : (
            <MaskIcon src={likeIcon} size={23} className="bg-app-gray-800" />
          )}
          {post.likeCount}
        </button>
        <span className="ml-4 flex items-center gap-1 text-body-md font-medium text-app-gray-800">
          <MaskIcon src={commentIcon} size={20} className="bg-app-gray-800" />
          {commentCount}
        </span>
      </div>
    </div>
  );
};

export default NewsPostSection;
