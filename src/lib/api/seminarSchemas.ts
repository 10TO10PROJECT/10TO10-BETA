// 설명회·예약·이벤트 API 모듈이 함께 쓰는 느슨한 zod 조각과 학년 표.
// 앱 모델이 `as String?`·`(x as num?)?.toInt()` 로 읽는 수준에 맞춘다(타입이 어긋나면 던지지 않고 null).
import { z } from "zod";

export const optionalString = z
  .string()
  .nullish()
  .catch(null)
  .transform((value) => value ?? null);
export const optionalInt = z
  .number()
  .nullish()
  .catch(null)
  .transform((value) => (value == null ? null : Math.trunc(value)));
export const lenientString = z.string().catch("");
export const lenientBool = z.boolean().catch(false);

/** 앱 readDouble: 숫자 또는 숫자 문자열(좌표는 문자열로 오기도 한다). */
export const optionalDouble = z.unknown().transform((value): number | null => {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return null;
  const parsed = Number.parseFloat(value);
  return Number.isNaN(parsed) ? null : parsed;
});

/** 앱 readObject: 객체가 아니거나 모양이 맞지 않으면 null. */
export const optionalObject = <T extends z.ZodTypeAny>(schema: T) =>
  z.unknown().transform((value): z.infer<T> | null => {
    const parsed = schema.safeParse(value);
    return parsed.success ? parsed.data : null;
  });

/** 앱 readObjectList: 배열에서 객체 항목만 읽는다. 배열이 아니면 빈 배열. */
export const objectList = <T extends z.ZodTypeAny>(schema: T) =>
  z.unknown().transform((value): z.infer<T>[] => {
    if (!Array.isArray(value)) return [];
    return value.flatMap((entry) => {
      const parsed = schema.safeParse(entry);
      return parsed.success ? [parsed.data] : [];
    });
  });

/** 앱 ChildGrade: API 학년 값과 화면 표기. */
const CHILD_GRADES: ReadonlyArray<{ apiValue: string; label: string }> = [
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
];

const ETC_GRADE_API_VALUE = "ETC";

/** 화면 학년 문구(`중1`)를 API 값으로. 표에 없으면 `ETC`. (앱 gradeLabelToApiValue) */
export function gradeLabelToApiValue(label: string): string {
  return CHILD_GRADES.find((grade) => grade.label === label)?.apiValue ?? ETC_GRADE_API_VALUE;
}

/** API 학년 값을 한국어 학년으로. 값이 없으면 `-`, 모르는 값이면 그대로. (앱 formatChildGradeLabel) */
export function formatChildGradeLabel(apiValue: string | null): string {
  const grade = CHILD_GRADES.find((entry) => entry.apiValue === apiValue);
  if (grade) return grade.label;
  return apiValue ? apiValue : "-";
}
