// 앱 features/academy/data/models/academy_post.dart 의 모델.
// 응답 스키마가 명세에 없어 앱과 같은 수준으로 느슨하게 읽는다(키 이름이 달라도, 값이 없어도 받아들인다).
import { z } from "zod";

/** 학원 소식 분류. 서버 `type` (기본 NOTICE) */
export const ACADEMY_POST_TYPES = [
  { apiValue: "NOTICE", label: "공지" },
  { apiValue: "COMMUNITY", label: "설명회" },
  { apiValue: "EVENT", label: "이벤트" },
] as const;

export type AcademyPostType = (typeof ACADEMY_POST_TYPES)[number]["apiValue"];

export const DEFAULT_ACADEMY_POST_TYPE: AcademyPostType = "NOTICE";

const ANONYMOUS_NAME = "익명";

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** 앱 readInt: 숫자 또는 숫자 문자열을 정수로 읽는다. */
function readInt(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? Math.trunc(value) : null;
  if (typeof value === "string" && /^[+-]?\d+$/.test(value.trim())) return Number.parseInt(value, 10);
  return null;
}

/** 앱 readLocalDateTime: 읽을 수 있는 시각이면 원래 문자열을, 아니면 null. */
function readDateTime(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const textValue = String(value);
  return Number.isNaN(new Date(textValue).getTime()) ? null : textValue;
}

function readStringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

