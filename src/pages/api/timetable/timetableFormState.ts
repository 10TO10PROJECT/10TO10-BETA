// 시간표 추가·수정 폼의 상태와 검증. 앱 _TimetableAddPageState 의 계산 부분이다.
import type { TimetableEntry, TimetableEntryInput, TimetableSlot } from "@/lib/api/timetable";
import { WEEKDAY_CODES, formatHourMinute, parseTimeValue, toMinutes, weekdayColumnIndex, type TimeValue } from "./timeUtils";

export type TimeField = "start" | "end";

/** 요일 번호(월=0 … 일=6)별 시간 */
type DayTimes = Readonly<Record<number, TimeValue | null>>;

export interface TimetableFormState {
  title: string;
  academy: string;
  /** 고른 요일 번호(월=0 … 일=6) */
  selectedDays: readonly number[];
  startTime: TimeValue | null;
  endTime: TimeValue | null;
  dayStartTimes: DayTimes;
  dayEndTimes: DayTimes;
  sameTimeForAllDays: boolean;
}

const EMPTY_FORM: TimetableFormState = {
  title: "",
  academy: "",
  selectedDays: [],
  startTime: null,
  endTime: null,
  dayStartTimes: {},
  dayEndTimes: {},
  sameTimeForAllDays: true,
};

/** 요일 번호를 읽을 수 있는 시간대만 고른다. */
function knownSlots(entry: TimetableEntry): { day: number; slot: TimetableSlot }[] {
  return entry.schedules.flatMap((slot) => {
    const day = weekdayColumnIndex(slot.dayOfWeek);
    return day === null ? [] : [{ day, slot }];
  });
}

/** 수정이면 기존 일정으로 채운다. */
export function initialFormState(entry: TimetableEntry | null): TimetableFormState {
  if (entry === null) return EMPTY_FORM;
  const base = { ...EMPTY_FORM, title: entry.title, academy: entry.organizationName ?? "" };
  const slots = knownSlots(entry);
  if (slots.length === 0) return base;

  const signatures = new Set(slots.map(({ slot }) => `${slot.startTime}|${slot.endTime}`));
  return {
    ...base,
    selectedDays: [...new Set(slots.map(({ day }) => day))],
    dayStartTimes: Object.fromEntries(slots.map(({ day, slot }) => [day, parseTimeValue(slot.startTime)])),
    dayEndTimes: Object.fromEntries(slots.map(({ day, slot }) => [day, parseTimeValue(slot.endTime)])),
    sameTimeForAllDays: signatures.size <= 1,
    startTime: parseTimeValue(slots[0].slot.startTime),
    endTime: parseTimeValue(slots[0].slot.endTime),
  };
}

function withoutDay(times: DayTimes, day: number): DayTimes {
  return Object.fromEntries(Object.entries(times).filter(([key]) => Number(key) !== day));
}

/** 요일을 켜거나 끈다. 끄면 그 요일의 개별 시간도 지운다. */
export function toggleDay(form: TimetableFormState, day: number): TimetableFormState {
  if (!form.selectedDays.includes(day)) return { ...form, selectedDays: [...form.selectedDays, day] };
  return {
    ...form,
    selectedDays: form.selectedDays.filter((selected) => selected !== day),
    dayStartTimes: withoutDay(form.dayStartTimes, day),
    dayEndTimes: withoutDay(form.dayEndTimes, day),
  };
}

export function sortedDays(form: TimetableFormState): number[] {
  return [...form.selectedDays].sort((a, b) => a - b);
}

/** 요일을 둘 이상 골랐고 "모두 같은 시간대"를 껐으면 요일마다 시간을 받는다. */
export function usesPerDayTimes(form: TimetableFormState): boolean {
  return !form.sameTimeForAllDays && form.selectedDays.length >= 2;
}

/** 요일별 [시작, 종료]. 비어 있는 시간이 있으면 null. */
function dayRanges(form: TimetableFormState): { day: number; start: TimeValue; end: TimeValue }[] | null {
  const perDay = usesPerDayTimes(form);
  const ranges = sortedDays(form).map((day) => ({
    day,
    start: perDay ? (form.dayStartTimes[day] ?? null) : form.startTime,
    end: perDay ? (form.dayEndTimes[day] ?? null) : form.endTime,
  }));
  const complete = ranges.flatMap(({ day, start, end }) => (start && end ? [{ day, start, end }] : []));
  return complete.length === ranges.length ? complete : null;
}

export function canSubmitForm(form: TimetableFormState): boolean {
  if (form.title.trim() === "" || form.selectedDays.length === 0) return false;
  return dayRanges(form) !== null;
}

export type BuildRequestResult =
  | { kind: "ok"; request: TimetableEntryInput }
  /** 필수 입력이 비어 있다 */
  | { kind: "incomplete" }
  /** 종료 시간이 시작 시간보다 늦지 않다 */
  | { kind: "invalidRange" };

/** 요청 본문을 만든다. childId 는 새로 추가할 때만 넣는다. */
export function buildTimetableRequest(form: TimetableFormState, childId: number | null): BuildRequestResult {
  const title = form.title.trim();
  const academy = form.academy.trim();
  if (title === "" || form.selectedDays.length === 0) return { kind: "incomplete" };
  const ranges = dayRanges(form);
  if (ranges === null) return { kind: "incomplete" };
  if (ranges.some(({ start, end }) => toMinutes(end) <= toMinutes(start))) return { kind: "invalidRange" };

  return {
    kind: "ok",
    request: {
      childId,
      title,
      organizationName: academy === "" ? null : academy,
      schedules: ranges.map(({ day, start, end }) => ({
        dayOfWeek: WEEKDAY_CODES[day],
        startTime: formatHourMinute(start),
        endTime: formatHourMinute(end),
      })),
    },
  };
}
