// 앱(10TO10-FE) `features/explore/data/models/parent_explore.dart` 의 응답 모양과 해석 규칙.
// 앱의 json_read.dart 처럼 타입이 맞지 않는 값은 던지지 않고 빈 값으로 읽는다.
import { z } from "zod";

const DIRECT_JOINED = "DIRECT_JOINED";
const UNCLAIMED = "UNCLAIMED";

const text = z.string().catch("");
const optionalText = z.string().nullable().catch(null);
const optionalInt = z.number().nullable().catch(null);
const flag = z.boolean().catch(false);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** 앱 readObjectList: 리스트가 아니면 빈 리스트, 맵이 아닌 항목은 건너뛴다. */
export const objectList = <T extends z.ZodTypeAny>(item: T) =>
  z
    .unknown()
    .transform((value) => (Array.isArray(value) ? value.filter(isRecord) : []))
    .pipe(z.array(item));

/** 앱 readNonEmptyStrings: 항목을 문자열로 바꿔 빈 문자열을 뺀다. */
const nonEmptyStrings = z
  .unknown()
  .transform((value) => (Array.isArray(value) ? value.map(String).filter((item) => item.length > 0) : []));

/** 앱 readDouble: 좌표는 문자열로 오기도 한다. */
const coordinate = z.unknown().transform((value): number | null => {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const parsed = Number.parseFloat(value);
  return Number.isNaN(parsed) ? null : parsed;
});

// ── 운영 시간 ──────────────────────────────────────────────
export const WEEKDAY_CODES = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const;
const WEEKDAY_LABELS: Record<string, string> = {
  MON: "월",
  TUE: "화",
  WED: "수",
  THU: "목",
  FRI: "금",
  SAT: "토",
  SUN: "일",
};
const CLOCK_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const scheduleSchema = z.object({ dayOfWeek: text, startTime: text, endTime: text });
export type AcademyOperatingSchedule = z.infer<typeof scheduleSchema>;

/** 요일·시각 형식이 맞고 같은 날 안에서 끝나는 운영 시간만 보여 준다. */
function isValidSchedule(schedule: AcademyOperatingSchedule): boolean {
  return (
    schedule.dayOfWeek in WEEKDAY_LABELS &&
    CLOCK_PATTERN.test(schedule.startTime) &&
    CLOCK_PATTERN.test(schedule.endTime) &&
    schedule.startTime < schedule.endTime
  );
}

export const scheduleDayLabel = (schedule: AcademyOperatingSchedule): string =>
  WEEKDAY_LABELS[schedule.dayOfWeek] ?? "";

// ── 학원 (목록 항목 · 프로필) ─────────────────────────────────
const badgeSchema = z.object({ label: optionalText, explanation: optionalText }).nullable().catch(null);

// 목록(ExploreAcademy)과 프로필(AcademyProfile)은 phone·description 만 다르다. 목록에서는 둘 다 null 이다.
const academySchema = z
  .object({
    id: z.number(),
    name: text,
    logoUrl: optionalText,
    subjectLabel: optionalText,
    tags: nonEmptyStrings,
    address: optionalText,
    phone: optionalText,
    description: optionalText,
    lat: coordinate,
    lng: coordinate,
    isBookmarked: flag,
    registrationState: z.string().catch(UNCLAIMED),
    badge: badgeSchema,
    ctaChatEnabled: flag,
    ctaConsultationEnabled: flag,
    bannerUrl: optionalText,
    targetGrades: nonEmptyStrings,
    schedules: objectList(scheduleSchema).transform((schedules) => schedules.filter(isValidSchedule)),
    websiteUrl: optionalText,
    blogUrl: optionalText,
    instagramUrl: optionalText,
  })
  .transform(({ badge, ...academy }) => {
    // 배지와 앱 상담은 직접 가입한 학원에만 보여 준다.
    const directlyJoined = academy.registrationState === DIRECT_JOINED;
    return {
      ...academy,
      directlyJoined,
      badgeLabel: directlyJoined ? (badge?.label ?? null) : null,
      badgeExplanation: badge?.explanation ?? null,
      ctaChatEnabled: directlyJoined && academy.ctaChatEnabled,
      ctaConsultationEnabled: directlyJoined && academy.ctaConsultationEnabled,
    };
  });

export type ExploreAcademy = z.infer<typeof academySchema>;
export type AcademyProfile = ExploreAcademy;
export const academyProfileSchema = academySchema;
export const academiesResponseSchema = z.object({ academies: objectList(academySchema) });

// ── 소식 · 강사진 ───────────────────────────────────────────
const newsItemSchema = z.object({
  id: z.number(),
  title: text,
  content: optionalText,
  createdAt: optionalText,
});
export type AcademyNewsItem = z.infer<typeof newsItemSchema>;
export const newsResponseSchema = z.object({ news: objectList(newsItemSchema) });

const teacherSchema = z.object({
  id: z.number(),
  name: text,
  roleLabel: optionalText,
  profileImageUrl: optionalText,
  bio: optionalText,
  tags: nonEmptyStrings,
});
export type AcademyTeacher = z.infer<typeof teacherSchema>;
export const teachersResponseSchema = z.object({ teachers: objectList(teacherSchema) });

