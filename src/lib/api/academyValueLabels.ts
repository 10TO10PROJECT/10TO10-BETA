// 앱 features/academy/data/models/academy_value_labels.dart: 학원 프로필·강좌 화면 라벨 ↔ API 코드 변환.
// 라벨→코드는 모르는 값이면 null, 코드→라벨은 모르는 값이면 코드를 그대로 돌려준다.
import { CHILD_GRADES, type ChildGradeValue } from "./users";

/** 앱 core/utils/weekday.dart: 월요일부터 시작하는 요일 한 글자 */
export const weekdayLabels: readonly string[] = ["월", "화", "수", "목", "금", "토", "일"];
/** weekdayLabels 와 같은 순서의 API 요일 코드 */
export const weekdayCodes: readonly string[] = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
/** weekdayLabels 와 같은 순서의 요일 전체 이름 */
export const weekdayFullNames: readonly string[] = ["월요일", "화요일", "수요일", "목요일", "금요일", "토요일", "일요일"];

/** 운영시간·강좌 시간표 요일 칩 순서 */
export const academyDayLabels = weekdayLabels;

export function academyDayCode(label: string): string | null {
  const index = academyDayLabels.indexOf(label);
  return index < 0 ? null : weekdayCodes[index];
}

export function academyDayLabel(code: string): string {
  const index = weekdayCodes.indexOf(code);
  return index < 0 ? code : academyDayLabels[index];
}

/** 프로필 수강 대상 그룹 ↔ 학년 코드 (그룹 순서 = 편집 화면 칩 순서) */
const GRADE_GROUP_MEMBERS: readonly (readonly [string, readonly ChildGradeValue[]])[] = [
  ["유아", ["PRESCHOOL"]],
  ["초등학생", ["ELEM_1", "ELEM_2", "ELEM_3", "ELEM_4", "ELEM_5", "ELEM_6"]],
  ["중학생", ["MIDDLE_1", "MIDDLE_2", "MIDDLE_3"]],
  ["고등학생", ["HIGH_1", "HIGH_2"]],
  ["고3/N수", ["HIGH_3", "N_YEAR"]],
  ["기타", ["ADULT", "ETC"]],
];

const isMember = (members: readonly ChildGradeValue[], code: string): boolean =>
  members.some((member) => member === code);

/** 편집 화면 수강 대상 칩 순서 */
export const academyGradeGroups: readonly string[] = GRADE_GROUP_MEMBERS.map(([group]) => group);

/** 선택한 그룹들의 학년 코드 (그룹 순서대로) */
export function academyGradeCodesFromGroups(groups: Iterable<string>): string[] {
  const selected = new Set(groups);
  return GRADE_GROUP_MEMBERS.filter(([group]) => selected.has(group)).flatMap(([, members]) => [...members]);
}

/** 학년 코드가 하나라도 속한 그룹 (그룹 순서대로) */
export function academyGradeGroupsFromCodes(codes: Iterable<string>): string[] {
  const selected = new Set(codes);
  return GRADE_GROUP_MEMBERS.filter(([, members]) => members.some((member) => selected.has(member))).map(
    ([group]) => group,
  );
}

function gradeGroupOf(code: string): string | null {
  return GRADE_GROUP_MEMBERS.find(([, members]) => isMember(members, code))?.[0] ?? null;
}

/**
 * 선택한 그룹들의 학년 코드. original(불러온 코드)은 최대한 보존한다.
 * 계속 선택된 그룹의 원래 코드와 어느 그룹에도 속하지 않는 코드는 원래 순서대로 남기고,
 * 해제한 그룹의 코드만 뺀다. 새로 고른 그룹은 전체 코드를 뒤에 붙인다.
 */
export function academyGradeCodesPreserving(groups: Iterable<string>, original: readonly string[]): string[] {
  const selected = new Set(groups);
  const originalGroups = new Set(academyGradeGroupsFromCodes(original));
  const kept = original.filter((code) => {
    const group = gradeGroupOf(code);
    return group === null || selected.has(group);
  });
  const added = academyGradeCodesFromGroups([...selected].filter((group) => !originalGroups.has(group)));
  return [...kept, ...added];
}

/** 강좌 대상 (라벨은 CHILD_GRADES 의 label 과 같다) */
const COURSE_TARGET_VALUES: readonly ChildGradeValue[] = ["HIGH_1", "HIGH_2", "HIGH_3", "N_YEAR"];
const COURSE_TARGET_GRADES = CHILD_GRADES.filter((grade) => isMember(COURSE_TARGET_VALUES, grade.apiValue));

/** 강좌 폼 대상 칩 순서 */
export const academyCourseTargets: readonly string[] = COURSE_TARGET_GRADES.map((grade) => grade.label);

export function academyCourseTargetCode(label: string): string | null {
  return COURSE_TARGET_GRADES.find((grade) => grade.label === label)?.apiValue ?? null;
}

export function academyCourseTargetLabel(code: string): string {
  return COURSE_TARGET_GRADES.find((grade) => grade.apiValue === code)?.label ?? code;
}

/** 강좌 모집 상태 */
const COURSE_STATUSES: readonly (readonly [string, string])[] = [
  ["모집중", "RECRUITING"],
  ["마감", "CLOSED"],
];

export function academyCourseStatusCode(label: string): string | null {
  return COURSE_STATUSES.find(([statusLabel]) => statusLabel === label)?.[1] ?? null;
}

export function academyCourseStatusLabel(code: string): string {
  return COURSE_STATUSES.find(([, statusCode]) => statusCode === code)?.[0] ?? code;
}

/** 과목 코드 → 라벨 */
const SUBJECT_LABELS: Readonly<Record<string, string | undefined>> = {
  KOREAN: "국어",
  MATH: "수학",
  ENGLISH: "영어",
  SCIENCE: "과학",
  SOCIAL: "사회",
  ART: "미술",
  CODING: "코딩",
};

export function academySubjectLabel(code: string): string {
  return SUBJECT_LABELS[code] ?? code;
}

/** 수강료 표시 (예: `400,000원`) */
export function academyTuitionFeeLabel(fee: number): string {
  return `${fee < 0 ? "-" : ""}${Math.abs(fee).toLocaleString("en-US")}원`;
}
