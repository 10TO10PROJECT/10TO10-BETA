// 앱(10TO10-FE) `features/explore/data/parent_explore_api.dart`·`parent_explore_repository.dart` 와 같은 REST 호출.
//   GET  /api/parent/explore/academies?regionId=&subRegionId=&keyword=&subject=&grade=&page=1&pageSize=50
//   GET  /api/parent/explore/academies/{id}
//   GET  /api/parent/explore/academies/{id}/news | /teachers | /courses
//   POST /api/parent/explore/academies/{id}/bookmark
//   GET  /api/parent/explore/academies/{id}/consultation-slots?month=2026-07
//   POST /api/parent/explore/academies/{id}/consultations
//   GET  /api/parent/explore/academies/{id}/inquiry-teachers
//   POST /api/parent/explore/academies/{id}/inquiries/general
//   POST /api/parent/explore/teachers/{id}/inquiries
//   GET  /api/parent/explore/courses/{id}
//   POST /api/parent/explore/courses/{id}/register { childId? }
//   GET  /api/v2/seminars?regionId=&cursor=&limit=20&keyword=&subject=&grade=   (탐색 설명회 탭)
import { z } from "zod";
import { apiRequest } from "./client";
import {
  academiesResponseSchema,
  academyProfileSchema,
  consultationSlotsSchema,
  courseDetailSchema,
  coursesResponseSchema,
  inquiryTeachersResponseSchema,
  newsResponseSchema,
  objectList,
  teachersResponseSchema,
  type AcademyCourse,
  type AcademyNewsItem,
  type AcademyProfile,
  type AcademyTeacher,
  type ConsultationSlotsResponse,
  type CourseDetail,
  type CreateConsultationRequest,
  type ExploreAcademy,
  type InquiryTeacher,
} from "./exploreModels";
import type { SeminarCatalogItem } from "@/lib/researchFeed/types";

export * from "./exploreModels";

const EXPLORE_PATH = "/api/parent/explore";
const SEMINARS_PATH = "/api/v2/seminars";
const FIRST_PAGE = 1;
const ACADEMY_PAGE_SIZE = 50;
const SEMINAR_PAGE_SIZE = 20;

const academyPath = (id: number, suffix = ""): string => `${EXPLORE_PATH}/academies/${id}${suffix}`;

/** 탐색 목록 조건. 지역 id 가 null 이면 전체 지역이다. */
export interface ExploreQuery {
  keyword: string | null;
  subject: string | null;
  grade: string | null;
  regionId: number | null;
  subRegionId: number | null;
}

/** react-query 키. 찜·수강 신청 뒤 다시 불러올 때 같은 키를 쓴다. */
export const exploreKeys = {
  academies: (query: ExploreQuery) => ["explore", "academies", query] as const,
  profile: (id: number) => ["explore", "academy", id, "profile"] as const,
  news: (id: number) => ["explore", "academy", id, "news"] as const,
  teachers: (id: number) => ["explore", "academy", id, "teachers"] as const,
  courses: (id: number) => ["explore", "academy", id, "courses"] as const,
  course: (id: number) => ["explore", "course", id] as const,
  consultationSlots: (id: number, month: string) => ["explore", "academy", id, "slots", month] as const,
  inquiryTeachers: (id: number) => ["explore", "academy", id, "inquiry-teachers"] as const,
};

export async function getExploreAcademies(query: ExploreQuery): Promise<ExploreAcademy[]> {
  const data = await apiRequest(`${EXPLORE_PATH}/academies`, {
    query: { ...query, page: FIRST_PAGE, pageSize: ACADEMY_PAGE_SIZE },
  });
  return academiesResponseSchema.parse(data).academies;
}

export async function getAcademyProfile(id: number): Promise<AcademyProfile> {
  return academyProfileSchema.parse(await apiRequest(academyPath(id)));
}

export async function getAcademyNews(id: number): Promise<AcademyNewsItem[]> {
  return newsResponseSchema.parse(await apiRequest(academyPath(id, "/news"))).news;
}

export async function getAcademyTeachers(id: number): Promise<AcademyTeacher[]> {
  return teachersResponseSchema.parse(await apiRequest(academyPath(id, "/teachers"))).teachers;
}

export async function getAcademyCourses(id: number): Promise<AcademyCourse[]> {
  return coursesResponseSchema.parse(await apiRequest(academyPath(id, "/courses"))).courses;
}

export async function getCourseDetail(id: number): Promise<CourseDetail> {
  return courseDetailSchema.parse(await apiRequest(`${EXPLORE_PATH}/courses/${id}`));
}

export async function toggleAcademyBookmark(id: number): Promise<void> {
  await apiRequest(academyPath(id, "/bookmark"), { method: "POST" });
}

/** [month] 는 `2026-07` 형식이다. */
export async function getConsultationSlots(academyId: number, month: string): Promise<ConsultationSlotsResponse> {
  const data = await apiRequest(academyPath(academyId, "/consultation-slots"), { query: { month } });
  return consultationSlotsSchema.parse(data);
}

export async function createConsultation(academyId: number, request: CreateConsultationRequest): Promise<void> {
  const { notes, ...required } = request;
  await apiRequest(academyPath(academyId, "/consultations"), {
    method: "POST",
    body: notes ? { ...required, notes } : required,
  });
}

