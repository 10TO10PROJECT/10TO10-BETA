// 시간표 추가·수정 입력 폼. 앱 TimetableAddPage 의 본문과 같다.
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { apiErrorMessage } from "@/lib/api/client";
import { createTimetableEntry, updateTimetableEntry, type TimetableEntry } from "@/lib/api/timetable";
import { logError } from "@/lib/errorLogger";
import { cn } from "@/lib/utils";
import TimePickerSheet from "./TimePickerSheet";
import { TIMETABLE_QUERY_KEY } from "./queries";
import { WEEKDAY_FULL_NAMES, WEEKDAY_LABELS, formatHourMinute, type TimeValue } from "./timeUtils";
import {
  buildTimetableRequest,
  canSubmitForm,
  initialFormState,
  sortedDays,
  toggleDay,
  usesPerDayTimes,
  type TimeField,
  type TimetableFormState,
} from "./timetableFormState";

const DEFAULT_START: TimeValue = { hour: 9, minute: 0 };
const DEFAULT_END: TimeValue = { hour: 10, minute: 0 };
const TIME_HINT = "00:00";
const TIME_ERROR_MESSAGE = "종료 시간은 시작 시간보다 늦어야 해요.";

/** 시간 선택기가 고치는 대상. day 가 없으면 공통 시간이다. */
interface PickerTarget {
  field: TimeField;
  day: number | null;
  initialTime: TimeValue;
}

const FieldLabel = ({ text, required = false }: { text: string; required?: boolean }) => (
  <p className="text-body-md text-app-text">
    {text}
    {required && <span className="text-app-error"> *</span>}
  </p>
);

const TEXT_FIELD_CLASS =
  "h-11 rounded px-3 text-[14px] leading-5 text-app-gray-900 md:text-[14px] focus-visible:border-[1.5px] focus-visible:border-app-green2";

interface TimeFieldButtonProps {
  label: string;
  required?: boolean;
  value: TimeValue | null;
  onClick: () => void;
}

const TimeFieldButton = ({ label, required, value, onClick }: TimeFieldButtonProps) => (
  <div className="min-w-0 flex-1">
    <FieldLabel text={label} required={required} />
    <button
      type="button"
      onClick={onClick}
      className="mt-2 flex h-11 w-full items-center rounded border border-app-gray-100 bg-white px-3"
    >
      <span className={cn("flex-1 text-left text-body-md", value ? "text-app-gray-900" : "text-app-gray-300")}>
        {value ? formatHourMinute(value) : TIME_HINT}
      </span>
      <ChevronDown className="h-5 w-5 text-app-gray-800" />
    </button>
  </div>
);

interface TimetableFormProps {
  /** 있으면 수정 */
  entry: TimetableEntry | null;
  /** 새 일정을 넣을 자녀. 수정할 때는 쓰지 않는다(기존 자녀 유지). */
  childId: number | null;
}

