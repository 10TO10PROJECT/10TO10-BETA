// 앱(10TO10-FE) `features/research/data/research_models.dart` 의 상세 화면용 모델.
// 서버가 준 문자열은 글자로만 쓴다. HTML 이나 지시문으로 해석하지 않는다.
import { z } from "zod";

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** 앱 text(): 문자열이 아니면 빈 문자열. */
const text = z.string().catch("");
/** 앱 `as String?`: 문자열이 아니면 null. */
const optionalText = z.string().nullish().catch(null);
/** 앱 `(x as num?)?.toInt()` */
const optionalInt = z
  .number()
  .nullish()
  .catch(null)
  .transform((value) => (typeof value === "number" ? Math.trunc(value) : null));
const count = z
  .number()
  .catch(0)
  .transform((value) => Math.trunc(value));
/** 앱 strings(): 배열에서 문자열만 남긴다. */
const strings = z.preprocess(
  (value) => (Array.isArray(value) ? value.filter((item) => typeof item === "string") : []),
  z.array(z.string()),
);
/** 화면에 그대로 이어 붙여 보여 주는 연도 목록 */
const yearList = z.preprocess(
  (value) => (Array.isArray(value) ? value.filter((item) => typeof item === "string" || typeof item === "number") : []),
  z.array(z.union([z.string(), z.number()])),
);
const refId = z.union([z.string(), z.number()]).nullish().catch(null);

/** 앱 objectMap(): 객체가 아니면 빈 객체로 읽는다. */
const lenientObject = <Shape extends z.ZodRawShape>(shape: Shape) =>
  z.preprocess((value) => (isPlainObject(value) ? value : {}), z.object(shape));
/** 앱 objectList(): 배열이 아니면 빈 배열. */
const lenientList = <Item extends z.ZodTypeAny>(item: Item) =>
  z.preprocess((value) => (Array.isArray(value) ? value : []), z.array(item));

const sourceSchema = lenientObject({
  id: refId,
  publisher: text,
  canonicalUrl: text,
  iconUrl: optionalText,
  lastVerifiedAt: text,
  fetchedAt: text,
});
export type ResearchSource = z.infer<typeof sourceSchema>;

const evidenceSchema = lenientObject({
  id: refId,
  sourceRevisionId: refId,
  excerpt: text,
  // 앱은 locator·attachment 가 "비어 있는지"로 표시 여부를 정한다.
  locator: z.preprocess((value) => (isPlainObject(value) && Object.keys(value).length > 0 ? value : null), z
    .object({ value: text })
    .nullable()),
  attachment: z.preprocess(
    (value) => (isPlainObject(value) && Object.keys(value).length > 0 ? value : null),
    z.object({ parseStatus: text }).nullable(),
  ),
});
export type ResearchEvidence = z.infer<typeof evidenceSchema>;

const audienceSchema = lenientObject({
  currentGrades: strings,
  preparatoryGrades: strings,
  gradeAcademicYear: z.union([z.string(), z.number()]).nullish().catch(null),
  curriculumAcademicYears: yearList,
  admissionYears: yearList,
});
export type ResearchAudienceInfo = z.infer<typeof audienceSchema>;

const claimSchema = lenientObject({ id: refId, text, evidenceIds: strings });
export type ResearchClaim = z.infer<typeof claimSchema>;

/** 앱이 그리는 본문 블록은 소제목·주장 목록·편집자 주 한 종류다. */
const blockSchema = lenientObject({ heading: text, claimIds: strings, editorialNote: text });
export type ResearchBlock = z.infer<typeof blockSchema>;

export const interactionSchema = lenientObject({
  liked: z.unknown().transform((value) => value === true),
  likeCount: count,
  commentCount: count,
});
export type ArticleInteraction = z.infer<typeof interactionSchema>;

export const articleDetailSchema = lenientObject({
  id: text,
  title: text,
  status: text,
  revisionId: text,
  category: text,
  thumbnailUrl: optionalText,
  summaryClaimIds: strings,
  recommendationReasons: strings,
  claims: lenientList(claimSchema),
  blocks: lenientList(blockSchema),
  sources: lenientList(sourceSchema),
  evidence: lenientList(evidenceSchema),
  audience: audienceSchema,
  publishedAt: text,
  correctedAt: text,
  correctionReason: text,
  interaction: interactionSchema,
});
export type ArticleDetail = z.infer<typeof articleDetailSchema>;

export interface ResearchComment {
  id: string;
  body: string;
  parentId: string | null;
  deleted: boolean;
  authorId: number | null;
  author: string;
  createdAt: string;
  replies: ResearchComment[];
}

const rawCommentSchema: z.ZodType<ResearchComment, z.ZodTypeDef, unknown> = z.lazy(() =>
  lenientObject({
    id: text,
    body: text,
    parentId: optionalText,
    deleted: z.unknown().transform((value) => value === true),
    author: lenientObject({ id: optionalInt, displayName: text }),
    createdAt: text,
    replies: lenientList(rawCommentSchema),
  }).transform(
    (raw): ResearchComment => ({
      id: raw.id,
      body: raw.body,
      parentId: raw.parentId ?? null,
      deleted: raw.deleted,
      authorId: raw.author.id,
      author: raw.author.displayName,
      createdAt: raw.createdAt,
      replies: raw.replies,
    }),
  ),
);
export const commentSchema = rawCommentSchema;

