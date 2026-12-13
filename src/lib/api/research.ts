// 앱(10TO10-FE) `features/research/data/research_repository.dart` 중 상세 화면·프로필 안내가 쓰는 호출.
//   GET    /api/v2/feed/:id
//   PUT    /api/v2/feed/:id/like                    { liked }
//   GET    /api/v2/feed/:id/comments?cursor=&limit=20
//   POST   /api/v2/feed/:id/comments                { body, parentId? }
//   DELETE /api/v2/feed/:id/comments/:commentId
//   GET    /api/v2/seminars/:kind/:id
//   POST   /api/v2/seminars/external/:id/open
//   GET    /api/v2/research/profile?childId=
//   PUT    /api/v2/research/profile                 { childId?, grade, gradeAcademicYear }
//   GET    /api/users/me/children
import { z } from "zod";
import { apiRequest } from "./client";
import {
  articleDetailSchema,
  commentPageSchema,
  commentSchema,
  interactionSchema,
  parseExternalOpenResult,
  researchProfileSchema,
  seminarDetailSchema,
  type ArticleDetail,
  type ArticleInteraction,
  type ExternalOpenResult,
  type ResearchComment,
  type ResearchProfile,
  type SeminarDetail,
  type SeminarRef,
} from "./researchModels";

export * from "./researchModels";

const COMMENT_PAGE_SIZE = 20;

const feedPath = (articleId: string) => `/api/v2/feed/${encodeURIComponent(articleId)}`;

export interface CommentPage {
  items: ResearchComment[];
  nextCursor: string | null;
}

export async function fetchArticle(articleId: string): Promise<ArticleDetail> {
  return articleDetailSchema.parse(await apiRequest(feedPath(articleId)));
}

export async function setArticleLiked(articleId: string, liked: boolean): Promise<ArticleInteraction> {
  const data = await apiRequest(`${feedPath(articleId)}/like`, { method: "PUT", body: { liked } });
  return interactionSchema.parse(data);
}

export async function fetchComments(articleId: string, cursor: string | null): Promise<CommentPage> {
  const data = await apiRequest(`${feedPath(articleId)}/comments`, {
    query: { cursor, limit: COMMENT_PAGE_SIZE },
  });
  const page = commentPageSchema.parse(data);
  return { items: page.items, nextCursor: page.nextCursor ?? null };
}

export async function createComment(
  articleId: string,
  body: string,
  parentId: string | null,
): Promise<ResearchComment> {
  const data = await apiRequest(`${feedPath(articleId)}/comments`, {
    method: "POST",
    body: parentId === null ? { body } : { body, parentId },
  });
  return commentSchema.parse(data);
}

export async function deleteComment(articleId: string, commentId: string): Promise<void> {
  await apiRequest(`${feedPath(articleId)}/comments/${encodeURIComponent(commentId)}`, { method: "DELETE" });
}

export async function fetchSeminar(ref: SeminarRef): Promise<SeminarDetail> {
  const data = await apiRequest(`/api/v2/seminars/${ref.kind}/${encodeURIComponent(String(ref.id))}`);
  return seminarDetailSchema.parse(data);
}

/** 외부 신청 이동을 서버에 알리고, 검증된 목적지 주소를 받는다. 응답이 조건에 맞지 않으면 던진다. */
export async function openExternalSeminar(externalId: string): Promise<ExternalOpenResult> {
  const data = await apiRequest(`/api/v2/seminars/external/${encodeURIComponent(externalId)}/open`, {
    method: "POST",
  });
  return parseExternalOpenResult(data);
}

export async function fetchResearchProfile(childId: number | null = null): Promise<ResearchProfile> {
  return researchProfileSchema.parse(await apiRequest("/api/v2/research/profile", { query: { childId } }));
}

export interface ConfirmProfileParams {
  childId: number | null;
  grade: string;
  gradeAcademicYear: number;
}

export async function confirmResearchProfile(params: ConfirmProfileParams): Promise<void> {
  const { childId, grade, gradeAcademicYear } = params;
  await apiRequest("/api/v2/research/profile", {
    method: "PUT",
    body: childId === null ? { grade, gradeAcademicYear } : { childId, grade, gradeAcademicYear },
  });
}

const childrenSchema = z.object({
  children: z.array(z.object({ id: z.number() }).passthrough()).catch([]),
});

/** 등록된 자녀 수. 안내 문구를 보여 줄지 정하는 데만 쓴다. */
export async function fetchChildCount(): Promise<number> {
  return childrenSchema.parse(await apiRequest("/api/users/me/children")).children.length;
}
