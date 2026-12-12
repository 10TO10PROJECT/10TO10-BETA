// 앱(10TO10-FE) `features/explore/data` 중 설명회에 해당하는 호출.
//   GET  /api/parent/explore/seminars/{id}
//   POST /api/parent/explore/seminars/{id}/apply
import { z } from "zod";
import { apiRequest } from "./client";
import {
  gradeLabelToApiValue,
  lenientBool,
  lenientString,
  objectList,
  optionalInt,
  optionalString,
} from "./seminarSchemas";

const DIRECT_JOINED = "DIRECT_JOINED";
const UNCLAIMED = "UNCLAIMED";

/** 제공 자료는 문자열이거나 `{title, description}` 객체로 온다. 그 밖의 값은 빈 항목. */
const benefitSchema = z.unknown().transform((value): SeminarBenefit => {
  if (typeof value === "string") return { title: value, description: null };
  const parsed = z.object({ title: optionalString, description: optionalString }).safeParse(value);
  if (!parsed.success) return { title: null, description: null };
  return { title: parsed.data.title ?? null, description: parsed.data.description ?? null };
});

const formFieldSchema = z.object({
  key: lenientString,
  label: lenientString,
  type: optionalString,
  required: lenientBool,
});

const badgeSchema = z.object({ label: optionalString, explanation: optionalString });

const seminarDetailSchema = z.object({
  id: z.number(),
  organizationId: optionalInt,
  organizationName: optionalString,
  organizationLogoUrl: optionalString,
  title: lenientString,
  description: optionalString,
  thumbnailUrl: optionalString,
  location: optionalString,
  scheduledAt: z.unknown(),
  statusLabel: optionalString,
  dDay: optionalInt,
  capacity: optionalInt,
  applicantCount: optionalInt,
  capacityText: z.unknown(),
  isApplied: lenientBool,
  subjectLabel: optionalString,
  targetDescription: optionalString,
  registrationState: optionalString,
  badge: z.unknown(),
  canApply: z.unknown(),
  benefits: z.array(benefitSchema).catch([]),
  formFields: objectList(formFieldSchema),
});

export interface SeminarBenefit {
  title: string | null;
  description: string | null;
}

export type SeminarFormField = z.infer<typeof formFieldSchema>;

export interface SeminarDetail {
  id: number;
  organizationId: number | null;
  organizationName: string | null;
  organizationLogoUrl: string | null;
  title: string;
  description: string | null;
  thumbnailUrl: string | null;
  location: string | null;
  /** ISO 시각 문자열. 없으면 null. */
  scheduledAt: string | null;
  statusLabel: string | null;
  dDay: number | null;
  capacity: number | null;
  applicantCount: number | null;
  isApplied: boolean;
  benefits: SeminarBenefit[];
  formFields: SeminarFormField[];
  subjectLabel: string | null;
  targetDescription: string | null;
  registrationState: string;
  /** 직접 가입한 학원(DIRECT_JOINED)일 때만 값이 있다. */
  badgeLabel: string | null;
  badgeExplanation: string | null;
  canApply: boolean;
}

const CAPACITY_TEXT_PATTERN = /^\s*(\d+)\s*\/\s*(\d+)/;

/** `"1/40명"` 형식의 인원 문구를 신청 인원과 정원으로 나눈다. 형식이 다르면 null. */
function capacityFromText(text: unknown): { applicants: number; capacity: number } | null {
  if (typeof text !== "string") return null;
  const match = CAPACITY_TEXT_PATTERN.exec(text);
  if (!match) return null;
  return { applicants: Number.parseInt(match[1], 10), capacity: Number.parseInt(match[2], 10) };
}

function toSeminarDetail(raw: z.infer<typeof seminarDetailSchema>): SeminarDetail {
  const fromText = capacityFromText(raw.capacityText);
  const badge = badgeSchema.safeParse(raw.badge);
  const registrationState = raw.registrationState ?? UNCLAIMED;
  return {
    id: Math.trunc(raw.id),
    organizationId: raw.organizationId,
    organizationName: raw.organizationName,
    organizationLogoUrl: raw.organizationLogoUrl,
    title: raw.title,
    description: raw.description,
    thumbnailUrl: raw.thumbnailUrl,
    location: raw.location,
    scheduledAt: raw.scheduledAt == null ? null : String(raw.scheduledAt),
    statusLabel: raw.statusLabel,
    dDay: raw.dDay,
    capacity: raw.capacity ?? fromText?.capacity ?? null,
    applicantCount: raw.applicantCount ?? fromText?.applicants ?? null,
    isApplied: raw.isApplied,
    benefits: raw.benefits,
    formFields: raw.formFields,
    subjectLabel: raw.subjectLabel,
    targetDescription: raw.targetDescription,
    registrationState,
    badgeLabel: registrationState === DIRECT_JOINED && badge.success ? badge.data.label : null,
    badgeExplanation: badge.success ? badge.data.explanation : null,
    canApply: raw.canApply === true,
  };
}

export async function getSeminarDetail(id: number): Promise<SeminarDetail> {
  const json = await apiRequest(`/api/parent/explore/seminars/${id}`);
  return toSeminarDetail(seminarDetailSchema.parse(json));
}

export interface SeminarApplicationInput {
  studentName: string;
  /** 화면 학년 문구(`중1` 등). 보낼 때 API 값으로 바꾼다. */
  gradeLabel: string;
  attendeeCount: number;
  /** 비어 있으면 보내지 않는다. */
  notes: string;
}

export async function applySeminar(seminarId: number, input: SeminarApplicationInput): Promise<void> {
  await apiRequest(`/api/parent/explore/seminars/${seminarId}/apply`, {
    method: "POST",
    body: {
      studentName: input.studentName,
      studentGrade: gradeLabelToApiValue(input.gradeLabel),
      attendeeCount: input.attendeeCount,
      ...(input.notes.length > 0 ? { notes: input.notes } : {}),
    },
  });
}

export const seminarDetailQueryKey = (id: number) => ["api", "seminar", "detail", id] as const;
