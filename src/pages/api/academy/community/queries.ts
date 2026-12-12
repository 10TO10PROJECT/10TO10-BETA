// 학원 커뮤니티 화면이 함께 쓰는 조회 키·훅. 앱 academy_posts_repository.dart 의 provider 들에 해당한다.
import { useQuery, type QueryClient, type UseQueryResult } from "@tanstack/react-query";
import { fetchAcademyPost, fetchAcademyPosts, type AcademyPost } from "@/lib/api/academyPosts";
import { fetchMe } from "@/lib/api/auth";
import { ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS, academyKeys } from "../shared";

const ROOT = [...academyKeys.all, "community"] as const;

export const academyPostKeys = {
  /** GET /api/academy/profile/posts — 작성·수정·삭제·고정, 좋아요·댓글 변경 뒤 무효화한다. */
  list: [...ROOT, "posts"] as const,
  /** GET /api/academy/profile/posts/{id} */
  detail: (postId: number) => [...ROOT, "post", postId] as const,
  /** 화면 사이에 넘기는 글(앱에서 Navigator 로 주고받는 AcademyPost). 서버 조회 없이 캐시에만 둔다. */
  preview: (postId: number) => [...ROOT, "preview", postId] as const,
  me: [...ROOT, "me"] as const,
};

export const academyCommunityPaths = {
  root: "/admin/community",
  detail: (postId: number) => `/admin/community/news/${postId}`,
  write: "/admin/community/write",
  edit: (postId: number) => `/admin/community/write?postId=${postId}`,
};

/** 앱 FutureProvider 처럼 한 번 받은 목록은 무효화할 때까지 그대로 쓴다. */
const LIST_QUERY_OPTIONS = { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } as const;

/** 학원 소식 목록 (앱 academyPostsProvider) */
export function useAcademyPosts(): UseQueryResult<AcademyPost[]> {
  return useQuery({ queryKey: academyPostKeys.list, queryFn: fetchAcademyPosts, ...LIST_QUERY_OPTIONS });
}

/** 소식 단건(댓글 포함). 상세를 열 때마다 새로 조회한다(조회수 증가). 앱 academyPostDetailProvider */
export function useAcademyPostDetail(postId: number): UseQueryResult<AcademyPost> {
  return useQuery({
    queryKey: academyPostKeys.detail(postId),
    queryFn: () => fetchAcademyPost(postId),
    enabled: Number.isFinite(postId),
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });
}

/** 로그인한 사용자 id (앱 currentUserProvider). 내 댓글 판정에 쓴다. 아직 못 받았으면 null */
export function useMyUserId(): number | null {
  const meQuery = useQuery({ queryKey: academyPostKeys.me, queryFn: fetchMe, ...LIST_QUERY_OPTIONS });
  return meQuery.data?.id ?? null;
}

export function invalidateAcademyPosts(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: academyPostKeys.list });
}

/** 다음 화면에 넘길 글을 캐시에 둔다(앱의 화면 인자·pop 결과). */
export function setAcademyPostPreview(queryClient: QueryClient, post: AcademyPost): void {
  queryClient.setQueryData(academyPostKeys.preview(post.id), post);
}

/** 넘겨받은 글. 없으면 목록 캐시에서 찾고, 그것도 없으면(새로고침 등) null. */
export function getAcademyPostPreview(queryClient: QueryClient, postId: number): AcademyPost | null {
  const preview = queryClient.getQueryData<AcademyPost>(academyPostKeys.preview(postId));
  if (preview) return preview;
  const posts = queryClient.getQueryData<AcademyPost[]>(academyPostKeys.list);
  return posts?.find((post) => post.id === postId) ?? null;
}
