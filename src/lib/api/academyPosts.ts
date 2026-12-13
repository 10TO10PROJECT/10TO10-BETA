// 앱 AcademyPostsApi · AcademyPostsRepository 와 같은 호출.
//   GET    /api/academy/profile/posts                       소식 목록
//   POST   /api/academy/profile/posts                       소식 작성 (TEACHER 403)
//   GET    /api/academy/profile/posts/{id}                  소식 단건(댓글 포함, 조회수 증가)
//   PATCH  /api/academy/profile/posts/{id}                  소식 수정(바뀐 필드만)
//   DELETE /api/academy/profile/posts/{id}                  소식 삭제
//   PATCH  /api/academy/profile/posts/{id}/pin              고정 토글
//   PATCH  /api/academy/profile/posts/{id}/like             좋아요 토글
//   GET    /api/academy/profile/posts/{id}/comments         댓글 목록
//   POST   /api/academy/profile/posts/{id}/comments         댓글 작성 (답글에 답글 불가)
//   DELETE /api/academy/profile/posts/comments/{commentId}  댓글 삭제 (본인 댓글만, 아니면 403)
import { ApiError, apiRequest } from "./client";
import {
  academyPostLikeResponseSchema,
  academyPostPinResponseSchema,
  academyPostSchema,
  academyPostsResponseSchema,
  parseAcademyPostComment,
  parseAcademyPostComments,
  parseAcademyPostDetail,
  type AcademyPost,
  type AcademyPostComment,
  type CreateAcademyPostRequest,
  type UpdateAcademyPostRequest,
} from "./academyPostsModels";

export * from "./academyPostsModels";

const POSTS_PATH = "/api/academy/profile/posts";
const DETAIL_PARSE_ERROR_MESSAGE = "소식을 불러오지 못했어요.";

export async function fetchAcademyPosts(): Promise<AcademyPost[]> {
  return academyPostsResponseSchema.parse(await apiRequest(POSTS_PATH)).posts;
}

/** 이미지가 없으면 `imageUrls` 를, 지점을 모르면 `branchId` 를 뺀다. */
export async function createAcademyPost(request: CreateAcademyPostRequest): Promise<AcademyPost> {
  const body = {
    title: request.title,
    content: request.content,
    type: request.type,
    ...(request.imageUrls.length > 0 ? { imageUrls: request.imageUrls } : {}),
    ...(request.branchId === null ? {} : { branchId: request.branchId }),
  };
  return academyPostSchema.parse(await apiRequest(POSTS_PATH, { method: "POST", body }));
}

/** 바뀐 필드만 보낸다(없는 값은 보내지 않음). */
export async function updateAcademyPost(id: number, request: UpdateAcademyPostRequest): Promise<AcademyPost> {
  const body = Object.fromEntries(Object.entries(request).filter(([, value]) => value !== undefined && value !== null));
  return academyPostSchema.parse(await apiRequest(`${POSTS_PATH}/${id}`, { method: "PATCH", body }));
}

export async function deleteAcademyPost(id: number): Promise<void> {
  await apiRequest(`${POSTS_PATH}/${id}`, { method: "DELETE" });
}

/** 고정 여부를 뒤집고 바뀐 고정 여부를 돌려준다. */
export async function toggleAcademyPostPin(id: number): Promise<boolean> {
  const data = await apiRequest(`${POSTS_PATH}/${id}/pin`, { method: "PATCH" });
  return academyPostPinResponseSchema.parse(data).isPinned;
}

/** 소식 단건(댓글 포함). 서버가 조회수를 올린다. */
export async function fetchAcademyPost(id: number): Promise<AcademyPost> {
  const post = parseAcademyPostDetail(await apiRequest(`${POSTS_PATH}/${id}`), id);
  if (post === null) throw new ApiError(DETAIL_PARSE_ERROR_MESSAGE, null);
  return post;
}

/** 좋아요를 뒤집고 바뀐 좋아요 여부를 돌려준다. */
export async function toggleAcademyPostLike(id: number): Promise<boolean> {
  const data = await apiRequest(`${POSTS_PATH}/${id}/like`, { method: "PATCH" });
  return academyPostLikeResponseSchema.parse(data).isLiked;
}

/** 댓글 목록(답글은 트리) */
export async function fetchAcademyPostComments(id: number): Promise<AcademyPostComment[]> {
  return parseAcademyPostComments(await apiRequest(`${POSTS_PATH}/${id}/comments`));
}

/**
 * 댓글(답글이면 parentCommentId)을 작성한다. 응답 스키마가 명세에 없어
 * 읽을 수 있으면 작성된 댓글을, 아니면 null 을 돌려준다.
 */
export async function createAcademyPostComment(
  postId: number,
  content: string,
  parentCommentId: number | null = null,
): Promise<AcademyPostComment | null> {
  const body = { content, ...(parentCommentId === null ? {} : { parentCommentId }) };
  const data = await apiRequest(`${POSTS_PATH}/${postId}/comments`, { method: "POST", body });
  const wrapped =
    typeof data === "object" && data !== null && !Array.isArray(data)
      ? ((data as Record<string, unknown>).comment ?? (data as Record<string, unknown>).data)
      : null;
  return parseAcademyPostComment(typeof wrapped === "object" && wrapped !== null ? wrapped : data);
}

/** 본인 댓글만 지울 수 있다(아니면 403). */
export async function deleteAcademyPostComment(commentId: number): Promise<void> {
  await apiRequest(`${POSTS_PATH}/comments/${commentId}`, { method: "DELETE" });
}
