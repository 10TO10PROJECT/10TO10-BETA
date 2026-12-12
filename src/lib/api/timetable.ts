// 학부모 시간표 API. 앱의 ParentTimetableApi / ParentTimetableRepository 와
// 자녀 목록 조회(UsersApi.getChildren)에 해당한다.
import { z } from "zod";
import { apiRequest } from "./client";

const TIMETABLE_PATH = "/api/parent/timetable";
const CHILDREN_PATH = "/api/users/me/children";

/** 앱 readObjectList: 리스트가 아니면 빈 목록, 객체가 아닌 항목은 뺀다. */
function objectList<T extends z.ZodTypeAny>(item: T) {
  return z.preprocess(
    (value) =>
      Array.isArray(value) ? value.filter((entry) => typeof entry === "object" && entry !== null && !Array.isArray(entry)) : [],
    z.array(item),
  );
}

/** 앱 readInt: 숫자 또는 숫자 문자열. 못 읽으면 null. */
const looseInt = z.preprocess((value) => {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return Math.trunc(value);
  const parsed = Number.parseInt(String(value), 10);
  return Number.isNaN(parsed) ? null : parsed;
}, z.number().nullable());

const upperString = z
  .string()
  .catch("")
  .transform((value) => value.toUpperCase());

const slotSchema = z.object({
  /** `MON` ~ `SUN` */
  dayOfWeek: upperString,
  startTime: z.string().catch(""),
  endTime: z.string().catch(""),
});
export type TimetableSlot = z.infer<typeof slotSchema>;

export const timetableEntrySchema = z.object({
  id: z.number(),
  /** 대상 자녀. 자녀 구분 전에 만든 일정은 null */
  childId: looseInt,
  title: z.string().catch(""),
  organizationName: z.string().nullish(),
  schedules: objectList(slotSchema),
  scheduleText: z.string().nullish(),
});
export type TimetableEntry = z.infer<typeof timetableEntrySchema>;

const enrolledCourseSchema = z
  .object({
    enrollmentId: z.number(),
    /** `APPROVED` | `PENDING` */
    status: upperString,
    statusLabel: z.string().nullish(),
    title: z.string().nullish(),
    courseName: z.string().nullish(),
    organizationName: z.string().nullish(),
    schedules: objectList(slotSchema),
    scheduleText: z.string().nullish(),
  })
  .transform(({ courseName, title, ...rest }) => ({ ...rest, title: title ?? courseName ?? "" }));
/** 시간표에 함께 그리는 수강 신청 강좌. 학원이 승인하기 전에는 status 가 PENDING 이다. */
export type TimetableEnrolledCourse = z.infer<typeof enrolledCourseSchema>;

const timetableResponseSchema = z.object({
  childName: z.string().nullish(),
  /** 학부모가 직접 추가한 일정 */
  entries: objectList(timetableEntrySchema),
  /** 수강 신청한 강좌(승인·승인 대기) */
  enrolledCourses: objectList(enrolledCourseSchema),
});
export type TimetableResponse = z.infer<typeof timetableResponseSchema>;

const PENDING_STATUS = "PENDING";

export function isPendingCourse(course: TimetableEnrolledCourse): boolean {
  return course.status === PENDING_STATUS;
}

export interface TimetableEntryInput {
  /** 추가할 때 빼면 대표 자녀, 수정할 때 빼면 기존 자녀가 유지된다. */
  childId?: number | null;
  title: string;
  organizationName?: string | null;
  schedules: TimetableSlot[];
}

function toRequestBody(input: TimetableEntryInput): Record<string, unknown> {
  return {
    ...(input.childId !== null && input.childId !== undefined ? { childId: input.childId } : {}),
    title: input.title,
    ...(input.organizationName ? { organizationName: input.organizationName } : {}),
    schedules: input.schedules.map(({ dayOfWeek, startTime, endTime }) => ({ dayOfWeek, startTime, endTime })),
  };
}

/** childId 가 없으면 모든 자녀의 시간표다. 승인 대기 수강 신청도 함께 받는다. */
export async function getTimetable(childId?: number | null): Promise<TimetableResponse> {
  const data = await apiRequest(TIMETABLE_PATH, { query: { childId, includePending: "true" } });
  return timetableResponseSchema.parse(data);
}

export async function createTimetableEntry(input: TimetableEntryInput): Promise<TimetableEntry> {
  const data = await apiRequest(TIMETABLE_PATH, { method: "POST", body: toRequestBody(input) });
  return timetableEntrySchema.parse(data);
}

export async function updateTimetableEntry(id: number, input: TimetableEntryInput): Promise<TimetableEntry> {
  const data = await apiRequest(`${TIMETABLE_PATH}/${id}`, { method: "PATCH", body: toRequestBody(input) });
  return timetableEntrySchema.parse(data);
}

export async function deleteTimetableEntry(id: number): Promise<void> {
  await apiRequest(`${TIMETABLE_PATH}/${id}`, { method: "DELETE" });
}

const UNNAMED_CHILD_LABEL = "학생";

const parentChildSchema = z
  .object({
    id: z.number(),
    name: z.string().catch(""),
    gradeLabel: z.string().nullish(),
    isPrimary: z.boolean().catch(false),
  })
  // 이름이 없는 예전 데이터는 '학생'으로 보여 준다.
  .transform((child) => ({ ...child, displayName: child.name.trim() === "" ? UNNAMED_CHILD_LABEL : child.name }));
/** 학부모의 자녀. 첫 번째가 대표 자녀다. id 를 시간표 API 의 childId 로 쓴다. */
export type ParentChild = z.infer<typeof parentChildSchema>;

const childrenResponseSchema = z.object({ children: objectList(parentChildSchema) });

export async function getParentChildren(): Promise<ParentChild[]> {
  const data = await apiRequest(CHILDREN_PATH);
  return childrenResponseSchema.parse(data).children;
}
