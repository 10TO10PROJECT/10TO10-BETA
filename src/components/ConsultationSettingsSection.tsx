import { useState, useEffect, type ReactNode } from "react";
import { format, isBefore, startOfDay, parseISO } from "date-fns";
import { ko } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { X, Plus } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { AcademyLoadingSpinner } from "@/components/app/academy-home/AcademyReservationParts";
import { cn } from "@/lib/utils";

interface ConsultationSettingsSectionProps {
  academyId: string;
}

const timeOptions = Array.from({ length: 24 }, (_, i) => {
  const hour = i.toString().padStart(2, "0");
  return [
    { value: `${hour}:00`, label: `${hour}:00` },
    { value: `${hour}:30`, label: `${hour}:30` },
  ];
}).flat();

// 앱과 같은 월→일 순서. value 는 저장 값(0=일요일) 그대로다.
const dayOptions = [
  { value: 1, label: "월", fullLabel: "월요일" },
  { value: 2, label: "화", fullLabel: "화요일" },
  { value: 3, label: "수", fullLabel: "수요일" },
  { value: 4, label: "목", fullLabel: "목요일" },
  { value: 5, label: "금", fullLabel: "금요일" },
  { value: 6, label: "토", fullLabel: "토요일" },
  { value: 0, label: "일", fullLabel: "일요일" },
];

const slotDurationOptions = [
  { value: 30, label: "30분" },
  { value: 60, label: "60분" },
];

const NO_TIME_VALUE = "none";

/** 앱 AcademyFormSection: 제목(13px SemiBold) + 10px + 내용 */
const FormSection = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h4 className="mb-2.5 text-[13px] font-semibold leading-4 text-app-text">{title}</h4>
    {children}
  </section>
);

interface TimeSelectFieldProps {
  label: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  /** true 면 '선택 안함' 항목을 둔다(휴식 시간). */
  optional?: boolean;
}

