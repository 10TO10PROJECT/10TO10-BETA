// 앱 features/my/data/models/parent_my.dart 의 응답 모델. 앱처럼 빠진 필드는 빈 값으로 읽는다.
import { z } from "zod";

/** `as String? ?? ''` */
export const text = z.string().catch("");
/** `as String?` */
export const optionalText = z.string().nullish().catch(null);
/** `(as num?)?.toInt() ?? 0` */
export const count = z.number().catch(0);
/** `(as num?)?.toInt()` */
export const optionalCount = z.number().nullish().catch(null);
/** `as bool? ?? false` */
export const flag = z.boolean().catch(false);

/** 앱 readObjectList: 배열이 아니면 빈 목록, 객체가 아닌 항목은 버린다. */
export function objectList<T extends z.ZodTypeAny>(item: T) {
  return z.preprocess(
    (value) =>
      Array.isArray(value) ? value.filter((entry) => typeof entry === "object" && entry !== null) : [],
    z.array(item),
  );
}

/** 앱 readStringList: 배열에서 문자열만 고른다. */
export const stringList = z.preprocess(
  (value) => (Array.isArray(value) ? value.filter((entry) => typeof entry === "string") : []),
  z.array(z.string()),
);

export const myMainSchema = z.object({
  nickname: text,
  userTypeLabel: text,
  initial: text,
  profileImageUrl: optionalText,
});
export type ParentMyMain = z.infer<typeof myMainSchema>;

/** 이메일·연락처는 마스킹된 값으로 내려온다. */
export const myProfileSchema = myMainSchema.extend({
  email: optionalText,
  phone: optionalText,
  birthDate: optionalText,
  address: optionalText,
  addressDetail: optionalText,
});
export type ParentMyProfile = z.infer<typeof myProfileSchema>;

/** 화면에 보여 줄 이름. 닉네임이 비어 있으면 '회원' */
export function displayNameOf(profile: { nickname?: string }): string {
  return (profile.nickname ?? "").trim() || "회원";
}

export interface UpdateMyProfileRequest {
  nickname?: string;
  email?: string;
  birthDate?: string;
  address?: string;
  addressDetail?: string;
  profileImageUrl?: string;
}

const postCommonShape = {
  id: z.number(),
  /** `FREE`·`SCHOOL` 등. 상세 API 를 고를 때 쓴다. */
  boardType: optionalText,
  categoryLabel: text,
  sourceLabel: optionalText,
  boardLabel: optionalText,
  isAnonymous: flag,
  timeAgo: optionalText,
  imageUrl: optionalText,
  createdAt: optionalText,
};

export const myPostSchema = z
  .object({
    ...postCommonShape,
    title: text,
    content: optionalText,
    contentPreview: optionalText,
    likeCount: count,
    commentCount: count,
    authorNickname: optionalText,
  })
  .transform(({ contentPreview, ...post }) => ({ ...post, content: post.content ?? contentPreview ?? "" }));
export type MyPost = z.infer<typeof myPostSchema>;

/** 내가 쓴 댓글. 화면은 댓글이 달린 게시글을 보여 주므로 게시글 정보가 내려오면 함께 쓴다. */
export const myCommentSchema = z
  .object({
    ...postCommonShape,
    /** 내가 쓴 댓글 내용 */
    content: text,
    postTitle: text,
    postId: optionalCount,
    postContentPreview: optionalText,
    authorNickname: optionalText,
    organizationName: optionalText,
    likeCount: optionalCount,
    commentCount: optionalCount,
  })
  .transform(({ authorNickname, organizationName, ...comment }) => ({
    ...comment,
    authorName: authorNickname ?? organizationName ?? null,
  }));
export type MyComment = z.infer<typeof myCommentSchema>;

export const mySavedPostSchema = z
  .object({
    ...postCommonShape,
    title: text,
    savedAt: optionalText,
    contentPreview: optionalText,
    content: optionalText,
    authorNickname: optionalText,
    organizationName: optionalText,
    likeCount: optionalCount,
    commentCount: optionalCount,
  })
  .transform(({ authorNickname, organizationName, content, ...post }) => ({
    ...post,
    contentPreview: post.contentPreview ?? content ?? null,
    authorName: authorNickname ?? organizationName ?? null,
  }));
export type MySavedPost = z.infer<typeof mySavedPostSchema>;

export const myLikedPostSchema = z.object({
  id: z.number(),
  categoryLabel: text,
  title: text,
  content: text,
  likedAt: optionalText,
});
export type MyLikedPost = z.infer<typeof myLikedPostSchema>;

export const myBookmarkedAcademySchema = z.object({
  id: z.number(),
  name: text,
  address: text,
  logoUrl: optionalText,
  /** 명세 예시에는 없고 시안에만 있는 값. 내려오면 이름 옆에 보여 준다. */
  subjectLabel: optionalText,
  tags: stringList,
});
export type MyBookmarkedAcademy = z.infer<typeof myBookmarkedAcademySchema>;

export const myCouponSchema = z.object({
  id: z.number(),
  organizationName: text,
  title: text,
  /** `YYYY-MM-DD` */
  validFrom: text,
  /** `YYYY-MM-DD` */
  validTo: text,
  statusLabel: text,
  usedAt: optionalText,
  dDay: optionalCount,
  /** 명세 예시에는 상세 응답에만 있다. 목록에도 내려오면 카드에 보여 준다. */
  description: optionalText,
});
export type MyCoupon = z.infer<typeof myCouponSchema>;

export const myCouponDetailSchema = z.object({
  id: z.number(),
  organizationId: count,
  organizationName: text,
  title: text,
  validFrom: text,
  validTo: text,
  statusLabel: text,
  organizationPhone: optionalText,
  benefitTitle: optionalText,
  benefitValue: optionalText,
  description: optionalText,
  conditions: optionalText,
  code: optionalText,
});
export type MyCouponDetail = z.infer<typeof myCouponDetailSchema>;

export const mySettingsSchema = z.object({
  allNotifications: flag,
  reservationNotifications: flag,
  communityNotifications: flag,
  marketingNotifications: flag,
  appVersion: text,
});
export type MySettings = z.infer<typeof mySettingsSchema>;

export type UpdateMySettingsRequest = Partial<Omit<MySettings, "appVersion">>;
