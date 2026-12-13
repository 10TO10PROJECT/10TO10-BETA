import { useState } from "react";
import { Bookmark, GraduationCap, Image as ImageIcon } from "lucide-react";
import MaskIcon from "@/components/app/community/MaskIcon";
import likeIcon from "@/assets/app/community/like.png";
import likeFilledIcon from "@/assets/app/community/like-yes.png";
import commentIcon from "@/assets/app/community/comment.png";
import bookmarkIcon from "@/assets/app/community/bookmark.png";
import type { CommunityPostDetail } from "@/lib/api/communityModels";
import { cn } from "@/lib/utils";

/** 글쓴이 표시 이름. 익명 글은 `익명`. */
export function publisherName(detail: CommunityPostDetail): string {
  if (detail.isAnonymous) return "익명";
  return detail.author?.nickname ?? detail.organization?.name ?? detail.school?.name ?? "";
}

const PostImage = ({ url, className }: { url: string; className: string }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className={cn("flex shrink-0 items-center justify-center bg-app-gray-100", className)}>
        <ImageIcon className="h-10 w-10 text-app-gray-400" />
      </div>
    );
  }
  return <img src={url} alt="" onError={() => setFailed(true)} className={cn("shrink-0 object-cover", className)} />;
};

/** 한 장이면 가로로 꽉 찬 200px, 여러 장이면 118px 정사각형 가로 스크롤 */
const PostImages = ({ images }: { images: string[] }) => {
  if (images.length === 0) return null;
  if (images.length === 1) return <PostImage url={images[0]} className="mt-4 h-[200px] w-full rounded-xl" />;
  return (
    <div className="mt-4 flex gap-2 overflow-x-auto scrollbar-hide">
      {images.map((url, index) => (
        <PostImage key={`${index}-${url}`} url={url} className="h-[118px] w-[118px] rounded-xl" />
      ))}
    </div>
  );
};

const AuthorAvatar = ({ logoUrl }: { logoUrl: string | null }) =>
  logoUrl ? (
    <img src={logoUrl} alt="" className="h-10 w-10 shrink-0 rounded-full bg-app-gray-200 object-cover" />
  ) : (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-gray-200">
      <GraduationCap className="h-[22px] w-[22px] text-app-gray-600" />
    </span>
  );

interface PostDetailBodyProps {
  detail: CommunityPostDetail;
  isSaved: boolean;
  onLike: () => void;
  onSave: () => void;
  /** 댓글 아이콘을 누르면 바로 댓글을 쓸 수 있게 입력칸으로 보낸다. */
  onCommentClick: () => void;
}

/** 게시글 본문: 작성자 줄 · 제목 · 내용 · 사진 · 좋아요/댓글/스크랩 줄 */
const PostDetailBody = ({ detail, isSaved, onLike, onSave, onCommentClick }: PostDetailBodyProps) => (
  <div className="px-5 pb-4 pt-5">
    <div className="flex items-center">
      <AuthorAvatar logoUrl={detail.organization?.logoUrl ?? null} />
      <div className="ml-2.5 min-w-0 flex-1">
        <p className="text-title-md font-semibold text-app-gray-900">{publisherName(detail)}</p>
        <p className="mt-0.5 text-body-sm text-app-gray-500">{`${detail.timeAgo ?? ""} | 조회수 ${detail.viewCount}`}</p>
      </div>
    </div>
    <h2 className="mt-5 break-words text-title-lg font-semibold text-app-gray-900">{detail.title}</h2>
    <p className="mt-4 whitespace-pre-wrap break-words text-body-md leading-[1.5] text-app-gray-800">{detail.content}</p>
    <PostImages images={detail.imageUrls} />
    <div className="mt-5 flex items-center">
      <button
        type="button"
        aria-label={detail.isLiked ? "좋아요 취소" : "좋아요"}
        aria-pressed={detail.isLiked}
        onClick={onLike}
        className={cn(
          "flex items-center gap-1 text-body-md font-medium",
          detail.isLiked ? "text-[#FF7A66]" : "text-app-gray-800",
        )}
      >
        {detail.isLiked ? (
          <img src={likeFilledIcon} alt="" className="h-[23px] w-[23px]" />
        ) : (
          <MaskIcon src={likeIcon} size={23} className="bg-app-gray-800" />
        )}
        {detail.likeCount}
      </button>
      <button
        type="button"
        aria-label="댓글 쓰기"
        onClick={onCommentClick}
        className="ml-4 flex items-center gap-1 text-body-md font-medium text-app-gray-800"
      >
        <MaskIcon src={commentIcon} size={20} className="bg-app-gray-800" />
        {detail.commentCount}
      </button>
      <button
        type="button"
        aria-label={isSaved ? "스크랩 취소" : "스크랩"}
        aria-pressed={isSaved}
        onClick={onSave}
        className="ml-auto flex items-center"
      >
        {isSaved ? (
          <Bookmark className="h-[25px] w-[25px] fill-app-green2 text-app-green2" />
        ) : (
          <MaskIcon src={bookmarkIcon} size={25} className="bg-app-gray-800" />
        )}
      </button>
    </div>
  </div>
);

export default PostDetailBody;
