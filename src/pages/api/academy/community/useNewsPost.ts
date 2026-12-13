// 소식 상세의 글 상태: 넘겨받은 글 → 단건 조회 병합, 좋아요, 고정, 삭제 (앱 _AcademyNewsDetailPageState 의 글 부분).
import { useEffect, useRef, useState } from "react";
import { useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  deleteAcademyPost,
  toggleAcademyPostLike,
  toggleAcademyPostPin,
  type AcademyPost,
} from "@/lib/api/academyPosts";
import { apiErrorMessage } from "@/lib/api/client";
import { getAcademyPostPreview, invalidateAcademyPosts, setAcademyPostPreview } from "./queries";

const PIN_ERROR_MESSAGE = "고정 상태를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.";
const DELETE_ERROR_MESSAGE = "삭제하지 못했어요. 잠시 후 다시 시도해 주세요.";
const LIKE_ERROR_MESSAGE = "좋아요 처리에 실패했어요.";

/**
 * 단건 응답을 미리보기(목록에서 넘겨받은 글)에 병합한다. 단건 값을 우선하고,
 * 비었거나 없는 값은 미리보기 값을 쓴다. 고정 여부는 지금 화면 값을 유지한다.
 */
function mergeDetail(detail: AcademyPost, preview: AcademyPost | null): AcademyPost {
  if (preview === null) return detail;
  return {
    id: preview.id,
    title: detail.title === "" ? preview.title : detail.title,
    content: detail.content === "" ? preview.content : detail.content,
    isPinned: preview.isPinned,
    type: detail.type ?? preview.type,
    imageUrls: detail.hasImageUrls ? detail.imageUrls : preview.imageUrls,
    hasImageUrls: detail.hasImageUrls || preview.hasImageUrls,
    branchId: detail.branchId ?? preview.branchId,
    createdAt: detail.createdAt ?? preview.createdAt,
    updatedAt: detail.updatedAt ?? preview.updatedAt,
    likeCount: detail.likeCount ?? preview.likeCount,
    commentCount: detail.commentCount ?? preview.commentCount,
    viewCount: detail.viewCount ?? preview.viewCount,
    isLiked: detail.isLiked ?? preview.isLiked,
    comments: detail.comments ?? preview.comments,
  };
}

/** liked 로 바꾼 글. 좋아요 수를 알면 prevLiked·prevCount 기준으로 맞춘다. */
function withLike(post: AcademyPost, liked: boolean, prevLiked: boolean, prevCount: number | null): AcademyPost {
  const delta = liked === prevLiked ? 0 : liked ? 1 : -1;
  return { ...post, isLiked: liked, likeCount: prevCount === null ? post.likeCount : Math.max(0, prevCount + delta) };
}

export interface NewsPostState {
  /** 화면에 보여 줄 글. 넘겨받은 글도 없고 단건 조회도 아직이면 null */
  post: AcademyPost | null;
  /** 고정·삭제 요청 중. 메뉴와 뒤로가기를 막는다. */
  isBusy: boolean;
  toggleLike: () => Promise<void>;
  togglePin: () => Promise<void>;
  /** 삭제에 성공하면 true (화면을 닫는다) */
  deletePost: () => Promise<boolean>;
}

export function useNewsPost(postId: number, detailQuery: UseQueryResult<AcademyPost>): NewsPostState {
  const queryClient = useQueryClient();
  const [post, setPost] = useState<AcademyPost | null>(() => getAcademyPostPreview(queryClient, postId));
  const [isBusy, setIsBusy] = useState(false);
  const isTogglingLikeRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // 단건 조회가 끝날 때마다 화면의 글에 병합한다.
  const { data: detail, isFetching, dataUpdatedAt } = detailQuery;
  useEffect(() => {
    if (isFetching || detail === undefined) return;
    setPost((current) => mergeDetail(detail, current));
  }, [detail, isFetching, dataUpdatedAt]);

  // 수정 화면이 지금 글을 이어받을 수 있게 캐시에 맞춰 둔다.
  useEffect(() => {
    if (post !== null) setAcademyPostPreview(queryClient, post);
  }, [queryClient, post]);

  const showError = (error: unknown, fallback: string) => {
    if (isMountedRef.current) toast(apiErrorMessage(error, fallback));
  };

  /**
   * 바로 바꿔 보여 주고(낙관적), 응답의 좋아요 여부로 확정한다. 실패하면 되돌린다.
   * 처음 좋아요 여부를 몰랐으면(null) 응답의 반대를 원래 상태로 보고 개수를 맞춘다.
   */
  const toggleLike = async () => {
    if (post === null || isTogglingLikeRef.current) return;
    const knownLiked = post.isLiked;
    const prevLiked = knownLiked ?? false;
    const prevCount = post.likeCount;
    isTogglingLikeRef.current = true;
    setPost((current) => current && withLike(current, !prevLiked, prevLiked, prevCount));
    try {
      const isLiked = await toggleAcademyPostLike(post.id);
      void invalidateAcademyPosts(queryClient);
      setPost((current) => current && withLike(current, isLiked, knownLiked ?? !isLiked, prevCount));
    } catch (error: unknown) {
      setPost((current) => current && withLike(current, prevLiked, prevLiked, prevCount));
      showError(error, LIKE_ERROR_MESSAGE);
    } finally {
      isTogglingLikeRef.current = false;
    }
  };

  const togglePin = async () => {
    if (post === null) return;
    setIsBusy(true);
    try {
      const isPinned = await toggleAcademyPostPin(post.id);
      void invalidateAcademyPosts(queryClient);
      setPost((current) => current && { ...current, isPinned });
    } catch (error: unknown) {
      showError(error, PIN_ERROR_MESSAGE);
    } finally {
      setIsBusy(false);
    }
  };

  const deletePost = async (): Promise<boolean> => {
    if (post === null) return false;
    setIsBusy(true);
    try {
      await deleteAcademyPost(post.id);
      void invalidateAcademyPosts(queryClient);
      return true;
    } catch (error: unknown) {
      showError(error, DELETE_ERROR_MESSAGE);
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  return { post, isBusy, toggleLike, togglePin, deletePost };
}
