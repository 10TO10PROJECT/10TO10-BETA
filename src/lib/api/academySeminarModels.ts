// 앱 features/academy/data/models/academy_seminar.dart 중 설명회 목록·단건·등록·수정·신청 설문 폼 모델.
// 신청자·설문 응답·혜택 모델은 academySeminarApplicants.ts 에 있다.
import { z } from "zod";
import { count, flag, objectList, stringList, text } from "./myModels";

/** 설명회 상태 코드 */
export const ACADEMY_SEMINAR_CLOSED = "CLOSED";

/** 신청 설문 항목 형식 */
export const ACADEMY_SEMINAR_FIELD_TEXT = "TEXT";
export const ACADEMY_SEMINAR_FIELD_SINGLE_CHOICE = "SINGLE_CHOICE";
export const ACADEMY_SEMINAR_FIELD_FILE = "FILE";

/** 앱에서 편집할 수 있는 설문 항목 형식 */
export const ACADEMY_SEMINAR_FIELD_TYPES: readonly string[] = [
  ACADEMY_SEMINAR_FIELD_TEXT,
  ACADEMY_SEMINAR_FIELD_SINGLE_CHOICE,
  ACADEMY_SEMINAR_FIELD_FILE,
];

/** 파일 항목이 받을 수 있는 형식 (서버가 정한 순서) */
export const ACADEMY_SEMINAR_FILE_FORMATS: readonly string[] = ["IMAGE", "PDF", "DOC"];

const INTEGER_PATTERN = /^[+-]?\d+$/;

/** 앱 readInt: 숫자 또는 숫자 문자열을 정수로 읽는다. 그 밖에는 null. */
const looseInt = z.preprocess((value) => {
  if (typeof value === "number") return Math.trunc(value);
  if (value === null || value === undefined) return null;
  const raw = String(value);
  return INTEGER_PATTERN.test(raw) ? Number.parseInt(raw, 10) : null;
}, z.number().nullable());

/** 앱 `DateTime.parse(...).toLocal()`: 해석할 수 없으면 응답 전체를 오류로 본다. */
const requiredLocalDateTime = z.string().transform((value, context) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "scheduledAt 을 해석할 수 없습니다." });
    return z.NEVER;
  }
  return date;
});

const seminarBranchSchema = z
  .object({ id: z.number().nullish().catch(null), name: text })
  .nullish()
  .catch(null);

const seminarShape = {
  id: z.number(),
  title: text,
  scheduledAt: requiredLocalDateTime,
  location: text,
  capacity: count,
  /** `RECRUITING` 또는 `CLOSED` */
  status: text,
  checkInCode: text,
  branch: seminarBranchSchema,
  applicationCount: count,
  benefitCount: count,
};

/** `GET /api/academy/seminars` 의 설명회 한 건. scheduledAt 은 로컬 시간이다. */
export interface AcademySeminar {
  id: number;
  title: string;
  scheduledAt: Date;
  location: string;
  capacity: number;
  status: string;
  checkInCode: string;
  branchId: number | null;
  branchName: string;
  applicationCount: number;
  benefitCount: number;
}

type RawSeminar = z.infer<z.ZodObject<typeof seminarShape>>;

function toSeminar(raw: RawSeminar): AcademySeminar {
  return {
    id: Math.trunc(raw.id),
    title: raw.title,
    scheduledAt: raw.scheduledAt,
    location: raw.location,
    capacity: Math.trunc(raw.capacity),
    status: raw.status,
    checkInCode: raw.checkInCode,
    branchId: raw.branch?.id ?? null,
    branchName: raw.branch?.name ?? "",
    applicationCount: Math.trunc(raw.applicationCount),
    benefitCount: Math.trunc(raw.benefitCount),
  };
}

export const academySeminarSchema = z.object(seminarShape).transform(toSeminar);

/** `GET /api/academy/seminars` 응답 래퍼 */
export const academySeminarsResponseSchema = z
  .object({ seminars: z.array(academySeminarSchema).nullish() })
  .transform((response) => response.seminars ?? []);

export function isAcademySeminarClosed(seminar: AcademySeminar): boolean {
  return seminar.status === ACADEMY_SEMINAR_CLOSED;
}

