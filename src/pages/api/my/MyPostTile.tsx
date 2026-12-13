import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ImageOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppTag from "@/components/app/AppTag";
import { PostListTile, PostMetaRow } from "@/components/app/community/PostListTile";
import { fetchMyLikedPosts } from "@/lib/api/my";
import { myKeys } from "./parts";
import type { MyPostTileItem } from "./postItems";

/** 좋아요한 게시글 id. 목록에서 하트 상태를 표시하는 데 쓴다 (앱 likedPostIdsProvider). */
export function useLikedPostIds(): ReadonlySet<number> | null {
  const { data } = useQuery({
    queryKey: myKeys.likedPostIds,
    queryFn: async () => (await fetchMyLikedPosts()).map((post) => post.id),
  });
  return data ? new Set(data) : null;
}

/** 92px 썸네일. 불러오지 못하면 회색 자리 표시를 보여 준다. */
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

interface MyPostTileProps {
  item: MyPostTileItem;
  likedPostIds: ReadonlySet<number> | null;
}

/** 앱 CommunityPostTile: 카테고리 칩 · 제목 · 미리보기 · 작성자/시간/좋아요/댓글. 누르면 글 상세로 간다. */
const MyPostTile = ({ item, likedPostIds }: MyPostTileProps) => {
  const navigate = useNavigate();
  const { postId } = item;
  const isLiked = likedPostIds !== null && postId !== null && likedPostIds.has(postId);

  return (
    <PostListTile
      header={
        item.categoryLabels.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {item.categoryLabels.map((label) => (
              <AppTag key={label} className="py-[3px] text-caption-ss text-app-gray-800">
                {label}
              </AppTag>
            ))}
          </div>
        ) : undefined
      }
      title={item.title}
      preview={item.preview || null}
      meta={
        <PostMetaRow
          texts={[item.authorName, item.timeAgo].filter((value) => value !== "")}
          likeCount={item.showStats ? item.likeCount : null}
          commentCount={item.commentCount}
          isLiked={isLiked}
        />
      }
      thumbnail={item.imageUrl ? <Thumbnail url={item.imageUrl} /> : undefined}
      onClick={
        postId === null
          ? undefined
          : () => // 학교 게시글은 상세 API 가 달라 커뮤니티 화면이 `?board=school` 로 구분한다.
              navigate(`/p/community/post/${postId}${item.isSchoolPost ? "?board=school" : ""}`)
      }
    />
  );
};

export default MyPostTile;