// ── 강좌 ──────────────────────────────────────────────────
const PENDING = "PENDING";

/** 신청한 강좌의 상태 문구. 승인 전이면 '승인 대기'다. */
export const courseRegisteredLabel = (enrollmentStatus: string | null): string =>
  enrollmentStatus?.toUpperCase() === PENDING ? "승인 대기" : "등록됨";

const courseCommon = {
  id: z.number(),
  // 강좌 이름. 명세는 `name` 이지만 서버는 `title` 로 보낸다.
  name: optionalText,
  title: optionalText,
  subjectLabel: optionalText,
  scheduleText: optionalText,
  tuitionFee: optionalInt,
  isRegistered: flag,
  /** `PENDING` | `APPROVED` | `REJECTED` | null */
  enrollmentStatus: optionalText,
};

const courseSchema = z
  .object(courseCommon)
  .transform(({ title, ...course }) => ({ ...course, name: course.name ?? title ?? "" }));
export type AcademyCourse = z.infer<typeof courseSchema>;
export const coursesResponseSchema = z.object({ courses: objectList(courseSchema) });

const curriculumItemSchema = z.object({ title: text, description: optionalText });

export const courseDetailSchema = z
  .object({
    ...courseCommon,
    description: optionalText,
    gradeLabels: nonEmptyStrings,
    curricula: z.unknown(),
    curriculum: z.unknown(),
  })
  .transform(({ title, curriculum, ...course }) => ({
    ...course,
    name: course.name ?? title ?? "",
    curricula: objectList(curriculumItemSchema).parse(course.curricula ?? curriculum),
  }));
export type CourseDetail = z.infer<typeof courseDetailSchema>;

// ── 방문 상담 ───────────────────────────────────────────────
const availableDateSchema = z.object({ date: text, slots: nonEmptyStrings });
export type ConsultationAvailableDate = z.infer<typeof availableDateSchema>;
export const consultationSlotsSchema = z.object({
  branchId: optionalInt,
  availableDates: objectList(availableDateSchema),
});
export type ConsultationSlotsResponse = z.infer<typeof consultationSlotsSchema>;

export interface CreateConsultationRequest {
  /** `2026-07-01` */
  date: string;
  /** `14:00` */
  time: string;
  studentName: string;
  /** `PRESCHOOL` | `ELEM_1` … `HIGH_3` | `N_YEAR` | `ADULT` | `ETC` */
  studentGrade: string;
  notes: string | null;
}

// ── 채팅 상담 ───────────────────────────────────────────────
const inquiryTeacherSchema = z
  .object({
    id: z.number(),
    name: text,
    roleLabel: optionalText,
    description: optionalText,
    bio: optionalText,
    profileImageUrl: optionalText,
  })
  .transform(({ bio, ...teacher }) => ({ ...teacher, description: teacher.description ?? bio }));
export type InquiryTeacher = z.infer<typeof inquiryTeacherSchema>;
export const inquiryTeachersResponseSchema = z.object({ teachers: objectList(inquiryTeacherSchema) });

// ── 학년 ──────────────────────────────────────────────────
// 앱 ChildGrade 의 API 값과 화면 표기
const GRADE_LABELS: Record<string, string> = {
  PRESCHOOL: "유아",
  ELEM_1: "초1",
  ELEM_2: "초2",
  ELEM_3: "초3",
  ELEM_4: "초4",
  ELEM_5: "초5",
  ELEM_6: "초6",
  MIDDLE_1: "중1",
  MIDDLE_2: "중2",
  MIDDLE_3: "중3",
  HIGH_1: "고1",
  HIGH_2: "고2",
  HIGH_3: "고3",
  N_YEAR: "N수",
  ADULT: "성인",
  ETC: "그 외",
};
const FALLBACK_GRADE = "ETC";

/** 화면 표기(`중1`)를 API 값(`MIDDLE_1`)으로 바꾼다. 모르는 표기는 `ETC`. */
export function gradeLabelToApiValue(label: string): string {
  const match = Object.entries(GRADE_LABELS).find(([, gradeLabel]) => gradeLabel === label);
  return match ? match[0] : FALLBACK_GRADE;
}

const gradeRange = (prefix: string, count: number): string[] =>
  Array.from({ length: count }, (_, index) => `${prefix}_${index + 1}`);

const SCHOOL_GROUPS: readonly { grades: string[]; label: string }[] = [
  { grades: gradeRange("ELEM", 6), label: "초등학생" },
  { grades: gradeRange("MIDDLE", 3), label: "중학생" },
  { grades: gradeRange("HIGH", 3), label: "고등학생" },
];

/** 대상 학년 문구. 한 학교급 전체면 `초등학생`처럼 묶고 나머지는 학년 표기로 잇는다. */
export function academyTargetLabel(grades: readonly string[]): string {
  let remaining = [...new Set(grades)];
  const labels: string[] = [];
  for (const group of SCHOOL_GROUPS) {
    if (group.grades.every((grade) => remaining.includes(grade))) {
      labels.push(group.label);
      remaining = remaining.filter((grade) => !group.grades.includes(grade));
    }
  }
  const rest = remaining.map((grade) => GRADE_LABELS[grade]).filter((label): label is string => Boolean(label));
  return [...labels, ...rest].join(" · ");
}
