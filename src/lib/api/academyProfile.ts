// 앱 AcademyProfileApi · AcademyProfileRepository 와 같은 호출. 쓰기는 TEACHER 403.
//   GET    /api/academy/profile                  프로필 조회
//   PATCH  /api/academy/profile/basic            기본 정보 수정 (바뀐 필드만, schedules 전체 교체)
//   PATCH  /api/academy/profile/description      소개 수정
//   PATCH  /api/academy/profile/cta              문의 버튼 설정 수정
//   GET    /api/academy/profile/teachers         강사 목록
//   POST   /api/academy/profile/teachers         강사 추가
//   PATCH  /api/academy/profile/teachers/order   강사 순서 변경 { ids }
//   PATCH  /api/academy/profile/teachers/{id}    강사 수정
//   DELETE /api/academy/profile/teachers/{id}    강사 삭제
//   GET    /api/academy/profile/courses          강좌 목록
//   POST   /api/academy/profile/courses          강좌 추가
//   PATCH  /api/academy/profile/courses/{id}     강좌 수정 (schedules 전체 교체)
//   DELETE /api/academy/profile/courses/{id}     강좌 삭제
//   GET    /api/academy/profile/posts            소식 목록 (프로필 소식 탭 표시용)
// 쓰기 응답 본문은 쓰지 않는다(성공 후 목록·프로필을 다시 불러온다).
import { z } from "zod";
import { apiRequest } from "./client";
import { count, flag, objectList, optionalText, stringList, text } from "./myModels";

