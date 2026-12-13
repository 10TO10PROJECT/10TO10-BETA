// 학부모 커뮤니티 API. 앱 ParentCommunityApi / ParentCommunityRepository 와 같은 경로·쿼리·본문이다.
import { z } from "zod";
import { apiRequest } from "./client";
import {
  createCommentResponseSchema,
  createPostResponseSchema,
  listOf,
  mainResponseSchema,
  postDetailSchema,
  postsResponseSchema,
  schoolsResponseSchema,
  toggleLikeResponseSchema,
  toggleSaveResponseSchema,
  type CommunityMainResponse,
  type CommunityPostDetail,
  type CommunityPostsResponse,
  type CommunitySchool,
  type CommunitySearchType,
  type CreateCommentResponse,
  type CreatePostInput,
} from "./communityModels";

const BASE = "/api/parent/community";
const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;

/** 앱 요청 모델처럼 이미지가 없으면 imageUrls 를 보내지 않는다. */
function postBody(input: CreatePostInput): Record<string, unknown> {
  const base = { title: input.title, content: input.content, isAnonymous: input.isAnonymous };
  return input.imageUrls.length > 0 ? { ...base, imageUrls: input.imageUrls } : base;
}

function blankToUndefined(value: string | undefined): string | undefined {
  return value === undefined || value.trim() === "" ? undefined : value;
}

/** 커뮤니티 메인 (자유게시판 미리보기 + 내 학교 게시판) */
export async function fetchCommunityMain(): Promise<CommunityMainResponse> {
  return mainResponseSchema.parse(await apiRequest(BASE));
}

/** 학원 커뮤니티 게시판 목록 */
export async function fetchAcademyPosts(academyId?: number): Promise<CommunityPostsResponse> {
  const data = await apiRequest(`${BASE}/academy-posts`, {
    query: { page: DEFAULT_PAGE, pageSize: DEFAULT_PAGE_SIZE, academyId },
  });
  return postsResponseSchema.parse(data);
}

/** 자유게시판 목록 */
export async function fetchFreePosts(): Promise<CommunityPostsResponse> {
  const data = await apiRequest(`${BASE}/free-posts`, {
    query: { page: DEFAULT_PAGE, pageSize: DEFAULT_PAGE_SIZE },
  });
  return postsResponseSchema.parse(data);
}

/** 학교별 게시판 목록 */
export async function fetchSchoolPosts(schoolId: number): Promise<CommunityPostsResponse> {
  const data = await apiRequest(`${BASE}/school-posts`, {
    query: { schoolId, page: DEFAULT_PAGE, pageSize: DEFAULT_PAGE_SIZE },
  });
  return postsResponseSchema.parse(data);
}

/** 자유게시판 글 작성. 새 글 id 를 돌려준다. */
export async function createFreePost(input: CreatePostInput): Promise<number> {
  const data = await apiRequest(`${BASE}/free-posts`, { method: "POST", body: postBody(input) });
  return createPostResponseSchema.parse(data).id;
}

/** 학교별 게시판 글 작성. 새 글 id 를 돌려준다. */
export async function createSchoolPost(schoolId: number, input: CreatePostInput): Promise<number> {
  const data = await apiRequest(`${BASE}/school-posts`, {
    method: "POST",
    body: { schoolId, ...postBody(input) },
  });
  return createPostResponseSchema.parse(data).id;
}

export async function fetchFreePostDetail(id: number): Promise<CommunityPostDetail> {
  return postDetailSchema.parse(await apiRequest(`${BASE}/free-posts/${id}`));
}

export async function fetchSchoolPostDetail(id: number): Promise<CommunityPostDetail> {
  return postDetailSchema.parse(await apiRequest(`${BASE}/school-posts/${id}`));
}

/** 구독 학교 목록 */
export async function fetchSubscribedSchools(): Promise<CommunitySchool[]> {
  return schoolsResponseSchema.parse(await apiRequest(`${BASE}/schools`)).schools;
}

export interface SchoolSearchParams {
  q?: string;
  region?: string;
  schoolType?: string;
}

/** 학교 추가 화면 검색. 비어 있는 조건은 보내지 않는다. */
export async function searchCommunitySchools(params: SchoolSearchParams): Promise<CommunitySchool[]> {
  const data = await apiRequest(`${BASE}/schools/search`, {
    query: {
      q: blankToUndefined(params.q)?.trim(),
      region: blankToUndefined(params.region),
      schoolType: blankToUndefined(params.schoolType),
    },
  });
  return schoolsResponseSchema.parse(data).schools;
}

export async function subscribeSchool(schoolId: number): Promise<void> {
  await apiRequest(`${BASE}/schools`, { method: "POST", body: { schoolId } });
}

export async function unsubscribeSchool(schoolId: number): Promise<void> {
  await apiRequest(`${BASE}/schools/${schoolId}`, { method: "DELETE" });
}

/** 커뮤니티 통합 검색 (학원/학부모 필터) */
export async function searchCommunity(q: string, type: CommunitySearchType = "ALL"): Promise<CommunityPostsResponse> {
  return postsResponseSchema.parse(await apiRequest(`${BASE}/search`, { query: { q, type } }));
}

export async function toggleLike(postId: number): Promise<boolean> {
  const data = await apiRequest(`${BASE}/posts/${postId}/like`, { method: "POST" });
  return toggleLikeResponseSchema.parse(data).isLiked;
}

export async function toggleSave(postId: number): Promise<boolean> {
  const data = await apiRequest(`${BASE}/posts/${postId}/save`, { method: "POST" });
  return toggleSaveResponseSchema.parse(data).isSaved;
}

/** 댓글 / 답글 작성. 답글이면 parentCommentId 를 함께 보낸다. */
export async function createComment(
  postId: number,
  content: string,
  parentCommentId?: number | null,
): Promise<CreateCommentResponse> {
  const body = parentCommentId == null ? { content } : { content, parentCommentId };
  const data = await apiRequest(`${BASE}/posts/${postId}/comments`, { method: "POST", body });
  return createCommentResponseSchema.parse(data);
}

export async function deleteComment(commentId: number): Promise<void> {
  await apiRequest(`${BASE}/comments/${commentId}`, { method: "DELETE" });
}

export async function deletePost(postId: number): Promise<void> {
  await apiRequest(`${BASE}/posts/${postId}`, { method: "DELETE" });
}

const likedPostsSchema = z.object({ posts: listOf(z.object({ id: z.number() }).passthrough()) });

/**
 * 좋아요한 게시글 id 목록 (`GET /api/parent/my/liked-posts`).
 * 앱 likedPostIdsProvider 처럼 목록·상세의 하트 상태를 맞추는 데만 쓴다.
 */
export async function fetchLikedPostIds(): Promise<number[]> {
  const data = await apiRequest("/api/parent/my/liked-posts");
  return likedPostsSchema.parse(data).posts.map((post) => post.id);
}
