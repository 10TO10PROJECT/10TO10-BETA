// 학원 프로필 영역의 쿼리 키·조회 훅·경로 (앱 academyProfileProvider · academyTeachersProvider ·
// academyCoursesProvider · academyPostsProvider).
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import {
  fetchAcademyCourses,
  fetchAcademyProfile,
  fetchAcademyProfilePosts,
  fetchAcademyTeachers,
  type AcademyCourse,
  type AcademyProfile,
  type AcademyProfilePost,
  type AcademyTeacher,
} from "@/lib/api/academyProfile";
import { academyKeys } from "@/pages/api/academy/shared";

export const academyProfileKeys = {
  /** GET /api/academy/profile — 정보 수정 저장 뒤 무효화한다. */
  detail: [...academyKeys.all, "profile", "detail"] as const,
  /** GET /api/academy/profile/teachers — 추가·수정·삭제·순서 변경 뒤 무효화한다. */
  teachers: [...academyKeys.all, "profile", "teachers"] as const,
  /** GET /api/academy/profile/courses — 추가·수정·삭제 뒤 무효화한다. */
  courses: [...academyKeys.all, "profile", "courses"] as const,
  /** GET /api/academy/profile/posts — 화면을 열 때마다 다시 불러온다. */
  posts: [...academyKeys.all, "profile", "posts"] as const,
};

/** 화면을 열 때마다 새로 받고, 받는 동안에는 이전 값을 계속 보여 준다. */
const PROFILE_QUERY_OPTIONS = { retry: false, refetchOnWindowFocus: false } as const;

export function useAcademyProfileQuery(): UseQueryResult<AcademyProfile> {
  return useQuery({ queryKey: academyProfileKeys.detail, queryFn: fetchAcademyProfile, ...PROFILE_QUERY_OPTIONS });
}

export function useAcademyTeachersQuery(): UseQueryResult<AcademyTeacher[]> {
  return useQuery({ queryKey: academyProfileKeys.teachers, queryFn: fetchAcademyTeachers, ...PROFILE_QUERY_OPTIONS });
}

export function useAcademyCoursesQuery(): UseQueryResult<AcademyCourse[]> {
  return useQuery({ queryKey: academyProfileKeys.courses, queryFn: fetchAcademyCourses, ...PROFILE_QUERY_OPTIONS });
}

export function useAcademyProfilePostsQuery(): UseQueryResult<AcademyProfilePost[]> {
  return useQuery({ queryKey: academyProfileKeys.posts, queryFn: fetchAcademyProfilePosts, ...PROFILE_QUERY_OPTIONS });
}

export const academyProfilePaths = {
  profile: "/admin/profile",
  edit: "/admin/profile/edit",
  teacherNew: "/admin/profile/teachers/new",
  teacherEdit: (teacherId: number): string => `/admin/profile/teachers/${teacherId}/edit`,
  courseNew: "/admin/profile/courses/new",
  courseEdit: (courseId: number): string => `/admin/profile/courses/${courseId}/edit`,
  /** 다른 영역(커뮤니티) 화면 */
  newsDetail: (postId: number): string => `/admin/community/news/${postId}`,
  newsWrite: "/admin/community/write",
};

/** 경로의 id 를 양의 정수로 읽는다. 아니면 null */
export function parseProfileRouteId(value: string | undefined): number | null {
  if (value === undefined || !/^\d+$/.test(value)) return null;
  const id = Number.parseInt(value, 10);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
