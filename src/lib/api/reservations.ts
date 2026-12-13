// 앱(10TO10-FE) `features/reservation/data/parent_reservations_api.dart` 와 같은 호출.
//   GET   /api/parent/reservations?type=&page=&pageSize=
//   GET   /api/parent/reservations/consultations/{id}
//   GET   /api/parent/reservations/seminars/{applicationId}
//   PATCH /api/parent/reservations/consultations/{id}/cancel
//   PATCH /api/parent/reservations/seminars/{applicationId}/cancel
import { z } from "zod";
import { apiRequest } from "./client";
import {
  lenientBool,
  lenientString,
  objectList,
  optionalDouble,
  optionalInt,
  optionalObject,
  optionalString,
} from "./seminarSchemas";

const DEFAULT_TYPE = "ALL";
const FIRST_PAGE = 1;
const DEFAULT_PAGE_SIZE = 50;
const SEMINAR_KIND = "SEMINAR";
const CANCEL_CODE_PREFIX = "CANCEL";
const CANCEL_DISPLAY_WORD = "취소";

/** ISO 시각 문자열로 읽는다. 값이 없으면 null. (앱 readLocalDateTime 의 입력) */
const optionalDateString = z.unknown().transform((value) => (value == null ? null : String(value)));

const countSchema = z
  .number()
  .catch(0)
  .transform((value) => Math.trunc(value));

const summarySchema = z.object({ consultationCount: countSchema, seminarCount: countSchema });

const itemSchema = z.object({
  kind: lenientString,
  id: optionalInt,
  applicationId: optionalInt,
  seminarId: optionalInt,
  title: optionalString,
  organizationName: lenientString,
  organizationLogoUrl: optionalString,
  address: optionalString,
  lat: optionalDouble,
  lng: optionalDouble,
  scheduledAt: optionalDateString,
  status: optionalString,
  applicationStatus: optionalString,
  displayStatus: optionalString,
  waitlistPosition: optionalInt,
});

const reservationsResponseSchema = z.object({
  summary: optionalObject(summarySchema),
  items: objectList(itemSchema),
});

export type ParentReservationKind = "consultation" | "seminar";
export type ParentReservationSummary = z.infer<typeof summarySchema>;

export interface ParentReservationItem extends Omit<z.infer<typeof itemSchema>, "kind" | "title"> {
  kind: ParentReservationKind;
  /** 설명회는 설명회 제목(없으면 기관 이름), 방문상담은 기관 이름. */
  title: string;
}

export interface ParentReservationsResponse {
  summary: ParentReservationSummary;
  items: ParentReservationItem[];
}

function toItem(raw: z.infer<typeof itemSchema>): ParentReservationItem {
  const isSeminar = raw.kind.toUpperCase() === SEMINAR_KIND;
  return {
    ...raw,
    kind: isSeminar ? "seminar" : "consultation",
    title: isSeminar ? (raw.title ?? raw.organizationName) : raw.organizationName,
  };
}

/** 취소된 예약. 상태 코드(`CANCELLED` 등)가 없으면 표시 문구(`방문 취소`·`취소됨`)로 판단한다. */
export function isCancelledReservation(item: ParentReservationItem): boolean {
  const code = (item.applicationStatus ?? item.status ?? "").toUpperCase();
  if (code.startsWith(CANCEL_CODE_PREFIX)) return true;
  return item.displayStatus?.includes(CANCEL_DISPLAY_WORD) ?? false;
}

export async function getReservations(): Promise<ParentReservationsResponse> {
  const json = await apiRequest("/api/parent/reservations", {
    query: { type: DEFAULT_TYPE, page: FIRST_PAGE, pageSize: DEFAULT_PAGE_SIZE },
  });
  const parsed = reservationsResponseSchema.parse(json);
  return {
    summary: parsed.summary ?? { consultationCount: 0, seminarCount: 0 },
    items: parsed.items.map(toItem),
  };
}

const studentInfoSchema = z.object({
  childName: optionalString,
  childGrade: optionalString,
  notes: optionalString,
});

const organizationInfoSchema = z.object({
  name: lenientString,
  representativeName: optionalString,
  address: optionalString,
  phone: optionalString,
  email: optionalString,
});

const consultationDetailSchema = z.object({
  id: z.number(),
  type: optionalString,
  scheduledAt: optionalDateString,
  address: optionalString,
  lat: optionalDouble,
  lng: optionalDouble,
  status: optionalString,
  displayStatus: optionalString,
  canCancel: lenientBool,
  organization: optionalObject(organizationInfoSchema),
  studentInfo: optionalObject(studentInfoSchema),
});

const seminarInfoSchema = z.object({
  id: z.number(),
  title: lenientString,
  scheduledAt: optionalDateString,
  location: optionalString,
  lat: optionalDouble,
  lng: optionalDouble,
  capacity: optionalInt,
  confirmedCount: optionalInt,
  targetDescription: optionalString,
  organizationName: optionalString,
  phone: optionalString,
});

const seminarReservationDetailSchema = z.object({
  applicationId: z.number(),
  status: optionalString,
  displayStatus: optionalString,
  waitlistPosition: optionalInt,
  canCancel: lenientBool,
  seminar: optionalObject(seminarInfoSchema),
  studentInfo: optionalObject(studentInfoSchema),
});

export type ReservationStudentInfo = z.infer<typeof studentInfoSchema>;
export type ConsultationOrganizationInfo = z.infer<typeof organizationInfoSchema>;
export type SeminarReservationSeminarInfo = z.infer<typeof seminarInfoSchema>;

export interface ConsultationReservationDetail
  extends Omit<z.infer<typeof consultationDetailSchema>, "organization"> {
  organization: ConsultationOrganizationInfo;
}

export interface SeminarReservationDetail extends Omit<z.infer<typeof seminarReservationDetailSchema>, "seminar"> {
  seminar: SeminarReservationSeminarInfo;
}

const EMPTY_ORGANIZATION: ConsultationOrganizationInfo = {
  name: "",
  representativeName: null,
  address: null,
  phone: null,
  email: null,
};

const EMPTY_SEMINAR: SeminarReservationSeminarInfo = {
  id: 0,
  title: "",
  scheduledAt: null,
  location: null,
  lat: null,
  lng: null,
  capacity: null,
  confirmedCount: null,
  targetDescription: null,
  organizationName: null,
  phone: null,
};

export async function getConsultationReservationDetail(id: number): Promise<ConsultationReservationDetail> {
  const json = await apiRequest(`/api/parent/reservations/consultations/${id}`);
  const parsed = consultationDetailSchema.parse(json);
  return { ...parsed, organization: parsed.organization ?? EMPTY_ORGANIZATION };
}

export async function getSeminarReservationDetail(applicationId: number): Promise<SeminarReservationDetail> {
  const json = await apiRequest(`/api/parent/reservations/seminars/${applicationId}`);
  const parsed = seminarReservationDetailSchema.parse(json);
  return { ...parsed, seminar: parsed.seminar ?? EMPTY_SEMINAR };
}

export async function cancelConsultationReservation(id: number): Promise<void> {
  await apiRequest(`/api/parent/reservations/consultations/${id}/cancel`, { method: "PATCH" });
}

export async function cancelSeminarReservation(applicationId: number): Promise<void> {
  await apiRequest(`/api/parent/reservations/seminars/${applicationId}/cancel`, { method: "PATCH" });
}

export const reservationsQueryKey = ["api", "reservations"] as const;
export const reservationDetailQueryKey = (kind: ParentReservationKind, id: number) =>
  ["api", "reservations", kind, id] as const;