/** 앱 AcademyTimeField: 라벨(12px Medium) + 44px 필드(radius 4, #ECEEF0 테두리, 14px Medium) */
const TimeSelectField = ({ label, value, onChange, optional = false }: TimeSelectFieldProps) => (
  <div className="min-w-0 flex-1">
    <p className="mb-1.5 text-body-sm font-medium text-app-text-sub">{label}</p>
    <Select
      value={value || (optional ? NO_TIME_VALUE : undefined)}
      onValueChange={(next) => onChange(next === NO_TIME_VALUE ? undefined : next)}
    >
      <SelectTrigger
        className={cn(
          "h-11 rounded border-app-gray-100 bg-white pl-3.5 pr-3 text-body-md font-medium focus:ring-0 focus:ring-offset-0",
          value ? "text-app-text" : "text-app-gray-500",
        )}
      >
        <SelectValue placeholder="선택 안함" />
      </SelectTrigger>
      <SelectContent>
        {optional && <SelectItem value={NO_TIME_VALUE}>선택 안함</SelectItem>}
        {timeOptions.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

const ConsultationSettingsSection = ({ academyId }: ConsultationSettingsSectionProps) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settingsId, setSettingsId] = useState<string | null>(null);
  
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("22:00");
  const [slotDuration, setSlotDuration] = useState(30);
  const [breakStartTime, setBreakStartTime] = useState<string | undefined>(undefined);
  const [breakEndTime, setBreakEndTime] = useState<string | undefined>(undefined);
  const [closedDays, setClosedDays] = useState<number[]>([0, 6]);
  const [temporaryClosedDates, setTemporaryClosedDates] = useState<Date[]>([]);
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("academy_settings")
          .select("*")
          .eq("academy_id", academyId)
          .maybeSingle();

        if (error) throw error;

        if (data) {
          setSettingsId(data.id);
          setStartTime(data.consultation_start_time);
          setEndTime(data.consultation_end_time);
          setSlotDuration(data.slot_duration);
          setBreakStartTime(data.break_start_time || undefined);
          setBreakEndTime(data.break_end_time || undefined);
          setClosedDays(data.closed_days || [0, 6]);
          // Parse temporary closed dates
          const dates = (data.temporary_closed_dates || [])
            .map((dateStr: string) => {
              try {
                return parseISO(dateStr);
              } catch {
                return null;
              }
            })
            .filter((d: Date | null): d is Date => d !== null && !isNaN(d.getTime()));
          setTemporaryClosedDates(dates);
        }
      } catch (error) {
        console.error("Error fetching settings:", error);
      } finally {
        setLoading(false);
      }
    };

    if (academyId) {
      fetchSettings();
    }
  }, [academyId]);

  const toggleClosedDay = (day: number) => {
    setClosedDays(prev => 
      prev.includes(day) 
        ? prev.filter(d => d !== day) 
        : [...prev, day]
    );
  };

  const addTemporaryClosedDate = (date: Date | undefined) => {
    if (!date) return;
    
    const today = startOfDay(new Date());
    if (isBefore(date, today)) {
      toast.error("오늘 이전 날짜는 선택할 수 없습니다");
      return;
    }
    
    // Check if already added
    const dateStr = format(date, "yyyy-MM-dd");
    const exists = temporaryClosedDates.some(d => format(d, "yyyy-MM-dd") === dateStr);
    if (exists) {
      toast.error("이미 추가된 날짜입니다");
      return;
    }
    
    setTemporaryClosedDates(prev => [...prev, date].sort((a, b) => a.getTime() - b.getTime()));
    setDatePickerOpen(false);
  };

  const removeTemporaryClosedDate = (dateToRemove: Date) => {
    setTemporaryClosedDates(prev => 
      prev.filter(d => format(d, "yyyy-MM-dd") !== format(dateToRemove, "yyyy-MM-dd"))
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Convert dates to strings for storage
      const closedDateStrings = temporaryClosedDates.map(d => format(d, "yyyy-MM-dd"));
      
      const settingsData = {
        academy_id: academyId,
        consultation_start_time: startTime,
        consultation_end_time: endTime,
        slot_duration: slotDuration,
        break_start_time: breakStartTime || null,
        break_end_time: breakEndTime || null,
        closed_days: closedDays,
        temporary_closed_dates: closedDateStrings,
      };

      if (settingsId) {
        const { error } = await supabase
          .from("academy_settings")
          .update(settingsData)
          .eq("id", settingsId);

        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("academy_settings")
          .insert(settingsData)
          .select("id")
          .single();

        if (error) throw error;
        setSettingsId(data.id);
      }

      toast.success("설정이 저장되었습니다");
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error("설정 저장에 실패했습니다");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-app-gray-100 bg-white">
        <AcademyLoadingSpinner className="py-8" />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-app-gray-100 bg-white p-4">
      <h3 className="text-[15px] font-bold leading-5 text-app-text">예약 시간 변경</h3>
      <p className="mt-1 text-caption-lg text-app-text-sub">
        학부모가 방문 상담을 예약할 수 있는 시간을 설정하세요
      </p>

      <div className="mt-5 space-y-7">
        {/* 예약 단위: 앱 AcademyFormChip */}
        <FormSection title="예약 단위">
          <div className="flex flex-wrap gap-2">
            {slotDurationOptions.map((option) => {
              const selected = slotDuration === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSlotDuration(option.value)}
                  className={cn(
                    "inline-flex h-5 items-center rounded border px-2 text-caption-md font-medium",
                    selected
                      ? "border-app-green2 bg-app-mint text-app-gray-800"
                      : "border-transparent bg-app-gray-50 text-app-text-sub",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </FormSection>

        {/* 정기 휴무: 앱 AcademyMintDayRow (7등분 원, 간격 6px) */}
        <FormSection title="정기 휴무">
          <div className="flex gap-1.5">
            {dayOptions.map((day) => {
              const selected = closedDays.includes(day.value);
              return (
                <button
                  key={day.value}
                  type="button"
                  aria-pressed={selected}
                  aria-label={day.fullLabel}
                  onClick={() => toggleClosedDay(day.value)}
                  className={cn(
                    "flex aspect-square min-w-0 max-w-12 flex-1 items-center justify-center rounded-full border text-body-sm font-semibold",
                    selected
                      ? "border-app-green2 bg-app-mint text-app-green2"
                      : "border-transparent bg-app-gray-50 text-app-gray-500",
                  )}
                >
                  {day.label}
                </button>
              );
            })}
          </div>
        </FormSection>

        {/* 예약 가능 시간: 앱 AcademyTimeRangeRow */}
        <FormSection title="예약 가능 시간">
          <div className="flex gap-2.5">
            <TimeSelectField label="시작 시간" value={startTime} onChange={(v) => v && setStartTime(v)} />
            <TimeSelectField label="종료 시간" value={endTime} onChange={(v) => v && setEndTime(v)} />
          </div>
        </FormSection>

        {/* 휴식 시간 (WEB 전용) */}
        <FormSection title="휴식 시간 (선택)">
          <div className="flex gap-2.5">
            <TimeSelectField label="시작 시간" value={breakStartTime} onChange={setBreakStartTime} optional />
            <TimeSelectField label="종료 시간" value={breakEndTime} onChange={setBreakEndTime} optional />
          </div>
        </FormSection>

        {/* 임시 휴무일 (WEB 전용) */}
        <FormSection title="임시 휴무일">
          <p className="mb-2.5 text-body-sm text-app-text-sub">
            특정 날짜를 임시 휴무일로 지정할 수 있습니다
          </p>
          
          {/* 날짜 추가: 앱 AcademyDashedButton (44px, 점선 1.5px, radius 10) */}
          <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="flex h-11 w-full items-center justify-center gap-1.5 rounded-[10px] border-[1.5px] border-dashed border-app-gray-200 text-body-md font-medium text-app-primary-dark"
              >
                <Plus className="h-[15px] w-[15px]" />
                날짜 추가
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <CalendarComponent
                mode="single"
                selected={undefined}
                onSelect={addTemporaryClosedDate}
                disabled={(date) => isBefore(date, startOfDay(new Date()))}
                locale={ko}
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>

          {temporaryClosedDates.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {temporaryClosedDates.map((date) => {
                const dateStr = format(date, "yyyy-MM-dd");
                const isPast = isBefore(date, startOfDay(new Date()));
                return (
                  <span
                    key={dateStr}
                    className={cn(
                      "inline-flex h-7 items-center gap-1 rounded bg-app-gray-50 pl-2 pr-1 text-body-sm font-medium text-app-gray-800",
                      isPast && "opacity-50"
                    )}
                  >
                    {format(date, "M월 d일 (EEE)", { locale: ko })}
                    <button
                      type="button"
                      aria-label="임시 휴무일 삭제"
                      onClick={() => removeTemporaryClosedDate(date)}
                      className="flex h-5 w-5 items-center justify-center text-app-gray-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}
          
          {temporaryClosedDates.length === 0 && (
            <p className="mt-3 text-center text-body-sm text-app-gray-500">
              지정된 임시 휴무일이 없습니다
            </p>
          )}
        </FormSection>
      </div>

      {/* 앱 AcademySaveBar 버튼: 56px, radius 8, main 채움, 18px SemiBold */}
      <button
        type="button"
        onClick={handleSave}
        disabled={saving}
        className="mt-7 flex h-14 w-full items-center justify-center rounded-lg bg-app-main text-title-lg font-semibold text-white disabled:bg-app-gray-100 disabled:text-app-gray-500"
      >
        {saving ? "저장 중..." : "변경하기"}
      </button>
    </div>
  );
};

export default ConsultationSettingsSection;