function readText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function readOptionalBool(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

/** 알 수 없는 값이면 null */
function readPostType(value: unknown): AcademyPostType | null {
  return ACADEMY_POST_TYPES.find((type) => type.apiValue === value)?.apiValue ?? null;
}

export function academyPostTypeLabel(type: AcademyPostType): string {
  return ACADEMY_POST_TYPES.find((option) => option.apiValue === type)?.label ?? "";
}

/** 소식 댓글. 답글은 replies 에 담고, 답글에는 다시 답글을 달 수 없다. */
export interface AcademyPostComment {
  id: number;
  content: string;
  /** `author.nickname|author.name|authorName|nickname|name|staff.name|organization.name|academyName`, 없으면 익명 */
  authorName: string;
  /** `author.id|userId|authorId`. 내 댓글 판정에 쓴다. */
  authorId: number | null;
  /** 서버가 내려 준 내 댓글 여부. 있으면 authorId 보다 우선한다. */
  isMine: boolean | null;
  /** 답글이면 부모 댓글 id (`parentCommentId|parentId`) */
  parentCommentId: number | null;
  /** `isDeleted` 가 true 이거나 `deletedAt` 이 있으면 삭제된 댓글 */
  isDeleted: boolean;
  createdAt: string | null;
  replies: AcademyPostComment[];
}

/** myUserId 가 쓴 댓글인지. `isMine` 이 오면 그 값을, 아니면 작성자 id 를 비교한다. */
export function isAcademyCommentMine(comment: AcademyPostComment, myUserId: number | null): boolean {
  return comment.isMine ?? (myUserId !== null && comment.authorId === myUserId);
}

function nonBlank(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function readAuthorName(data: Json): string {
  const author = isRecord(data.author) ? data.author : null;
  const staff = isRecord(data.staff) ? data.staff : null;
  const organization = isRecord(data.organization) ? data.organization : null;
  return (
    (author ? (nonBlank(author.nickname) ?? nonBlank(author.name)) : null) ??
    nonBlank(data.authorName) ??
    nonBlank(data.nickname) ??
    nonBlank(data.name) ??
    (staff ? nonBlank(staff.name) : null) ??
    (organization ? nonBlank(organization.name) : null) ??
    nonBlank(data.academyName) ??
    ANONYMOUS_NAME
  );
}

/** 객체가 아니거나 id 가 없으면 null */
export function parseAcademyPostComment(data: unknown): AcademyPostComment | null {
  if (!isRecord(data)) return null;
  const id = readInt(data.id);
  if (id === null) return null;
  const author = isRecord(data.author) ? data.author : null;
  return {
    id,
    content: readText(data.content),
    authorName: readAuthorName(data),
    authorId: (author ? readInt(author.id) : null) ?? readInt(data.userId) ?? readInt(data.authorId),
    isMine: readOptionalBool(data.isMine),
    parentCommentId: readInt(data.parentCommentId) ?? readInt(data.parentId),
    isDeleted: data.isDeleted === true || (data.deletedAt !== null && data.deletedAt !== undefined),
    createdAt: readDateTime(data.createdAt),
    replies: Array.isArray(data.replies) ? parseComments(data.replies) : [],
  };
}

function parseComments(list: readonly unknown[]): AcademyPostComment[] {
  return list.map(parseAcademyPostComment).filter((comment): comment is AcademyPostComment => comment !== null);
}

const COMMENT_LIST_KEYS = ["comments", "items", "data", "list"] as const;

/**
 * 댓글 목록 응답을 트리로 읽는다. 배열 자체 또는 `comments|items|data|list` 키의 배열을 받고,
 * 답글이 `replies` 로 중첩돼 오든 `parentCommentId` 로 평면에 섞여 오든 부모 댓글 아래로 모은다.
 * 목록 모양이 아니면 null.
 */
export function tryParseAcademyPostComments(data: unknown): AcademyPostComment[] | null {
  const list = isRecord(data) ? COMMENT_LIST_KEYS.map((key) => data[key]).find(Array.isArray) : data;
  if (!Array.isArray(list)) return null;
  const parsed = parseComments(list);

  const rootIds = new Set(parsed.filter((c) => c.parentCommentId === null).map((c) => c.id));
  const isFlatReply = (c: AcademyPostComment) => c.parentCommentId !== null && rootIds.has(c.parentCommentId);
  const flatReplies = parsed.filter(isFlatReply);
  return parsed
    .filter((c) => !isFlatReply(c))
    .map((root) => ({
      ...root,
      replies: [
        ...root.replies,
        ...flatReplies.filter(
          (reply) => reply.parentCommentId === root.id && !root.replies.some((r) => r.id === reply.id),
        ),
      ],
    }));
}

/** 목록 모양이 아니면 빈 목록 */
export function parseAcademyPostComments(data: unknown): AcademyPostComment[] {
  return tryParseAcademyPostComments(data) ?? [];
}

/**
 * 학원 소식 글. 개수·좋아요 여부는 응답에 없으면 null 로 남겨 "0" 과 구분한다.
 */
export interface AcademyPost {
  id: number;
  title: string;
  content: string;
  /** 상단 고정 여부. 목록은 고정 글이 먼저 온다. */
  isPinned: boolean;
  /** 분류. 응답에 없거나 알 수 없는 값이면 null */
  type: AcademyPostType | null;
  imageUrls: string[];
  /** 응답에 이미지 목록이 있었는지. false 면 imageUrls 는 빈 값으로 채운 것이다. */
  hasImageUrls: boolean;
  /** 게시 지점. `branchId` 또는 `branch.id` */
  branchId: number | null;
  createdAt: string | null;
  updatedAt: string | null;
  /** `likeCount`·`likesCount`·`_count.likes`, 없으면 null */
  likeCount: number | null;
  /** `commentCount`·`commentsCount`·`_count.comments`, 없으면 null */
  commentCount: number | null;
  /** `viewCount`·`views`, 없으면 null */
  viewCount: number | null;
  isLiked: boolean | null;
  /** 단건 조회에 담긴 댓글(트리). 응답에 없거나 목록 모양이 아니면 null */
  comments: AcademyPostComment[] | null;
}

function readCount(json: Json, key: "likeCount" | "commentCount", countKey: "likes" | "comments"): number | null {
  const counts = isRecord(json._count) ? json._count : null;
  return (
    readInt(json[key]) ?? readInt(json[key.replace("Count", "sCount")]) ?? (counts ? readInt(counts[countKey]) : null)
  );
}

function toAcademyPost(json: Json & { id: number }): AcademyPost {
  const branch = isRecord(json.branch) ? json.branch : null;
  // `imageUrls` 가 없으면 문자열 목록인 `images` 도 받아 준다.
  const images = json.imageUrls ?? json.images;
  return {
    id: Math.trunc(json.id),
    title: readText(json.title),
    content: readText(json.content),
    isPinned: json.isPinned === true,
    // 응답은 `category`, 요청은 `type` 으로 분류를 주고받는다.
    type: readPostType(json.category ?? json.type),
    imageUrls: readStringList(images),
    hasImageUrls: Array.isArray(images),
    branchId: readInt(json.branchId) ?? (branch ? readInt(branch.id) : null),
    createdAt: readDateTime(json.createdAt),
    updatedAt: readDateTime(json.updatedAt),
    likeCount: readCount(json, "likeCount", "likes"),
    commentCount: readCount(json, "commentCount", "comments"),
    viewCount: readInt(json.viewCount) ?? readInt(json.views),
    isLiked: readOptionalBool(json.isLiked),
    comments: tryParseAcademyPostComments(json.comments),
  };
}

/** 글 한 건. id 는 숫자여야 하고 나머지는 느슨하게 읽는다. */
export const academyPostSchema = z.object({ id: z.number() }).passthrough().transform(toAcademyPost);

/** `GET /api/academy/profile/posts` 응답 (고정 먼저 → 최신순, 최대 50개) */
export const academyPostsResponseSchema = z.object({
  posts: z
    .array(academyPostSchema)
    .nullish()
    .transform((posts) => posts ?? []),
});

/** 단건 응답. `post` 로 감싼 응답도 받고, id 를 읽지 못하면 요청한 id 로 채운다. */
export function parseAcademyPostDetail(data: unknown, requestedId: number): AcademyPost | null {
  const json = isRecord(data) && isRecord(data.post) ? data.post : data;
  if (!isRecord(json)) return null;
  return toAcademyPost({ ...json, id: readInt(json.id) ?? requestedId });
}

/** `PATCH /api/academy/profile/posts/{id}/pin` 응답 */
export const academyPostPinResponseSchema = z.object({ id: z.number(), isPinned: z.boolean().catch(false) });

/** `PATCH /api/academy/profile/posts/{id}/like` 응답 */
export const academyPostLikeResponseSchema = z.object({ isLiked: z.boolean().catch(false) });

/** `POST /api/academy/profile/posts` 요청 (제목·내용 필수) */
export interface CreateAcademyPostRequest {
  title: string;
  content: string;
  type: AcademyPostType;
  imageUrls: readonly string[];
  branchId: number | null;
}

/** `PATCH /api/academy/profile/posts/{id}` 요청. 바뀐 필드만 준다. imageUrls 는 남길 이미지 전체 목록(빈 목록이면 모두 지움). */
export interface UpdateAcademyPostRequest {
  title?: string;
  content?: string;
  type?: AcademyPostType;
  imageUrls?: readonly string[];
  branchId?: number | null;
}
