// 앱 AcademyBranchApi 중 수강 신청 호출과 models/academy_enrollment.dart.
//   GET   /api/academy/enrollments?status=&page=&limit=   수강 신청 목록 (TEACHER 403)
//   PATCH /api/academy/enrollments/{id}/approve           승인 (PENDING → APPROVED)
//   PATCH /api/academy/enrollments/{id}/reject            거절 (PENDING → REJECTED)
// 지점·지역 호출은 academyHome.ts 에 있다.
import { z } from "zod";
import { apiRequest } from "./client";
import { objectList, optionalCount } from "./myModels";
import { childGradeFromApiValue } from "./users";

/** 수강 신청 상태. apiValue 는 `GET /api/academy/enrollments` 의 `status` 값이다. */
export const ACADEMY_ENROLLMENT_STATUSES = [
  { apiValue: "PENDING", label: "승인 대기" },
  { apiValue: "APPROVED", label: "승인" },
  { apiValue: "REJECTED", label: "거절" },
] as const;

export type AcademyEnrollmentStatusOption = (typeof ACADEMY_ENROLLMENT_STATUSES)[number];
export type AcademyEnrollmentStatus = AcademyEnrollmentStatusOption["apiValue"];

/** 한 번에 받는 수강 신청 수(서버 최대 100). */
export const ACADEMY_ENROLLMENT_PAGE_SIZE = 100;
const FIRST_PAGE = 1;

function enrollmentStatusFromApiValue(value: unknown): AcademyEnrollmentStatus | null {
  if (typeof value !== "string") return null;
  const upper = value.toUpperCase();
  return ACADEMY_ENROLLMENT_STATUSES.find((status) => status.apiValue === upper)?.apiValue ?? null;
}

export function academyEnrollmentStatusLabel(status: AcademyEnrollmentStatus): string {
  return ACADEMY_ENROLLMENT_STATUSES.find((option) => option.apiValue === status)?.label ?? "";
}

const optionalString = z.string().nullish().catch(null);

/** 객체가 아니면 빈 객체로 읽는다 (앱 `as Map? ?? const {}`). */
function looseObject<T extends z.ZodRawShape>(shape: T) {
  return z.preprocess(
    (value) => (typeof value === "object" && value !== null && !Array.isArray(value) ? value : {}),
    z.object(shape),
  );
}

const enrollmentSchema = z
  .object({
    id: z.number(),
    status: z.unknown(),
    createdAt: z.unknown(),
    user: looseObject({ name: optionalString, phone: optionalString }),
    child: looseObject({ name: optionalString, grade: optionalString }),
    course: looseObject({ name: optionalString, title: optionalString }),
  })
  .transform((raw) => ({
    id: Math.trunc(raw.id),
    status: enrollmentStatusFromApiValue(raw.status),
    /** ISO 시각 문자열. 없으면 null */
    createdAt: raw.createdAt == null ? null : String(raw.createdAt),
    parentName: raw.user.name ?? "",
    parentPhone: raw.user.phone ?? null,
    /** 자녀 이름을 받기 전에 신청한 예전 데이터는 null */
    childName: raw.child.name ?? null,
    /** `중1` 같은 학년 표기. 모르는 학년이면 null */
    childGradeLabel: childGradeFromApiValue(raw.child.grade)?.label ?? null,
    courseName: raw.course.name ?? raw.course.title ?? "",
  }));
/** 학부모의 수강 신청 한 건 */
export type AcademyEnrollment = z.infer<typeof enrollmentSchema>;

const enrollmentsResponseSchema = z.object({
  items: objectList(enrollmentSchema),
  total: optionalCount,
});
/** `GET /api/academy/enrollments` 응답 */
export type AcademyEnrollmentsResponse = z.infer<typeof enrollmentsResponseSchema>;

export function isAcademyEnrollmentPending(enrollment: AcademyEnrollment): boolean {
  return enrollment.status === "PENDING";
}

/** `김학생 학생`. 이름이 없는 예전 신청은 `학생 (이름 미입력)`. */
export function academyEnrollmentChildLabel(enrollment: AcademyEnrollment): string {
  const name = enrollment.childName?.trim() ?? "";
  return name === "" ? "학생 (이름 미입력)" : `${name} 학생`;
}

export async function fetchAcademyEnrollments(status: AcademyEnrollmentStatus): Promise<AcademyEnrollmentsResponse> {
  const data = await apiRequest("/api/academy/enrollments", {
    query: { status, page: FIRST_PAGE, limit: ACADEMY_ENROLLMENT_PAGE_SIZE },
  });
  return enrollmentsResponseSchema.parse(data);
}

export async function approveAcademyEnrollment(id: number): Promise<void> {
  await apiRequest(`/api/academy/enrollments/${id}/approve`, { method: "PATCH" });
}

export async function rejectAcademyEnrollment(id: number): Promise<void> {
  await apiRequest(`/api/academy/enrollments/${id}/reject`, { method: "PATCH" });
}
