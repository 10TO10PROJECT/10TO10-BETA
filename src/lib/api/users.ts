// 앱 UsersApi 중 auth.ts 에 없는 호출: 자녀 목록·추가, 자녀 학교·학년 변경, 회원 탈퇴.
import { z } from "zod";
import { apiRequest } from "./client";
import { flag, objectList, optionalText, text } from "./myModels";

/** 앱 ChildGrade 전체 (`POST /api/users/me/child` 의 childGrade 값과 화면 표기) */
export const CHILD_GRADES = [
  { apiValue: "PRESCHOOL", label: "유아" },
  { apiValue: "ELEM_1", label: "초1" },
  { apiValue: "ELEM_2", label: "초2" },
  { apiValue: "ELEM_3", label: "초3" },
  { apiValue: "ELEM_4", label: "초4" },
  { apiValue: "ELEM_5", label: "초5" },
  { apiValue: "ELEM_6", label: "초6" },
  { apiValue: "MIDDLE_1", label: "중1" },
  { apiValue: "MIDDLE_2", label: "중2" },
  { apiValue: "MIDDLE_3", label: "중3" },
  { apiValue: "HIGH_1", label: "고1" },
  { apiValue: "HIGH_2", label: "고2" },
  { apiValue: "HIGH_3", label: "고3" },
  { apiValue: "N_YEAR", label: "N수" },
  { apiValue: "ADULT", label: "성인" },
  { apiValue: "ETC", label: "그 외" },
] as const;

export type ChildGradeOption = (typeof CHILD_GRADES)[number];
export type ChildGradeValue = ChildGradeOption["apiValue"];

export function childGradeFromApiValue(value: string | null | undefined): ChildGradeOption | null {
  return CHILD_GRADES.find((grade) => grade.apiValue === value) ?? null;
}

/** 화면 표시 라벨(`중1` 등)에 해당하는 학년. 없으면 null. */
export function childGradeFromLabel(label: string): ChildGradeOption | null {
  return CHILD_GRADES.find((grade) => grade.label === label) ?? null;
}

const schoolSchema = z.object({ id: z.number(), name: z.string(), address: text, type: text });

const parentChildSchema = z.object({
  id: z.number(),
  name: text,
  grade: optionalText,
  gradeLabel: optionalText,
  school: schoolSchema.nullish().catch(null),
  isPrimary: flag,
});
/** 학부모의 자녀. id 를 시간표·MY CLASS·수강 신청 API 의 childId 로 쓴다. */
export type ParentChild = z.infer<typeof parentChildSchema>;

/** 이름이 없는 예전 데이터는 '학생'으로 보여 준다. */
export function childDisplayName(child: ParentChild): string {
  return child.name.trim() === "" ? "학생" : child.name;
}

export interface CreateChildRequest {
  name: string;
  grade: ChildGradeValue;
  schoolId?: number;
}

/** 등록된 자녀 목록. 첫 번째가 대표 자녀다. */
export async function fetchChildren(): Promise<ParentChild[]> {
  const data = await apiRequest("/api/users/me/children");
  return z.object({ children: objectList(parentChildSchema) }).parse(data).children;
}

/** 자녀 추가 (최대 10명) */
export async function createChild(request: CreateChildRequest): Promise<ParentChild> {
  const body = {
    name: request.name,
    grade: request.grade,
    ...(request.schoolId === undefined ? {} : { schoolId: request.schoolId }),
  };
  return parentChildSchema.parse(await apiRequest("/api/users/me/children", { method: "POST", body }));
}

/** 자녀 학교·학년 저장. 학교가 없으면 childSchoolId 를 보내지 않는다 (앱 SetChildInfoRequest). */
export async function updateChildInfo(childGrade: ChildGradeValue, childSchoolId?: number | null): Promise<void> {
  const body = { childGrade, ...(childSchoolId == null ? {} : { childSchoolId }) };
  await apiRequest("/api/users/me/child", { method: "POST", body });
}

/** 회원 탈퇴 */
export async function withdrawAccount(): Promise<void> {
  await apiRequest("/api/users/me", { method: "DELETE" });
}