/** 앱 readDouble: 숫자 또는 숫자 문자열(좌표는 문자열로 오기도 한다). 못 읽으면 null */
const optionalDouble = z.preprocess((value) => {
  if (typeof value === "number") return value;
  if (typeof value !== "string" || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}, z.number().nullable());

/** 앱 readInt: 숫자 또는 숫자 문자열. 못 읽으면 null */
const optionalInt = z.preprocess((value) => {
  if (typeof value === "number") return Math.trunc(value);
  if (typeof value !== "string" || !/^[+-]?\d+$/.test(value.trim())) return null;
  return Number.parseInt(value, 10);
}, z.number().nullable());

/** `(as num?)?.toInt()` */
const optionalNumber = z
  .number()
  .nullish()
  .catch(null)
  .transform((value) => (value === null || value === undefined ? null : Math.trunc(value)));

/** 운영시간·강좌 시간표 한 줄. 요일은 `MON`~`SUN`, 시간은 `HH:mm`. */
export interface AcademySchedule {
  dayOfWeek: string;
  startTime: string;
  endTime: string;
}

const scheduleSchema = z
  .object({ dayOfWeek: text, startTime: text, endTime: text })
  .transform(
    (schedule): AcademySchedule => ({
      dayOfWeek: schedule.dayOfWeek,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
    }),
  );

const organizationSchema = z.object({
  id: z.number(),
  name: text,
  logoUrl: optionalText,
  bannerUrl: optionalText,
  /** 과목 코드 (예: `ENGLISH`). 수정 API 없음. */
  subjects: stringList,
  tags: stringList,
  address: optionalText,
  lat: optionalDouble,
  lng: optionalDouble,
  schedules: objectList(scheduleSchema),
  /** 학년 코드 */
  targetGrades: stringList,
  phone: optionalText,
  websiteUrl: optionalText,
  instagramUrl: optionalText,
  blogUrl: optionalText,
  description: optionalText,
  ctaChatEnabled: flag,
  ctaConsultationEnabled: flag,
  isVerified: flag,
});
export type AcademyProfileOrganization = z.infer<typeof organizationSchema>;

/** `GET /api/academy/profile` 응답. TEACHER 는 `canEdit: false`. */
const profileSchema = z.object({ organization: organizationSchema, canEdit: flag });
export type AcademyProfile = z.infer<typeof profileSchema>;

/** `PATCH /api/academy/profile/basic` 요청. 바뀐 필드만 담는다(없는 키는 보내지 않는다). */
export interface UpdateBasicRequest {
  tags?: string[];
  address?: string;
  schedules?: AcademySchedule[];
  targetGrades?: string[];
  phone?: string;
  websiteUrl?: string;
  instagramUrl?: string;
  blogUrl?: string;
}

/** `PATCH /api/academy/profile/cta` 요청. 바뀐 필드만 담는다. */
export interface UpdateCtaRequest {
  ctaChatEnabled?: boolean;
  ctaConsultationEnabled?: boolean;
}

const teacherSchema = z.object({
  id: z.number(),
  name: text,
  /** `tags[0]` 을 직책으로 쓴다. */
  tags: stringList,
  /** 이력. 줄 단위로 나눠 표시한다. */
  bio: optionalText,
  profileImageUrl: optionalText,
  displayOrder: count,
});
export type AcademyTeacher = z.infer<typeof teacherSchema>;

/** `POST /api/academy/profile/teachers` 요청 (이름 필수) */
export interface CreateTeacherRequest {
  name: string;
  tags?: string[];
  bio?: string;
}

/** `PATCH /api/academy/profile/teachers/{id}` 요청. 바뀐 필드만 담는다. */
export type UpdateTeacherRequest = Partial<CreateTeacherRequest>;

const DEFAULT_COURSE_STATUS = "RECRUITING";

const courseSchema = z.object({
  id: z.number(),
  name: text,
  /** `RECRUITING` | `CLOSED` */
  status: z.string().catch(DEFAULT_COURSE_STATUS),
  tags: stringList,
  /** 학년 코드 (`HIGH_1`·`HIGH_2`·`HIGH_3`·`N_YEAR`) */
  gradeTargets: stringList,
  /** 월 수강료(원) */
  tuitionFee: optionalNumber,
  displayOrder: count,
  schedules: objectList(scheduleSchema),
});
export type AcademyCourse = z.infer<typeof courseSchema>;

/** `POST /api/academy/profile/courses` 요청 (이름 필수). `branchId` 는 보내지 않는다. */
export interface CreateCourseRequest {
  name: string;
  status?: string;
  tags?: string[];
  gradeTargets?: string[];
  schedules?: AcademySchedule[];
  tuitionFee?: number;
}

/** `PATCH /api/academy/profile/courses/{id}` 요청. 바뀐 필드만 담는다. */
export type UpdateCourseRequest = Partial<CreateCourseRequest>;

/**
 * 프로필 소식 탭에 보이는 만큼만 읽은 소식 글(앱 AcademyPost 의 일부).
 * 좋아요·댓글 수와 좋아요 여부는 응답에 없으면 null 로 남겨 "0"과 구분한다.
 */
export interface AcademyProfilePost {
  id: number;
  title: string;
  content: string;
  isPinned: boolean;
  createdAt: string | null;
  likeCount: number | null;
  commentCount: number | null;
  isLiked: boolean | null;
}

const postCountsSchema = z.object({ likes: optionalInt, comments: optionalInt }).nullish().catch(null);

/** 앱 AcademyPost.fromJson: 개수는 `likeCount`·`likesCount`·`_count.likes` 순으로 읽는다. */
const postSchema = z
  .object({
    id: z.number(),
    title: text,
    content: text,
    isPinned: flag,
    createdAt: z.unknown(),
    likeCount: optionalInt,
    likesCount: optionalInt,
    commentCount: optionalInt,
    commentsCount: optionalInt,
    _count: postCountsSchema,
    isLiked: z.boolean().nullish().catch(null),
  })
  .transform(
    (post): AcademyProfilePost => ({
      id: post.id,
      title: post.title,
      content: post.content,
      isPinned: post.isPinned,
      createdAt: post.createdAt === null || post.createdAt === undefined ? null : String(post.createdAt),
      likeCount: post.likeCount ?? post.likesCount ?? post._count?.likes ?? null,
      commentCount: post.commentCount ?? post.commentsCount ?? post._count?.comments ?? null,
      isLiked: post.isLiked ?? null,
    }),
  );

const PROFILE_PATH = "/api/academy/profile";

export async function fetchAcademyProfile(): Promise<AcademyProfile> {
  return profileSchema.parse(await apiRequest(PROFILE_PATH));
}

export async function updateAcademyProfileBasic(request: UpdateBasicRequest): Promise<void> {
  await apiRequest(`${PROFILE_PATH}/basic`, { method: "PATCH", body: request });
}

export async function updateAcademyProfileDescription(description: string): Promise<void> {
  await apiRequest(`${PROFILE_PATH}/description`, { method: "PATCH", body: { description } });
}

export async function updateAcademyProfileCta(request: UpdateCtaRequest): Promise<void> {
  await apiRequest(`${PROFILE_PATH}/cta`, { method: "PATCH", body: request });
}

export async function fetchAcademyTeachers(): Promise<AcademyTeacher[]> {
  const data = await apiRequest(`${PROFILE_PATH}/teachers`);
  return z.object({ teachers: objectList(teacherSchema) }).parse(data).teachers;
}

export async function createAcademyTeacher(request: CreateTeacherRequest): Promise<void> {
  await apiRequest(`${PROFILE_PATH}/teachers`, { method: "POST", body: request });
}

export async function updateAcademyTeacher(id: number, request: UpdateTeacherRequest): Promise<void> {
  await apiRequest(`${PROFILE_PATH}/teachers/${id}`, { method: "PATCH", body: request });
}

export async function deleteAcademyTeacher(id: number): Promise<void> {
  await apiRequest(`${PROFILE_PATH}/teachers/${id}`, { method: "DELETE" });
}

/** ids 는 새 순서의 강사 id 전체. */
export async function reorderAcademyTeachers(ids: readonly number[]): Promise<void> {
  await apiRequest(`${PROFILE_PATH}/teachers/order`, { method: "PATCH", body: { ids } });
}

export async function fetchAcademyCourses(): Promise<AcademyCourse[]> {
  const data = await apiRequest(`${PROFILE_PATH}/courses`);
  return z.object({ courses: objectList(courseSchema) }).parse(data).courses;
}

export async function createAcademyCourse(request: CreateCourseRequest): Promise<void> {
  await apiRequest(`${PROFILE_PATH}/courses`, { method: "POST", body: request });
}

export async function updateAcademyCourse(id: number, request: UpdateCourseRequest): Promise<void> {
  await apiRequest(`${PROFILE_PATH}/courses/${id}`, { method: "PATCH", body: request });
}

export async function deleteAcademyCourse(id: number): Promise<void> {
  await apiRequest(`${PROFILE_PATH}/courses/${id}`, { method: "DELETE" });
}

/** 소식 목록. 고정 글이 먼저 온다. */
export async function fetchAcademyProfilePosts(): Promise<AcademyProfilePost[]> {
  const data = await apiRequest(`${PROFILE_PATH}/posts`);
  return z.object({ posts: objectList(postSchema) }).parse(data).posts;
}
