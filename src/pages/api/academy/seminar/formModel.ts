// 앱 academy_seminar_form_page.dart 의 입력값 가공: 초기값, 단건 조회 값 반영, 등록·수정 요청 만들기.
import type {
  AcademySeminar,
  AcademySeminarDetail,
  CreateSeminarRequest,
  UpdateSeminarRequest,
} from "@/lib/api/academySeminar";
import type { HourMinute } from "@/pages/api/academy/shared";
import { twoDigits } from "./listModel";

/** 제목 최대 글자 수 */
export const SEMINAR_TITLE_MAX_LENGTH = 50;
/** 첨부할 수 있는 사진 수 (장당 5MB 이하) */
export const SEMINAR_IMAGE_MAX_COUNT = 5;
/** 시작 시간을 고르기 전 선택기가 가리키는 시 */
export const SEMINAR_DEFAULT_START_HOUR = 10;
const MIN_CAPACITY = 1;
/** 날짜 선택 범위: 수정은 작년 1월 1일부터, 끝은 3년 뒤 1월 1일까지 */
const EDIT_FIRST_YEAR_OFFSET = -1;
const LAST_YEAR_OFFSET = 3;
const YEAR_DIGITS = 4;

export interface SeminarFormValues {
  title: string;
  place: string;
  target: string;
  capacity: string;
  description: string;
  /** 고른 날짜(시각 없음) */
  date: Date | null;
  /** 시작 시간. 등록은 고르기 전까지 null */
  startTime: HourMinute | null;
}

/** 수정 비교의 기준. 단건 조회를 받기 전이거나 실패하면 baseline 은 null(목록 값을 쓴다). */
export interface SeminarFormBaseline {
  baseline: AcademySeminar | null;
  /** 단건 조회로 받은 기존 대상·설명. 모르면 null */
  initialTarget: string | null;
  initialDescription: string | null;
}

export const EMPTY_SEMINAR_BASELINE: SeminarFormBaseline = {
  baseline: null,
  initialTarget: null,
  initialDescription: null,
};

export function dateOf(at: Date): Date {
  return new Date(at.getFullYear(), at.getMonth(), at.getDate());
}

export function timeOf(at: Date): HourMinute {
  return { hour: at.getHours(), minute: at.getMinutes() };
}

function capacityText(capacity: number): string {
  return capacity === 0 ? "" : String(capacity);
}

function isSameDate(a: Date | null, b: Date): boolean {
  return a !== null && a.getTime() === b.getTime();
}

function isSameTime(a: HourMinute | null, b: HourMinute): boolean {
  return a !== null && a.hour === b.hour && a.minute === b.minute;
}

/** 목록에서 넘겨받은 설명회로 채운 처음 값. 대상·설명은 목록에 없어 비워 둔다. */
export function initialSeminarFormValues(initial: AcademySeminar | null): SeminarFormValues {
  return {
    title: initial?.title ?? "",
    place: initial?.location ?? "",
    target: "",
    capacity: initial === null ? "" : capacityText(initial.capacity),
    description: "",
    date: initial === null ? null : dateOf(initial.scheduledAt),
    startTime: initial === null ? null : timeOf(initial.scheduledAt),
  };
}

export function baselineOfDetail(detail: AcademySeminarDetail): SeminarFormBaseline {
  return {
    baseline: detail.seminar,
    initialTarget: detail.targetDescription?.trim() ?? null,
    initialDescription: detail.description?.trim() ?? null,
  };
}

/** current 가 listed 그대로면(아직 고치지 않은 칸) value 로 바꾼다. */
function refill(current: string, listed: string, value: string): string {
  return current === listed ? value : current;
}

/** 단건 조회 값을 반영한다. 처음 채운 목록 값과 같은 칸만 바꾼다. */
export function applySeminarDetail(
  values: SeminarFormValues,
  listed: AcademySeminar,
  detail: AcademySeminarDetail,
): SeminarFormValues {
  const { seminar } = detail;
  const listedDate = dateOf(listed.scheduledAt);
  const listedTime = timeOf(listed.scheduledAt);
  return {
    title: refill(values.title, listed.title, seminar.title),
    place: refill(values.place, listed.location, seminar.location),
    capacity: refill(values.capacity, capacityText(listed.capacity), capacityText(seminar.capacity)),
    target: refill(values.target, "", detail.targetDescription?.trim() ?? ""),
    description: refill(values.description, "", detail.description?.trim() ?? ""),
    date: isSameDate(values.date, listedDate) ? dateOf(seminar.scheduledAt) : values.date,
    startTime: isSameTime(values.startTime, listedTime) ? timeOf(seminar.scheduledAt) : values.startTime,
  };
}

/** 입력한 정원. 숫자가 아니면 null */
export function parseCapacity(text: string): number | null {
  const trimmed = text.trim();
  return /^\d+$/.test(trimmed) ? Number.parseInt(trimmed, 10) : null;
}