/** 목록 화면에 보이는 설명회 상태 */
export type AcademySeminarDisplayStatus = "ongoing" | "upcoming" | "closed";

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** `CLOSED` 면 종료, 아니면 설명회 날짜(로컬)가 오늘이거나 지났으면 진행 중, 미래면 예정. */
export function academySeminarDisplayStatus(seminar: AcademySeminar, now: Date): AcademySeminarDisplayStatus {
  if (isAcademySeminarClosed(seminar)) return "closed";
  return startOfDay(seminar.scheduledAt) > startOfDay(now) ? "upcoming" : "ongoing";
}

/** `GET /api/academy/seminars/{id}` 응답. 수정 화면이 목록에 없는 대상·설명을 채울 때 쓴다. */
export interface AcademySeminarDetail {
  seminar: AcademySeminar;
  /** 키가 없으면 null(모름), 값이 null 이거나 비었으면 빈 문자열이다. */
  targetDescription: string | null;
  description: string | null;
}

/** 키가 없으면 null, 있으면 문자열(null 은 빈 문자열) */
const presentText = z
  .string()
  .nullish()
  .transform((value) => (value === undefined ? null : (value ?? "")));

export const academySeminarDetailSchema = z
  .object({ ...seminarShape, targetDescription: presentText, description: presentText })
  .transform(
    (raw): AcademySeminarDetail => ({
      seminar: toSeminar(raw),
      targetDescription: raw.targetDescription,
      description: raw.description,
    }),
  );

/** 화면 이동 때 `navigate(path, { state })` 로 넘긴 설명회를 다시 읽는다. 모양이 다르면 null. */
const seminarStateSchema = z.object({
  id: z.number(),
  title: z.string(),
  scheduledAt: z.date(),
  location: z.string(),
  capacity: z.number(),
  status: z.string(),
  checkInCode: z.string(),
  branchId: z.number().nullable(),
  branchName: z.string(),
  applicationCount: z.number(),
  benefitCount: z.number(),
});

export function parseAcademySeminarState(value: unknown): AcademySeminar | null {
  const parsed = seminarStateSchema.safeParse(value);
  if (!parsed.success || Number.isNaN(parsed.data.scheduledAt.getTime())) return null;
  const { data } = parsed;
  return {
    id: data.id,
    title: data.title,
    scheduledAt: data.scheduledAt,
    location: data.location,
    capacity: data.capacity,
    status: data.status,
    checkInCode: data.checkInCode,
    branchId: data.branchId,
    branchName: data.branchName,
    applicationCount: data.applicationCount,
    benefitCount: data.benefitCount,
  };
}

/** `POST /api/academy/seminars` 요청. scheduledAt 은 로컬 시간이고 보낼 때 UTC 로 바꾼다. */
export interface CreateSeminarRequest {
  branchId: number | null;
  title: string;
  scheduledAt: Date;
  location: string;
  targetDescription: string;
  capacity: number;
  description: string | null;
}

export function createSeminarRequestBody(request: CreateSeminarRequest): Record<string, unknown> {
  return {
    ...(request.branchId !== null ? { branchId: request.branchId } : {}),
    title: request.title,
    scheduledAt: request.scheduledAt.toISOString(),
    location: request.location,
    targetDescription: request.targetDescription,
    capacity: request.capacity,
    ...(request.description !== null ? { description: request.description } : {}),
  };
}

/** `PATCH /api/academy/seminars/{id}` 요청. null 이 아닌 필드만 보낸다. */
export interface UpdateSeminarRequest {
  title: string | null;
  scheduledAt: Date | null;
  location: string | null;
  targetDescription: string | null;
  capacity: number | null;
  description: string | null;
}

export function updateSeminarRequestBody(request: UpdateSeminarRequest): Record<string, unknown> {
  return {
    ...(request.title !== null ? { title: request.title } : {}),
    ...(request.scheduledAt !== null ? { scheduledAt: request.scheduledAt.toISOString() } : {}),
    ...(request.location !== null ? { location: request.location } : {}),
    ...(request.targetDescription !== null ? { targetDescription: request.targetDescription } : {}),
    ...(request.capacity !== null ? { capacity: request.capacity } : {}),
    ...(request.description !== null ? { description: request.description } : {}),
  };
}

