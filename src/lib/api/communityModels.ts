// 학부모 커뮤니티 응답 모양. 앱 `features/community/data/models/parent_community.dart` 와 같은 수준으로 관대하게 읽는다.
import { z } from "zod";

/** 앱 readObjectList: 배열이 아니면 빈 목록으로 읽는다. */
export const listOf = <T extends z.ZodTypeAny>(item: T) =>
  z.preprocess((value) => (Array.isArray(value) ? value : []), z.array(item));

/** 앱 readStringList: 배열에서 문자열만 골라 읽는다. */
const stringList = z.preprocess(
  (value) => (Array.isArray(value) ? value.filter((entry) => typeof entry === "string") : []),
  z.array(z.string()),
);

/** 앱 readObject: 객체가 아니면 null. */
const objectOrNull = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess(
    (value) => (typeof value === "object" && value !== null && !Array.isArray(value) ? value : null),
    schema.nullable(),
  );

export const listPostSchema = z.object({
  id: z.number(),
  title: z.string().catch(""),
  sourceLabel: z.string().nullish(),
  boardLabel: z.string().nullish(),
  organizationId: z.number().nullish(),
  organizationLogoUrl: z.string().nullish(),
  contentPreview: z.string().nullish(),
  imageUrl: z.string().nullish(),
  isAnonymous: z.boolean().nullish(),
  authorNickname: z.string().nullish(),
  timeAgo: z.string().nullish(),
  likeCount: z.number().catch(0),
  commentCount: z.number().catch(0),
  /** 응답에 없으면 null(알 수 없음) */
  isLiked: z.boolean().nullish(),
  isSaved: z.boolean().catch(false),
  createdAt: z.string().nullish(),
});
export type CommunityListPost = z.infer<typeof listPostSchema>;

export const postsResponseSchema = z.object({
  posts: listOf(listPostSchema),
  page: z.number().nullish(),
  pageSize: z.number().nullish(),
  total: z.number().nullish(),
});
export type CommunityPostsResponse = z.infer<typeof postsResponseSchema>;

const subscribedSchoolSchema = z.object({
  id: z.number(),
  name: z.string().catch(""),
  lastUpdatedAgo: z.string().nullish(),
});
export type CommunitySubscribedSchool = z.infer<typeof subscribedSchoolSchema>;

export const mainResponseSchema = z.object({
  freePosts: listOf(listPostSchema),
  subscribedSchools: listOf(subscribedSchoolSchema),
});
export type CommunityMainResponse = z.infer<typeof mainResponseSchema>;

const schoolSchema = z.object({
  id: z.number(),
  name: z.string().catch(""),
  address: z.string().catch(""),
  /** 초등학교 / 중학교 / 고등학교 */
  type: z.string().catch(""),
  /** 검색 결과에서만 내려온다. 구독 목록에서는 false. */
  isSubscribed: z.boolean().catch(false),
});
export type CommunitySchool = z.infer<typeof schoolSchema>;

export const schoolsResponseSchema = z.object({ schools: listOf(schoolSchema) });

const authorSchema = z.object({
  id: z.number(),
  nickname: z.string().catch(""),
  profileImageUrl: z.string().nullish(),
  roleLabel: z.string().nullish(),
  isAuthor: z.boolean().catch(false),
});
export type CommunityPostAuthor = z.infer<typeof authorSchema>;

const replySchema = z.object({
  id: z.number(),
  content: z.string().catch(""),
  author: objectOrNull(authorSchema),
  likeCount: z.number().catch(0),
  timeAgo: z.string().nullish(),
  createdAt: z.string().nullish(),
});
export type CommunityCommentReply = z.infer<typeof replySchema>;

const commentSchema = replySchema.extend({ replies: listOf(replySchema) });
export type CommunityComment = z.infer<typeof commentSchema>;

export const postDetailSchema = z.object({
  id: z.number(),
  title: z.string().catch(""),
  content: z.string().catch(""),
  boardType: z.string().nullish(),
  sourceLabel: z.string().nullish(),
  boardLabel: z.string().nullish(),
  organization: objectOrNull(
    z.object({ id: z.number(), name: z.string().catch(""), logoUrl: z.string().nullish() }),
  ),
  school: objectOrNull(z.object({ id: z.number(), name: z.string().catch("") })),
  imageUrls: stringList,
  isAnonymous: z.boolean().catch(false),
  author: objectOrNull(authorSchema),
  viewCount: z.number().catch(0),
  likeCount: z.number().catch(0),
  commentCount: z.number().catch(0),
  isLiked: z.boolean().catch(false),
  isSaved: z.boolean().catch(false),
  timeAgo: z.string().nullish(),
  createdAt: z.string().nullish(),
  comments: listOf(commentSchema),
});
export type CommunityPostDetail = z.infer<typeof postDetailSchema>;

export const createPostResponseSchema = z.object({ id: z.number() });
export const toggleLikeResponseSchema = z.object({ isLiked: z.boolean().catch(false) });
export const toggleSaveResponseSchema = z.object({ isSaved: z.boolean().catch(false) });

export const createCommentResponseSchema = z.object({
  id: z.number(),
  content: z.string().catch(""),
  author: objectOrNull(authorSchema),
  likeCount: z.number().catch(0),
  parentCommentId: z.number().nullish(),
  createdAt: z.string().nullish(),
});
export type CreateCommentResponse = z.infer<typeof createCommentResponseSchema>;

/** 통합 검색 필터 (서버 enum) */
export type CommunitySearchType = "ALL" | "ACADEMY" | "PARENT";

export interface CreatePostInput {
  title: string;
  content: string;
  isAnonymous: boolean;
  imageUrls: string[];
}