export function digitsOnly(text: string): string {
  return text.replace(/\D/g, "");
}

/** 대상은 등록할 때와, 기존 대상이 있던 설명회를 고칠 때만 필수다. */
export function isTargetRequired(isEditing: boolean, initialTarget: string | null): boolean {
  return !isEditing || (initialTarget !== null && initialTarget.length > 0);
}

/** 지점 조건을 뺀 입력값 검증 */
export function areSeminarValuesComplete(values: SeminarFormValues, targetRequired: boolean): boolean {
  const capacity = parseCapacity(values.capacity);
  return (
    values.title.trim().length > 0 &&
    values.date !== null &&
    values.startTime !== null &&
    values.place.trim().length > 0 &&
    (!targetRequired || values.target.trim().length > 0) &&
    capacity !== null &&
    capacity >= MIN_CAPACITY
  );
}

/** 고른 날짜 + 시작 시간(로컬). 둘 다 골랐을 때만 부른다. */
function scheduledAtOf(date: Date, time: HourMinute): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), time.hour, time.minute);
}

/** 검증을 통과한 값에서 꺼낸 요청 재료. 빠진 값이 있으면 null */
interface SubmittableValues {
  title: string;
  location: string;
  target: string;
  description: string;
  capacity: number;
  scheduledAt: Date;
}

function submittableOf(values: SeminarFormValues): SubmittableValues | null {
  const capacity = parseCapacity(values.capacity);
  if (capacity === null || values.date === null || values.startTime === null) return null;
  return {
    title: values.title.trim(),
    location: values.place.trim(),
    target: values.target.trim(),
    description: values.description.trim(),
    capacity,
    scheduledAt: scheduledAtOf(values.date, values.startTime),
  };
}

export function buildCreateSeminarRequest(
  values: SeminarFormValues,
  branchId: number | null,
): CreateSeminarRequest | null {
  const ready = submittableOf(values);
  if (ready === null) return null;
  return {
    branchId,
    title: ready.title,
    scheduledAt: ready.scheduledAt,
    location: ready.location,
    targetDescription: ready.target,
    capacity: ready.capacity,
    description: ready.description.length === 0 ? null : ready.description,
  };
}

/**
 * initial 을 모르면 입력이 있을 때만, 알면 달라졌을 때만 value 를 돌려준다.
 * 기존 값을 지운 경우 빈 문자열을 보낸다.
 */
function changedText(value: string, initial: string | null): string | null {
  if (initial === null) return value.length === 0 ? null : value;
  return value === initial ? null : value;
}

/** 기준(단건 조회, 없으면 목록 값)과 달라진 항목만 담는다. 기존 대상·설명을 모르면 입력한 값만 담는다. */
export function buildUpdateSeminarRequest(
  values: SeminarFormValues,
  listed: AcademySeminar,
  base: SeminarFormBaseline,
): UpdateSeminarRequest | null {
  const ready = submittableOf(values);
  if (ready === null) return null;
  const initial = base.baseline ?? listed;
  const at = initial.scheduledAt;
  const initialMinute = scheduledAtOf(dateOf(at), timeOf(at));
  const sameSchedule = ready.scheduledAt.getTime() === initialMinute.getTime();
  return {
    title: ready.title === initial.title ? null : ready.title,
    scheduledAt: sameSchedule ? null : ready.scheduledAt,
    location: ready.location === initial.location ? null : ready.location,
    targetDescription: changedText(ready.target, base.initialTarget),
    capacity: ready.capacity === initial.capacity ? null : ready.capacity,
    description: changedText(ready.description, base.initialDescription),
  };
}

/** 앱 formatDotDate: `2026.07.01` */
export function formatDotDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(YEAR_DIGITS, "0");
  return [year, twoDigits(date.getMonth() + 1), twoDigits(date.getDate())].join(".");
}

/** `<input type="date">` 값 형식 `2026-07-01` */
export function toDateInputValue(date: Date): string {
  const year = String(date.getFullYear()).padStart(YEAR_DIGITS, "0");
  return `${year}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
}

/** `2026-07-01` → 로컬 날짜. 해석할 수 없으면 null */
export function fromDateInputValue(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

export interface SeminarDateRange {
  first: Date;
  last: Date;
}

/** 등록은 오늘부터 고른다. 수정은 지난 설명회도 열 수 있게 넓게 둔다. 고른 날짜는 항상 범위 안에 든다. */
export function seminarDateRange(now: Date, selected: Date | null, isEditing: boolean): SeminarDateRange {
  const defaultFirst = isEditing ? new Date(now.getFullYear() + EDIT_FIRST_YEAR_OFFSET, 0, 1) : dateOf(now);
  const defaultLast = new Date(now.getFullYear() + LAST_YEAR_OFFSET, 0, 1);
  return {
    first: selected !== null && selected < defaultFirst ? selected : defaultFirst,
    last: selected !== null && selected > defaultLast ? selected : defaultLast,
  };
}
