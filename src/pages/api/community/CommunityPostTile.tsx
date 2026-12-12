import { useState } from "react";
import { ImageOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PostListTile, PostMetaRow } from "@/components/app/community/PostListTile";
import { communityPaths, type CommunityPostItem } from "./postItem";
import { useLikedPostIds } from "./queries";

interface CommunityPostTileProps {
  post: CommunityPostItem;
  /** 상세로 이동할 때 학교별 게시글 상세 API 를 쓸지 여부 */
  isSchoolPost?: boolean;
  /** true 면 사진이 없을 때 미리보기를 4줄까지 보여준다(기본은 항상 2줄). */
  expandPreviewWithoutImage?: boolean;
}

/** 카테고리 칩 (앱 AppTag: caption 10px Medium, gray800, 좌우 8·상하 3) */
export const CategoryChips = ({ labels }: { labels: string[] }) => (
  <div className="flex flex-wrap gap-1">
    {labels.map((label) => (
      <span
        key={label}
        className="rounded bg-app-gray-50 px-2 py-[3px] text-caption-ss font-medium text-app-gray-800"
      >
        {label}
      </span>
    ))}
  </div>
);

const Thumbnail = ({ url }: { url: string }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="flex h-[92px] w-[92px] items-center justify-center rounded-lg bg-app-gray-100">
        <ImageOff className="h-7 w-7 text-app-gray-300" />
      </div>
    );
  }
  return (
    <img
      src={url}
      alt=""
      onError={() => setFailed(true)}
      className="h-[92px] w-[92px] rounded-lg object-cover"
    />
  );
};

/**
 * 게시글 목록 타일 (카테고리 칩 · 제목 · 미리보기 · 작성자/시간/좋아요/댓글, 사진 있으면 오른쪽 썸네일).
 * 좋아요 여부는 좋아요한 글 목록으로 표시하고, 아직 받지 못했으면 목록 응답의 isLiked 를 쓴다.
 */
const CommunityPostTile = ({
  post,
  isSchoolPost = false,
  expandPreviewWithoutImage = false,
}: CommunityPostTileProps) => {
  const navigate = useNavigate();
  const likedIds = useLikedPostIds();
  const isLiked = likedIds !== null ? likedIds.has(post.id) : (post.isLiked ?? false);
  // 상세에서 좋아요를 바꾼 뒤 목록 응답이 아직 옛 값이면 수를 맞춰 보여준다.
  const likeCount =
    post.isLiked === null || isLiked === post.isLiked
      ? post.likeCount
      : Math.max(0, post.likeCount + (isLiked ? 1 : -1));
  const hasImage = post.imageUrl !== null && post.imageUrl.length > 0;

  return (
    <PostListTile
      header={post.categoryLabels.length > 0 ? <CategoryChips labels={post.categoryLabels} /> : undefined}
      title={post.title}
      preview={post.preview.length > 0 ? post.preview : null}
      previewMaxLines={expandPreviewWithoutImage && !hasImage ? 4 : 2}
      meta={
        <PostMetaRow
          texts={[post.displayName, post.timeAgo].filter((text) => text.length > 0)}
          likeCount={likeCount}
          commentCount={post.commentCount}
          isLiked={isLiked}
        />
      }
      thumbnail={hasImage && post.imageUrl ? <Thumbnail url={post.imageUrl} /> : undefined}
      onClick={() => navigate(communityPaths.post(post.id, isSchoolPost))}
    />
  );
};

export default CommunityPostTile;