const TimetableForm = ({ entry, childId }: TimetableFormProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<TimetableFormState>(() => initialFormState(entry));
  const [picker, setPicker] = useState<PickerTarget | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEdit = entry !== null;
  const days = sortedDays(form);

  const openPicker = (field: TimeField, day: number | null) => {
    const start = day === null ? form.startTime : (form.dayStartTimes[day] ?? null);
    const end = day === null ? form.endTime : (form.dayEndTimes[day] ?? null);
    const initialTime = field === "start" ? (start ?? DEFAULT_START) : (end ?? start ?? DEFAULT_END);
    setPicker({ field, day, initialTime });
  };

  const applyPickedTime = (time: TimeValue) => {
    if (picker === null) return;
    const { field, day } = picker;
    setForm((prev) => {
      if (day === null) return field === "start" ? { ...prev, startTime: time } : { ...prev, endTime: time };
      return field === "start"
        ? { ...prev, dayStartTimes: { ...prev.dayStartTimes, [day]: time } }
        : { ...prev, dayEndTimes: { ...prev.dayEndTimes, [day]: time } };
    });
    setPicker(null);
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    const result = buildTimetableRequest(form, isEdit ? null : childId);
    if (result.kind === "incomplete") return;
    if (result.kind === "invalidRange") {
      toast(TIME_ERROR_MESSAGE);
      return;
    }
    setIsSubmitting(true);
    try {
      if (entry !== null) await updateTimetableEntry(entry.id, result.request);
      else await createTimetableEntry(result.request);
      await queryClient.invalidateQueries({ queryKey: TIMETABLE_QUERY_KEY });
      navigate(-1);
    } catch (error) {
      logError("TimetableForm.submit", error);
      const fallback = isEdit ? "시간표를 수정하지 못했어요. 다시 시도해주세요." : "시간표를 추가하지 못했어요. 다시 시도해주세요.";
      toast(apiErrorMessage(error, fallback));
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="flex-1 px-5 pb-6 pt-6">
        <FieldLabel text="수업 이름" required />
        <Input
          value={form.title}
          onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
          placeholder="수업 이름을 입력해주세요."
          className={cn("mt-2", TEXT_FIELD_CLASS)}
        />

        <div className="mt-6">
          <FieldLabel text="학원명" />
          <Input
            value={form.academy}
            onChange={(event) => setForm((prev) => ({ ...prev, academy: event.target.value }))}
            placeholder="학원명을 입력해주세요."
            className={cn("mt-2", TEXT_FIELD_CLASS)}
          />
        </div>

        <div className="mt-6">
          <FieldLabel text="요일" required />
          <div className="mt-3 flex gap-2">
            {WEEKDAY_LABELS.map((label, index) => {
              const selected = form.selectedDays.includes(index);
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setForm((prev) => toggleDay(prev, index))}
                  className={cn(
                    "flex aspect-square flex-1 items-center justify-center rounded-full text-body-md font-medium",
                    selected ? "border border-app-green2 bg-app-mint text-app-green2" : "bg-app-gray-100 text-app-gray-400",
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {form.selectedDays.length >= 2 && (
          <button
            type="button"
            onClick={() => setForm((prev) => ({ ...prev, sameTimeForAllDays: !prev.sameTimeForAllDays }))}
            className={cn(
              "mt-3 flex w-full items-center gap-1 text-left text-body-sm font-medium",
              form.sameTimeForAllDays ? "text-app-gray-800" : "text-app-gray-500",
            )}
          >
            <Check className={cn("h-3 w-3", form.sameTimeForAllDays ? "text-app-green2" : "text-app-gray-400")} />
            선택한 요일 모두 같은 시간대예요.
          </button>
        )}

        {days.length > 0 && !usesPerDayTimes(form) && (
          <div className="mt-6 flex gap-3">
            <TimeFieldButton label="시작 시간" required value={form.startTime} onClick={() => openPicker("start", null)} />
            <TimeFieldButton label="종료 시간" required value={form.endTime} onClick={() => openPicker("end", null)} />
          </div>
        )}
        {usesPerDayTimes(form) &&
          days.map((day) => (
            <div key={day} className="mt-6">
              <p className="text-body-sm font-medium text-app-gray-600">{WEEKDAY_FULL_NAMES[day]}</p>
              <div className="flex gap-3">
                <TimeFieldButton
                  label="시작 시간"
                  value={form.dayStartTimes[day] ?? null}
                  onClick={() => openPicker("start", day)}
                />
                <TimeFieldButton label="종료 시간" value={form.dayEndTimes[day] ?? null} onClick={() => openPicker("end", day)} />
              </div>
            </div>
          ))}
      </div>

      <div className="sticky bottom-0 bg-white px-5 pb-7">
        <button
          type="button"
          disabled={!canSubmitForm(form) || isSubmitting}
          onClick={() => void handleSubmit()}
          className="flex h-12 w-full items-center justify-center rounded bg-app-green2 text-title-md font-semibold text-white disabled:bg-app-gray-200"
        >
          {isSubmitting ? <Loader2 className="h-[22px] w-[22px] animate-spin" /> : isEdit ? "수정하기" : "추가하기"}
        </button>
      </div>

      <TimePickerSheet initialTime={picker?.initialTime ?? null} onConfirm={applyPickedTime} onClose={() => setPicker(null)} />
    </>
  );
};

export default TimetableForm;