export function isUpdateSeminarRequestEmpty(request: UpdateSeminarRequest): boolean {
  return Object.keys(updateSeminarRequestBody(request)).length === 0;
}

/** 설문 기본 항목 (편집 불가) */
const fixedFieldSchema = z.object({ question: text, type: text, hint: text });
export type AcademySeminarFixedField = z.infer<typeof fixedFieldSchema>;

/** 설문 커스텀 항목 */
export interface AcademySeminarFormField {
  /** 서버 항목 id. 새로 만든 항목은 null */
  id: number | null;
  /** `TEXT` · `SINGLE_CHOICE` · `FILE` */
  type: string;
  question: string;
  description: string;
  isRequired: boolean;
  /** 객관식 선택지 */
  options: readonly string[];
  /** 파일 항목이 받는 형식(`IMAGE` · `PDF` · `DOC`) */
  allowedFormats: readonly string[];
  /** 파일 항목의 최대 파일 수 */
  maxFileCount: number | null;
  displayOrder: number;
}

const formFieldSchema = z
  .object({
    id: looseInt,
    type: z.string().catch(ACADEMY_SEMINAR_FIELD_TEXT),
    question: text,
    description: text,
    isRequired: flag,
    options: stringList,
    allowedFormats: stringList,
    maxFileCount: looseInt,
    displayOrder: looseInt,
  })
  .transform(
    (raw): AcademySeminarFormField => ({
      id: raw.id,
      type: raw.type,
      question: raw.question,
      description: raw.description,
      isRequired: raw.isRequired,
      options: raw.options,
      allowedFormats: raw.allowedFormats,
      maxFileCount: raw.maxFileCount,
      displayOrder: raw.displayOrder ?? 0,
    }),
  );

/** `GET /api/academy/seminars/{id}/form` 응답. customFields 는 displayOrder 오름차순. */
export interface AcademySeminarForm {
  fixedFields: AcademySeminarFixedField[];
  customFields: AcademySeminarFormField[];
}

export const academySeminarFormSchema = z
  .object({ fixedFields: objectList(fixedFieldSchema), customFields: objectList(formFieldSchema) })
  .transform(
    (raw): AcademySeminarForm => ({
      fixedFields: raw.fixedFields,
      customFields: [...raw.customFields].sort((a, b) => a.displayOrder - b.displayOrder),
    }),
  );

/** 앱이 아는 형식인지. 모르는 형식은 편집하지 않고 받은 값 그대로 다시 보낸다. */
export function isKnownSeminarFieldType(field: AcademySeminarFormField): boolean {
  return ACADEMY_SEMINAR_FIELD_TYPES.includes(field.type);
}

/**
 * 저장 요청의 항목 한 건(`UpsertFormFieldDto`). 형식에 맞는 값만 담는다.
 * 순서는 배열 순서로 정해지므로 displayOrder 는 보내지 않는다.
 * 기존 항목은 id 를 보내야 서버가 항목 id 와 신청자 응답을 유지한다.
 */
export function seminarFormFieldBody(field: AcademySeminarFormField): Record<string, unknown> {
  const known = isKnownSeminarFieldType(field);
  const isChoice = field.type === ACADEMY_SEMINAR_FIELD_SINGLE_CHOICE;
  const isFile = field.type === ACADEMY_SEMINAR_FIELD_FILE;
  return {
    ...(field.id !== null ? { id: field.id } : {}),
    type: field.type,
    question: field.question,
    ...(field.description.length > 0 ? { description: field.description } : {}),
    isRequired: field.isRequired,
    ...(isChoice || (!known && field.options.length > 0) ? { options: field.options } : {}),
    ...(isFile || (!known && field.allowedFormats.length > 0) ? { allowedFormats: field.allowedFormats } : {}),
    ...((isFile || !known) && field.maxFileCount !== null ? { maxFileCount: field.maxFileCount } : {}),
  };
}

/**
 * `PATCH /api/academy/seminars/{id}/form` 요청 본문. 커스텀 항목 전체를 보낸다.
 * id 가 있는 항목은 수정, 없는 항목은 새로 만들고, 빠진 항목은 지운다.
 */
export function saveSeminarFormBody(fields: readonly AcademySeminarFormField[]): Record<string, unknown> {
  return { fields: fields.map(seminarFormFieldBody) };
}