export const commentPageSchema = lenientObject({
  items: lenientList(commentSchema),
  nextCursor: optionalText,
});

export type SeminarKind = "NATIVE" | "EXTERNAL";
export interface SeminarRef {
  kind: SeminarKind;
  id: string | number;
}

/** 앱 SeminarRef.fromJson: NATIVE 는 양의 정수, EXTERNAL 은 비어 있지 않은 문자열만 받는다. */
const seminarRefSchema = z.union([
  z.object({ kind: z.literal("NATIVE"), id: z.number().int().positive() }),
  z.object({ kind: z.literal("EXTERNAL"), id: z.string().min(1) }),
]);

const DIRECT_JOINED = "DIRECT_JOINED";

const organizerSchema = lenientObject({
  displayName: text,
  registrationState: text,
  badge: lenientObject({ label: optionalText, explanation: text }),
}).transform((raw) => ({
  displayName: raw.displayName,
  badgeLabel: raw.registrationState === DIRECT_JOINED ? (raw.badge.label ?? null) : null,
  badgeExplanation: raw.badge.explanation,
}));

const applicationSchema = lenientObject({
  mode: text,
  label: text,
  destinationHost: text,
  reason: text,
  lastCheckedAt: text,
});

export const seminarDetailSchema = lenientObject({
  ref: seminarRefSchema,
  title: text,
  thumbnailUrl: optionalText,
  subject: optionalText,
  summary: text,
  contentOrigin: text,
  organizer: organizerSchema,
  application: applicationSchema,
  capacity: optionalInt,
  scheduledAt: optionalText,
  location: lenientObject({ displayText: text }),
  availability: text,
  sources: lenientList(sourceSchema),
  evidence: lenientList(evidenceSchema),
  audience: audienceSchema,
});
export type SeminarDetail = z.infer<typeof seminarDetailSchema>;

/** 외부 신청 링크로 이동할 수 있는 상태인지 (앱 externalAvailable) */
export const isExternalAvailable = (seminar: SeminarDetail): boolean =>
  seminar.application.mode === "EXTERNAL" && seminar.availability === "OPEN";

export const researchProfileSchema = lenientObject({
  childId: optionalInt,
  grade: optionalText,
  gradeAcademicYear: optionalInt,
  currentAcademicYear: optionalInt,
  needsAcademicYearConfirmation: z.unknown().transform((value) => value === true),
});
export type ResearchProfile = z.infer<typeof researchProfileSchema>;

export const INVALID_PUBLIC_URL_MESSAGE = "확인할 수 없는 외부 주소예요.";
export const INVALID_EXTERNAL_OPEN_MESSAGE = "외부 이동 응답을 확인할 수 없어요.";

const HTTPS_PROTOCOL = "https:";
const NUMERIC_HOST = /^\d+(\.\d+)*$/;

/** 화면에 그대로 보여 줄 수 있는 검증 실패. 앱의 FormatException 에 해당한다. */
export class ResearchFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ResearchFormatError";
  }
}

/**
 * 앱 validatedPublicUri: https, 사용자 정보 없음, 기본 포트(443), localhost·사설 이름·IP 가 아닌 주소만 통과시킨다.
 * 통과하지 못하면 ResearchFormatError 를 던진다.
 */
export function validatedPublicUrl(value: string): URL {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new ResearchFormatError(INVALID_PUBLIC_URL_MESSAGE);
  }
  // 끝의 점("localhost.")으로 검사를 피하지 못하게 떼고 본다.
  const host = url.hostname.toLowerCase().replace(/\.+$/, "");
  const rejected =
    url.protocol !== HTTPS_PROTOCOL ||
    host.length === 0 ||
    url.username !== "" ||
    url.password !== "" ||
    // URL 은 https 의 443 을 빈 문자열로 정규화한다. 값이 남아 있으면 다른 포트다.
    url.port !== "" ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.includes(":") ||
    NUMERIC_HOST.test(host);
  if (rejected) throw new ResearchFormatError(INVALID_PUBLIC_URL_MESSAGE);
  return url;
}

export interface ExternalOpenResult {
  destination: URL;
  clickId: string;
}

const externalOpenSchema = lenientObject({
  validatedDestination: text,
  clickId: text,
  applicationCompleted: z.unknown(),
});

/** 앱 ExternalOpenResult.fromJson: 주소 검증 + clickId 존재 + applicationCompleted 가 정확히 false. */
export function parseExternalOpenResult(data: unknown): ExternalOpenResult {
  const raw = externalOpenSchema.parse(data);
  const destination = validatedPublicUrl(raw.validatedDestination);
  if (raw.clickId.length === 0 || raw.applicationCompleted !== false) {
    throw new ResearchFormatError(INVALID_EXTERNAL_OPEN_MESSAGE);
  }
  return { destination, clickId: raw.clickId };
}

/** 출처 아이콘 주소. 공개 https 주소가 아니면 쓰지 않는다. (앱 sourceIconUrl) */
export function sourceIconUrl(source: ResearchSource): string | null {
  if (!source.iconUrl) return null;
  try {
    return validatedPublicUrl(source.iconUrl).toString();
  } catch {
    return null;
  }
}
