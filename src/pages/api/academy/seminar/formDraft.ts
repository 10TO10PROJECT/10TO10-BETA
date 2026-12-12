// 설명회 수정 화면에서 신청자 설문 화면에 다녀오는 동안 입력하던 값을 지킨다.
// 앱은 설문 화면을 폼 위에 올려 폼이 그대로 남지만, 웹은 경로가 바뀌며 폼이 사라지므로
// 떠나기 직전 값을 현재 기록(history state)에 남겨 두고 돌아오면 다시 채운다.
import { z } from "zod";
import { parseAcademySeminarState } from "@/lib/api/academySeminar";
import type { SeminarFormBaseline, SeminarFormValues } from "./formModel";

/** 기록에 남기는 키 (`location.state.draft`) */
export const SEMINAR_FORM_DRAFT_KEY = "draft";

export interface SeminarFormDraft {
  values: SeminarFormValues;
  base: SeminarFormBaseline;
}

const valuesSchema = z.object({
  title: z.string(),
  place: z.string(),
  target: z.string(),
  capacity: z.string(),
  description: z.string(),
  date: z.date().nullable(),
  startTime: z.object({ hour: z.number(), minute: z.number() }).nullable(),
});

const draftSchema = z.object({
  values: valuesSchema,
  base: z.object({
    baseline: z.unknown(),
    initialTarget: z.string().nullable(),
    initialDescription: z.string().nullable(),
  }),
});

/** 화면 이동 state 를 객체로 읽는다. 객체가 아니면 빈 객체. */
export function stateRecord(state: unknown): Record<string, unknown> {
  return typeof state === "object" && state !== null ? { ...(state as Record<string, unknown>) } : {};
}

/** state 에 남겨 둔 입력값. 없거나 모양이 다르면 null */
export function parseSeminarFormDraft(state: unknown): SeminarFormDraft | null {
  const parsed = draftSchema.safeParse(stateRecord(state)[SEMINAR_FORM_DRAFT_KEY]);
  if (!parsed.success) return null;
  const { values, base } = parsed.data;
  if (values.date !== null && Number.isNaN(values.date.getTime())) return null;
  return {
    values: {
      title: values.title,
      place: values.place,
      target: values.target,
      capacity: values.capacity,
      description: values.description,
      date: values.date,
      startTime: values.startTime === null ? null : { hour: values.startTime.hour, minute: values.startTime.minute },
    },
    base: {
      baseline: parseAcademySeminarState(base.baseline),
      initialTarget: base.initialTarget,
      initialDescription: base.initialDescription,
    },
  };
}