export async function getInquiryTeachers(academyId: number): Promise<InquiryTeacher[]> {
  const data = await apiRequest(academyPath(academyId, "/inquiry-teachers"));
  return inquiryTeachersResponseSchema.parse(data).teachers;
}

/** 숫자 또는 숫자 문자열을 정수로 읽는다. */
const looseInt = z.unknown().transform((value): number | null => {
  if (typeof value === "number") return Number.isFinite(value) ? Math.trunc(value) : null;
  if (typeof value !== "string") return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? null : parsed;
});

const inquiryResponseSchema = z
  .object({ roomId: looseInt, room: z.object({ id: looseInt }).nullable().catch(null) })
  .nullable()
  .catch(null);

/**
 * 문의 시작 응답에서 채팅방 id 를 읽는다(`roomId`, `room.id` 순).
 * 최상위 `id` 는 방 id 인지 알 수 없어 읽지 않는다.
 */
function inquiryRoomId(data: unknown): number | null {
  const parsed = inquiryResponseSchema.parse(data);
  return parsed?.roomId ?? parsed?.room?.id ?? null;
}

/** 일반 문의 채팅방을 만들고 그 방 id 를 돌려준다. 응답에서 읽지 못하면 null. */
export async function createGeneralInquiry(academyId: number): Promise<number | null> {
  return inquiryRoomId(await apiRequest(academyPath(academyId, "/inquiries/general"), { method: "POST" }));
}

export async function createTeacherInquiry(teacherId: number): Promise<number | null> {
  return inquiryRoomId(await apiRequest(`${EXPLORE_PATH}/teachers/${teacherId}/inquiries`, { method: "POST" }));
}

/** 수강을 신청한다(승인 대기). [childId] 가 없으면 대표 자녀로 신청된다. */
export async function registerCourse(courseId: number, childId: number | null): Promise<void> {
  await apiRequest(`${EXPLORE_PATH}/courses/${courseId}/register`, {
    method: "POST",
    body: childId === null ? {} : { childId },
  });
}

// ── 탐색 설명회 탭 (앱 ResearchSeminarResults 가 부르는 리서치 설명회 목록) ──────────
const SUBJECT_LABELS: Record<string, string> = {
  KOREAN: "국어",
  MATH: "수학",
  ENGLISH: "영어",
  SCIENCE: "과학",
  CODING: "코딩",
  ETC: "기타",
};
const NATIVE_KIND = "NATIVE";
const DIRECT_JOINED = "DIRECT_JOINED";
const optionalText = z.string().nullable().catch(null);

// 앱 SeminarRef.fromJson: NATIVE 는 양의 정수, EXTERNAL 은 비어 있지 않은 문자열만 받는다.
const seminarRefSchema = z.union([
  z.object({ kind: z.literal(NATIVE_KIND), id: z.number().int().positive() }),
  z.object({ kind: z.literal("EXTERNAL"), id: z.string().min(1) }),
]);

const seminarItemSchema = z.object({
  ref: seminarRefSchema,
  title: z.string().catch(""),
  thumbnailUrl: optionalText,
  subject: optionalText,
  organizer: z
    .object({
      displayName: z.string().catch(""),
      registrationState: optionalText,
      badge: z.object({ label: optionalText }).nullable().catch(null),
    })
    .nullable()
    .catch(null),
  capacity: z.number().nullable().catch(null),
  scheduledAt: optionalText,
});

const seminarPageSchema = z.object({
  items: objectList(seminarItemSchema),
  nextCursor: optionalText,
  total: z.number().nullable().catch(null),
});

export interface ExploreSeminarQuery {
  /** 동을 골랐으면 동 id, 아니면 상위 지역 id */
  regionId: number | null;
  keyword: string | null;
  subject: string | null;
  grade: string | null;
  cursor: string | null;
}

export interface ExploreSeminarPage {
  items: SeminarCatalogItem[];
  nextCursor: string | null;
  total: number | null;
}

function toSeminarItem(raw: z.infer<typeof seminarItemSchema>): SeminarCatalogItem {
  const { kind, id } = raw.ref;
  return {
    key: `${kind}/${id}`,
    title: raw.title,
    thumbnailUrl: raw.thumbnailUrl,
    subjectLabel: raw.subject ? (SUBJECT_LABELS[raw.subject] ?? raw.subject) : null,
    organizerName: raw.organizer?.displayName ?? "",
    organizerBadgeLabel:
      raw.organizer?.registrationState === DIRECT_JOINED ? (raw.organizer.badge?.label ?? null) : null,
    scheduledAt: raw.scheduledAt,
    capacity: raw.capacity,
    detailPath:
      kind === NATIVE_KIND ? `/p/seminar/${id}` : `/p/research-seminars/${kind}/${encodeURIComponent(String(id))}`,
  };
}

export async function getExploreSeminars(query: ExploreSeminarQuery): Promise<ExploreSeminarPage> {
  const data = await apiRequest(SEMINARS_PATH, { query: { ...query, limit: SEMINAR_PAGE_SIZE } });
  const page = seminarPageSchema.parse(data);
  return { items: page.items.map(toSeminarItem), nextCursor: page.nextCursor, total: page.total };
}
