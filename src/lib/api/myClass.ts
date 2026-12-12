// 학부모 MY CLASS API. 앱의 ParentMyClassApi / ParentMyClassRepository 에 해당한다.
import { z } from "zod";
import { apiRequest } from "./client";

const MY_CLASS_PATH = "/api/parent/my-class";

const COURSE_SUBJECTS = ["MATH", "ENGLISH", "KOREAN", "SCIENCE", "SOCIAL", "ART", "CODING", "MUSIC", "ETC"] as const;
export type CourseSubject = (typeof COURSE_SUBJECTS)[number];

export const COURSE_SUBJECT_LABELS: Record<CourseSubject, string> = {
  MATH: "수학",
  ENGLISH: "영어",
  KOREAN: "국어",
  SCIENCE: "과학",
  SOCIAL: "사회",
  ART: "미술",
  CODING: "코딩",
  MUSIC: "음악",
  ETC: "기타",
};

const DAYS_OF_WEEK = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const;
export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

// 앱이 모르는 과목 값은 기타로 읽는다.
const subjectSchema = z.enum(COURSE_SUBJECTS).catch("ETC");

const classScheduleSchema = z.object({
  dayOfWeek: z.enum(DAYS_OF_WEEK),
  startTime: z.string(),
  endTime: z.string(),
});
export type ClassSchedule = z.infer<typeof classScheduleSchema>;

const myClassListItemSchema = z.object({
  enrollmentId: z.number(),
  courseId: z.number(),
  courseName: z.string(),
  subject: subjectSchema,
  organizationId: z.number(),
  organizationName: z.string(),
  organizationLogoUrl: z.string().nullish(),
  schedules: z.array(classScheduleSchema),
});
export type MyClassListItem = z.infer<typeof myClassListItemSchema>;

const myClassListResponseSchema = z.object({ classes: z.array(myClassListItemSchema) });

const myClassDetailSchema = z.object({
  enrollmentId: z.number(),
  courseId: z.number(),
  courseName: z.string(),
  subject: subjectSchema,
  teacherName: z.string().nullish(),
  schedules: z.array(classScheduleSchema),
  organization: z.object({
    id: z.number(),
    name: z.string(),
    logoUrl: z.string().nullish(),
  }),
});
export type MyClassDetail = z.infer<typeof myClassDetailSchema>;

export async function getMyClasses(): Promise<MyClassListItem[]> {
  const data = await apiRequest(MY_CLASS_PATH);
  return myClassListResponseSchema.parse(data).classes;
}

export async function getMyClassDetail(enrollmentId: number): Promise<MyClassDetail> {
  const data = await apiRequest(`${MY_CLASS_PATH}/${enrollmentId}`);
  return myClassDetailSchema.parse(data);
}

/** 승인 대기 중인 수강 신청을 취소한다. */
export async function cancelEnrollment(enrollmentId: number): Promise<void> {
  await apiRequest(`${MY_CLASS_PATH}/enrollments/${enrollmentId}`, { method: "DELETE" });
}
