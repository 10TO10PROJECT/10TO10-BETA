// 앱 child_grade_edit_page.dart 의 학년 계산과 child_info.dart 의 학년 목록.
import { useQuery } from "@tanstack/react-query";
import { fetchMe, type UserMe } from "@/lib/api/auth";
import { CHILD_GRADES, childGradeFromApiValue, type ChildGradeOption, type ChildGradeValue } from "@/lib/api/users";
import { myKeys } from "./parts";

const ELEMENTARY = "초등학교";
const MIDDLE = "중학교";
const HIGH = "고등학교";
const ELEMENTARY_YEARS = 6;
const SECONDARY_YEARS = 3;
const EMPTY_VALUE = "-";

/** 학교 유형으로 학년 개수를 정한다. 초등 6개, 중·고 3개. */
export function gradeYearsForSchoolType(schoolType: string): number[] {
  const yearCount = schoolType === ELEMENTARY ? ELEMENTARY_YEARS : SECONDARY_YEARS;
  return Array.from({ length: yearCount }, (_, index) => index + 1);
}

/** 내 정보에 보여 줄 학년 표기 (초2 / 중2 / 고2) */
export function formatChildGrade(schoolType: string, year: number): string {
  const prefix = schoolType === ELEMENTARY ? "초" : schoolType === MIDDLE ? "중" : "고";
  return `${prefix}${year}`;
}

/** '고2', '2학년' 등에서 숫자만 꺼낸다. 없으면 1. */
export function parseGradeYear(grade: string): number {
  const match = /(\d+)/.exec(grade);
  return match ? Number(match[1]) : 1;
}

/** 학년 숫자를 그 학교 유형의 범위 안으로 맞춘다. */
export function clampGradeYear(grade: string, schoolType: string): number {
  const years = gradeYearsForSchoolType(schoolType);
  return Math.min(Math.max(parseGradeYear(grade), years[0]), years[years.length - 1]);
}

export function remapChildGrade(grade: string, schoolType: string): string {
  return formatChildGrade(schoolType, clampGradeYear(grade, schoolType));
}

export function schoolTypeFromName(name: string): string {
  if (name.includes("초등")) return ELEMENTARY;
  if (name.includes("중학")) return MIDDLE;
  return HIGH;
}

const byValues = (values: readonly ChildGradeValue[]): ChildGradeOption[] =>
  CHILD_GRADES.filter((grade) => values.includes(grade.apiValue));

const ELEMENTARY_GRADES: readonly ChildGradeValue[] = ["ELEM_1", "ELEM_2", "ELEM_3", "ELEM_4", "ELEM_5", "ELEM_6"];
const MIDDLE_GRADES: readonly ChildGradeValue[] = ["MIDDLE_1", "MIDDLE_2", "MIDDLE_3"];
const HIGH_GRADES: readonly ChildGradeValue[] = ["HIGH_1", "HIGH_2", "HIGH_3"];

/** 학교 type 에 맞는 학년 목록. 매칭되지 않으면 중1~고3 + N수 + 그 외. (앱 childGradesForSchoolType) */
export function childGradesForSchoolType(schoolType: string): ChildGradeOption[] {
  const years =
    schoolType === ELEMENTARY
      ? ELEMENTARY_GRADES
      : schoolType === MIDDLE
        ? MIDDLE_GRADES
        : schoolType === HIGH
          ? HIGH_GRADES
          : [...MIDDLE_GRADES, ...HIGH_GRADES];
  const extras: ChildGradeValue[] = schoolType === ELEMENTARY ? ["ETC"] : ["N_YEAR", "ETC"];
  return byValues([...years, ...extras]);
}

/** 학교를 고르지 않았을 때: 유아부터 고3·N수·그 외까지. */
export const ALL_SELECTABLE_GRADES: ChildGradeOption[] = CHILD_GRADES.filter((grade) => grade.apiValue !== "ADULT");

export interface ChildProfile {
  /** 학교 이름. 없으면 '-' */
  schoolLabel: string;
  schoolType: string;
  schoolId: number | null;
  /** 학년 표기. 없으면 '-' */
  gradeLabel: string;
}

/** 자녀 학교·학년은 학부모 전용 프로필 API 에 없어 `GET /api/users/me` 에서 가져온다. */
export function childProfileOf(user: UserMe): ChildProfile {
  const schoolName = user.childSchool?.name.trim() ?? "";
  const schoolType = user.childSchool?.type ? user.childSchool.type : schoolTypeFromName(user.childSchool?.name ?? "");
  return {
    schoolLabel: schoolName === "" ? EMPTY_VALUE : schoolName,
    schoolType,
    schoolId: user.childSchool?.id ?? null,
    gradeLabel: childGradeFromApiValue(user.childGrade)?.label ?? EMPTY_VALUE,
  };
}

/** 로그인한 유저 프로필 (앱 currentUserProvider) */
export function useMe() {
  return useQuery({ queryKey: myKeys.me, queryFn: fetchMe });
}
