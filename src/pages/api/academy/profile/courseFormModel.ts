// 강좌 추가·수정 폼의 값 계산 (앱 academy_course_form_page.dart 의 저장·검증 로직).
import type {
  AcademyCourse,
  AcademySchedule,
  CreateCourseRequest,
  UpdateCourseRequest,
} from "@/lib/api/academyProfile";
import {
  academyCourseStatusCode,
  academyCourseStatusLabel,
  academyCourseTargetCode,
  academyCourseTargetLabel,
  academyCourseTargets,
  academyDayCode,
  academyDayLabels,
} from "@/lib/api/academyValueLabels";
import { groupAcademyDayTimeRows, isKnownAcademyDay, type AcademyDayTimeRow } from "@/pages/api/academy/shared";

export const COURSE_STATUS_OPTIONS: readonly string[] = ["모집중", "마감"];
export const COURSE_FEATURE_DEFAULTS: readonly string[] = ["겨울방학 특강", "내신 대비", "수능 대비"];
/** 시간 선택기에서 시를 읽지 못했을 때의 기본 시 */
export const COURSE_FALLBACK_HOUR = 18;

/** 빈 시간표 한 줄 */
export const emptyCourseSchedule = (): AcademyDayTimeRow => ({ days: new Set(), startTime: "18:00", endTime: "20:00" });

export interface CourseFormState {
  /** 선택한 모집 상태 라벨. 불러온 상태가 알 수 없는 값이면 null(고르기 전까지 보내지 않는다). */
  status: string | null;
  featureOptions: readonly string[];
  selectedFeatures: ReadonlySet<string>;
  selectedTargets: ReadonlySet<string>;
  title: string;
  /** 숫자만 담은 수강료 입력값 */
  price: string;
  schedules: readonly AcademyDayTimeRow[];
  /** 폼에서 다루지 않는(알 수 없는) 대상 코드·요일 시간표. 저장할 때 그대로 덧붙인다. */
  unknownTargets: readonly string[];
  unknownSchedules: readonly AcademySchedule[];
}

export function initialCourseFormState(initial: AcademyCourse | null): CourseFormState {
  if (initial === null) {
    return {
      status: COURSE_STATUS_OPTIONS[0],
      featureOptions: COURSE_FEATURE_DEFAULTS,
      selectedFeatures: new Set(),
      selectedTargets: new Set(),
      title: "",
      price: "",
      schedules: [emptyCourseSchedule()],
      unknownTargets: [],
      unknownSchedules: [],
    };
  }
  const statusLabel = academyCourseStatusLabel(initial.status);
  const isKnownTarget = (code: string): boolean => academyCourseTargetCode(academyCourseTargetLabel(code)) !== null;
  const rows = groupAcademyDayTimeRows(initial.schedules.filter((s) => isKnownAcademyDay(s.dayOfWeek)));
  return {
    status: COURSE_STATUS_OPTIONS.includes(statusLabel) ? statusLabel : null,
    featureOptions: [
      ...COURSE_FEATURE_DEFAULTS,
      ...initial.tags.filter((tag, index) => !COURSE_FEATURE_DEFAULTS.includes(tag) && initial.tags.indexOf(tag) === index),
    ],
    selectedFeatures: new Set(initial.tags),
    selectedTargets: new Set(initial.gradeTargets.filter(isKnownTarget).map(academyCourseTargetLabel)),
    title: initial.name,
    price: initial.tuitionFee === null ? "" : String(initial.tuitionFee),
    schedules: rows.length === 0 ? [emptyCourseSchedule()] : rows,
    unknownTargets: initial.gradeTargets.filter((code) => !isKnownTarget(code)),
    unknownSchedules: initial.schedules.filter((s) => !isKnownAcademyDay(s.dayOfWeek)),
  };
}

const scheduleKey = (dayOfWeek: string | null, startTime: string, endTime: string): string =>
  `${dayOfWeek} ${startTime} ${endTime}`;

