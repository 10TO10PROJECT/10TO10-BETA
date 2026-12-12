// 앱 ChildGrade: `POST /api/users/me/child` 의 childGrade 값과 화면 표기.

export interface ChildGrade {
  apiValue: string;
  label: string;
}

const ELEMENTARY: ChildGrade[] = [
  { apiValue: "ELEM_1", label: "초1" },
  { apiValue: "ELEM_2", label: "초2" },
  { apiValue: "ELEM_3", label: "초3" },
  { apiValue: "ELEM_4", label: "초4" },
  { apiValue: "ELEM_5", label: "초5" },
  { apiValue: "ELEM_6", label: "초6" },
];
const MIDDLE: ChildGrade[] = [
  { apiValue: "MIDDLE_1", label: "중1" },
  { apiValue: "MIDDLE_2", label: "중2" },
  { apiValue: "MIDDLE_3", label: "중3" },
];
const HIGH: ChildGrade[] = [
  { apiValue: "HIGH_1", label: "고1" },
  { apiValue: "HIGH_2", label: "고2" },
  { apiValue: "HIGH_3", label: "고3" },
];
const N_YEAR: ChildGrade = { apiValue: "N_YEAR", label: "N수" };
const ETC: ChildGrade = { apiValue: "ETC", label: "그 외" };

const ELEMENTARY_SCHOOL = "초등학교";

/** 학교 종류에 맞는 학년 선택지. 종류를 모르면 중1~고3 을 보여 준다. (앱 childGradesForSchoolType) */
export function childGradesForSchoolType(schoolType: string): ChildGrade[] {
  const years =
    schoolType === ELEMENTARY_SCHOOL
      ? ELEMENTARY
      : schoolType === "중학교"
        ? MIDDLE
        : schoolType === "고등학교"
          ? HIGH
          : [...MIDDLE, ...HIGH];
  return [...years, ...(schoolType === ELEMENTARY_SCHOOL ? [] : [N_YEAR]), ETC];
}
