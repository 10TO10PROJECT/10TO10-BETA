// 커뮤니티 화면이 함께 쓰는 조회 훅. 앱 parent_community_repository.dart 의 provider 들에 해당한다.
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { fetchMe } from "@/lib/api/auth";
import {
  fetchAcademyPosts,
  fetchCommunityMain,
  fetchFreePostDetail,
  fetchFreePosts,
  fetchLikedPostIds,
  fetchSchoolPostDetail,
  fetchSchoolPosts,
  fetchSubscribedSchools,
  searchCommunity,
} from "@/lib/api/community";
import type { CommunitySearchType } from "@/lib/api/communityModels";

const ROOT = ["api", "community"] as const;

export const communityKeys = {
  /** 글·댓글 목록과 상세 전체 (차단·삭제 뒤 한꺼번에 다시 받을 때) */
  content: [...ROOT, "content"] as const,
  main: [...ROOT, "content", "main"] as const,
  academyPosts: [...ROOT, "content", "academy-posts"] as const,
  freePosts: [...ROOT, "content", "free-posts"] as const,
  schoolPosts: (schoolId: number) => [...ROOT, "content", "school-posts", schoolId] as const,
  search: (q: string, type: CommunitySearchType) => [...ROOT, "content", "search", q, type] as const,
  detail: (isSchoolPost: boolean, postId: number) =>
    [...ROOT, "content", "detail", isSchoolPost ? "school" : "free", postId] as const,
  subscribedSchools: [...ROOT, "subscribed-schools"] as const,
  likedPostIds: [...ROOT, "liked-post-ids"] as const,
  blockedUsers: [...ROOT, "blocked-users"] as const,
  me: [...ROOT, "me"] as const,
};

/** 차단·해제처럼 보이는 글·댓글이 바뀌었을 때 커뮤니티 목록과 상세를 다시 받게 한다. */
export function invalidateCommunityContent(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: communityKeys.content });
}

export const useCommunityMain = () => useQuery({ queryKey: communityKeys.main, queryFn: fetchCommunityMain });

export const useAcademyPosts = () =>
  useQuery({ queryKey: communityKeys.academyPosts, queryFn: () => fetchAcademyPosts() });

/** schoolId 가 null 이면 자유게시판, 있으면 그 학교 게시판 */
export const useBoardPosts = (schoolId: number | null) =>
  useQuery({
    queryKey: schoolId === null ? communityKeys.freePosts : communityKeys.schoolPosts(schoolId),
    queryFn: () => (schoolId === null ? fetchFreePosts() : fetchSchoolPosts(schoolId)),
  });

export const usePostDetail = (postId: number, isSchoolPost: boolean) =>
  useQuery({
    queryKey: communityKeys.detail(isSchoolPost, postId),
    queryFn: () => (isSchoolPost ? fetchSchoolPostDetail(postId) : fetchFreePostDetail(postId)),
    enabled: Number.isFinite(postId),
  });

export const useCommunitySearch = (q: string | null, type: CommunitySearchType) =>
  useQuery({
    queryKey: communityKeys.search(q ?? "", type),
    queryFn: () => searchCommunity(q ?? "", type),
    enabled: q !== null,
  });

export const useSubscribedSchools = (enabled: boolean) =>
  useQuery({ queryKey: communityKeys.subscribedSchools, queryFn: fetchSubscribedSchools, enabled });

const toIdSet = (ids: number[]): ReadonlySet<number> => new Set(ids);

/** 좋아요한 게시글 id. 아직 받지 못했으면 null. */
export function useLikedPostIds(): ReadonlySet<number> | null {
  const { data } = useQuery({
    queryKey: communityKeys.likedPostIds,
    queryFn: fetchLikedPostIds,
    select: toIdSet,
  });
  return data ?? null;
}

const ME_STALE_MS = 5 * 60 * 1000;

/** 로그인한 내 사용자 id. 아직 모르면 null. */
export function useMyUserId(): number | null {
  const { data } = useQuery({ queryKey: communityKeys.me, queryFn: fetchMe, staleTime: ME_STALE_MS });
  return data?.id ?? null;
}

export { useQueryClient };