const scheduleKeys = (schedules: readonly AcademySchedule[]): Set<string> =>
  new Set(schedules.map((s) => scheduleKey(s.dayOfWeek, s.startTime, s.endTime)));

function isSameSet<T>(a: ReadonlySet<T>, b: ReadonlySet<T>): boolean {
  return a.size === b.size && [...a].every((value) => b.has(value));
}

/**
 * 시간표 줄을 요일 순서대로 요일별 시간표로 펼친다. 요일이 없는 줄은 빼고,
 * 알 수 없는 요일 시간표는 뒤에 그대로 붙인다.
 */
function currentSchedules(state: CourseFormState): AcademySchedule[] {
  const known = academyDayLabels.flatMap((day) => {
    const code = academyDayCode(day);
    if (code === null) return [];
    return state.schedules
      .filter((row) => row.days.has(day))
      .map((row) => ({ dayOfWeek: code, startTime: row.startTime, endTime: row.endTime }));
  });
  return [...known, ...state.unknownSchedules];
}

/**
 * 요일을 고른 줄 중 종료가 시작보다 늦지 않은 줄이 있으면 true.
 * 불러온 그대로인 줄(예: 자정을 넘기는 시간표)은 다른 값 저장을 막지 않도록 뺀다.
 */
export function hasInvalidCourseSchedule(state: CourseFormState, initial: AcademyCourse | null): boolean {
  const savedKeys = scheduleKeys(initial?.schedules ?? []);
  return state.schedules.some((row) => {
    if (row.days.size === 0 || row.endTime > row.startTime) return false;
    return [...row.days].some((day) => !savedKeys.has(scheduleKey(academyDayCode(day), row.startTime, row.endTime)));
  });
}

/** Dart int.tryParse: 숫자만 있는 문자열을 정수로. 비었으면 null */
function parseFee(price: string): number | null {
  return /^\d+$/.test(price) ? Number.parseInt(price, 10) : null;
}

/** 폼 값으로 만든 추가 요청 (이름 포함 전체 필드) */
export function courseCreateRequest(state: CourseFormState): CreateCourseRequest {
  const status = state.status === null ? null : academyCourseStatusCode(state.status);
  const tuitionFee = parseFee(state.price);
  const targetCodes = academyCourseTargets
    .filter((target) => state.selectedTargets.has(target))
    .map(academyCourseTargetCode)
    .filter((code): code is string => code !== null);
  return {
    name: state.title.trim(),
    ...(status === null ? {} : { status }),
    tags: state.featureOptions.filter((feature) => state.selectedFeatures.has(feature)),
    gradeTargets: [...targetCodes, ...state.unknownTargets],
    schedules: currentSchedules(state),
    ...(tuitionFee === null ? {} : { tuitionFee }),
  };
}

/** initial 과 다른 필드만 담은 수정 요청. 바뀐 게 없으면 null. */
export function courseUpdateRequest(state: CourseFormState, initial: AcademyCourse): UpdateCourseRequest | null {
  const next = courseCreateRequest(state);
  const tags = next.tags ?? [];
  const gradeTargets = next.gradeTargets ?? [];
  const schedules = next.schedules ?? [];
  const update: UpdateCourseRequest = {
    ...(next.name !== initial.name.trim() ? { name: next.name } : {}),
    ...(next.status !== undefined && next.status !== initial.status ? { status: next.status } : {}),
    ...(isSameSet(new Set(tags), new Set(initial.tags)) ? {} : { tags }),
    ...(isSameSet(new Set(gradeTargets), new Set(initial.gradeTargets)) ? {} : { gradeTargets }),
    // 시간표는 전체 교체라 하나라도 다르면 전부 보낸다.
    ...(isSameSet(scheduleKeys(schedules), scheduleKeys(initial.schedules)) ? {} : { schedules }),
    // 수강료를 비우면(값 없음) 앱과 같이 보내지 않는다.
    ...(next.tuitionFee !== undefined && next.tuitionFee !== initial.tuitionFee ? { tuitionFee: next.tuitionFee } : {}),
  };
  return Object.keys(update).length === 0 ? null : update;
}
