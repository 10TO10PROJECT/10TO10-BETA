// 앱 ParentMyApi / ParentMyRepository (`/api/parent/my/*`) 와 같은 호출.
import { z } from "zod";
import { apiRequest } from "./client";
import {
  myBookmarkedAcademySchema,
  myCommentSchema,
  myCouponDetailSchema,
  myCouponSchema,
  myLikedPostSchema,
  myMainSchema,
  myPostSchema,
  myProfileSchema,
  mySavedPostSchema,
  mySettingsSchema,
  objectList,
  type MyBookmarkedAcademy,
  type MyComment,
  type MyCoupon,
  type MyCouponDetail,
  type MyLikedPost,
  type MyPost,
  type MySavedPost,
  type MySettings,
  type ParentMyMain,
  type ParentMyProfile,
  type UpdateMyProfileRequest,
  type UpdateMySettingsRequest,
} from "./myModels";

export type SavedPostType = "ALL" | "ACADEMY" | "PARENT";
export type CouponStatus = "AVAILABLE" | "ENDED";

const BASE = "/api/parent/my";

/** 정의되지 않은 값은 보내지 않는다 (앱의 `'key': ?value`). */
function compact(body: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(body).filter(([, value]) => value !== undefined && value !== null));
}

export async function fetchMyMain(): Promise<ParentMyMain> {
  return myMainSchema.parse(await apiRequest(BASE));
}

export async function fetchMyProfile(): Promise<ParentMyProfile> {
  return myProfileSchema.parse(await apiRequest(`${BASE}/profile`));
}

export async function updateMyProfile(request: UpdateMyProfileRequest): Promise<void> {
  await apiRequest(`${BASE}/profile`, { method: "PATCH", body: compact(request) });
}

export async function fetchMyPosts(): Promise<MyPost[]> {
  return z.object({ posts: objectList(myPostSchema) }).parse(await apiRequest(`${BASE}/posts`)).posts;
}

export async function fetchMyComments(): Promise<MyComment[]> {
  return z.object({ comments: objectList(myCommentSchema) }).parse(await apiRequest(`${BASE}/comments`)).comments;
}

export async function fetchMySavedPosts(type?: SavedPostType): Promise<MySavedPost[]> {
  const data = await apiRequest(`${BASE}/saved-posts`, { query: { type } });
  return z.object({ posts: objectList(mySavedPostSchema) }).parse(data).posts;
}

export async function fetchMyLikedPosts(): Promise<MyLikedPost[]> {
  return z.object({ posts: objectList(myLikedPostSchema) }).parse(await apiRequest(`${BASE}/liked-posts`)).posts;
}

export async function fetchMyBookmarkedAcademies(): Promise<MyBookmarkedAcademy[]> {
  const data = await apiRequest(`${BASE}/bookmarked-academies`);
  return z.object({ academies: objectList(myBookmarkedAcademySchema) }).parse(data).academies;
}

/** 앱 ParentExploreApi.toggleBookmark. 토글이라 찜된 학원에 호출하면 해제된다. */
export async function toggleAcademyBookmark(academyId: number): Promise<void> {
  await apiRequest(`/api/parent/explore/academies/${academyId}/bookmark`, { method: "POST" });
}

export async function fetchMyCoupons(status?: CouponStatus): Promise<MyCoupon[]> {
  const data = await apiRequest(`${BASE}/coupons`, { query: { status } });
  return z.object({ coupons: objectList(myCouponSchema) }).parse(data).coupons;
}

export async function fetchMyCouponDetail(id: number): Promise<MyCouponDetail> {
  return myCouponDetailSchema.parse(await apiRequest(`${BASE}/coupons/${id}`));
}

/** 쿠폰 사용 (앱 useCoupon). 훅으로 오해하지 않게 이름을 바꿨다. */
export async function redeemMyCoupon(id: number): Promise<void> {
  await apiRequest(`${BASE}/coupons/${id}/use`, { method: "POST" });
}

export async function fetchMySettings(): Promise<MySettings> {
  return mySettingsSchema.parse(await apiRequest(`${BASE}/settings`));
}

export async function updateMySettings(request: UpdateMySettingsRequest): Promise<void> {
  await apiRequest(`${BASE}/settings`, { method: "PATCH", body: compact(request) });
}
