import { useState, useEffect, useMemo } from "react";
import { format, addDays, isBefore, startOfDay, parse } from "date-fns";
import { ko } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AcademySettings {
  consultation_start_time: string;
  consultation_end_time: string;
  slot_duration: number;
  break_start_time: string | null;
  break_end_time: string | null;
  closed_days: number[];
  temporary_closed_dates: string[];
}

interface ConsultationReservationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  academyId: string;
  academyName: string;
  onSuccess?: () => void;
}

const defaultSettings: AcademySettings = {
  consultation_start_time: "10:00",
  consultation_end_time: "22:00",
  slot_duration: 30,
  break_start_time: null,
  break_end_time: null,
  closed_days: [0, 6], // Sunday = 0, Saturday = 6
  temporary_closed_dates: [],
};

const gradeOptions = [
  { value: "elementary-1", label: "초1" },
  { value: "elementary-2", label: "초2" },
  { value: "elementary-3", label: "초3" },
  { value: "elementary-4", label: "초4" },
  { value: "elementary-5", label: "초5" },
  { value: "elementary-6", label: "초6" },
  { value: "middle-1", label: "중1" },
  { value: "middle-2", label: "중2" },
  { value: "middle-3", label: "중3" },
  { value: "high-1", label: "고1" },
  { value: "high-2", label: "고2" },
  { value: "high-3", label: "고3" },
];

const NOON_HOUR = 12;

// 앱 방문 상담 예약 달력: 가운데 월 제목 + 36px 원형 날짜, 선택일은 green2 채움
const CALENDAR_CLASS_NAMES = {
  months: "flex flex-col",
  month: "w-full space-y-4",
  caption: "relative flex h-9 items-center justify-center",
  caption_label: "text-title-lg font-medium text-app-gray-900",
  nav: "flex items-center",
  nav_button:
    "inline-flex h-9 w-9 items-center justify-center text-app-gray-800 disabled:text-app-gray-300 [&_svg]:h-7 [&_svg]:w-7",
  nav_button_previous: "absolute left-[calc(50%-6rem)]",
  nav_button_next: "absolute right-[calc(50%-6rem)]",
  table: "w-full border-collapse",
  head_row: "mb-2 flex w-full",
  head_cell: "flex-1 text-center text-body-sm font-normal text-app-gray-500",
  row: "mb-1.5 flex w-full",
  cell: "relative flex h-9 flex-1 items-center justify-center p-0",
  day: "inline-flex h-9 w-9 items-center justify-center rounded-full text-body-md font-normal text-app-gray-900",
  day_selected: "!bg-app-green2 !font-semibold !text-white",
  day_today: "",
  day_outside: "day-outside !text-app-gray-300",
  day_disabled: "!text-app-gray-300",
  day_hidden: "invisible",
};

const FIELD_LABEL_CLASS = "block text-[14px] leading-5 font-medium text-app-gray-800";
const BOTTOM_BUTTON_CLASS =
  "h-[52px] w-full rounded-md bg-app-main text-title-md font-semibold text-white disabled:bg-app-gray-300";

const ConsultationReservationDialog = ({
  open,
  onOpenChange,
  academyId,
  academyName,
  onSuccess,
}: ConsultationReservationDialogProps) => {
  const [step, setStep] = useState<"datetime" | "info">("datetime");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [settings, setSettings] = useState<AcademySettings>(defaultSettings);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [studentName, setStudentName] = useState("");
  const [studentGrade, setStudentGrade] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  // Fetch academy settings
  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase
        .from("academy_settings")
        .select("*")
        .eq("academy_id", academyId)
        .maybeSingle();

      if (data) {
        setSettings({
          consultation_start_time: data.consultation_start_time,
          consultation_end_time: data.consultation_end_time,
          slot_duration: data.slot_duration,
          break_start_time: data.break_start_time,
          break_end_time: data.break_end_time,
          closed_days: data.closed_days || [0, 6],
          temporary_closed_dates: data.temporary_closed_dates || [],
        });
      }
    };

    if (open && academyId) {
      fetchSettings();
    }
  }, [open, academyId]);

  // Fetch user
  useEffect(() => {
    const getUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUserId(session?.user?.id || null);
    };
    getUser();
  }, []);

  // Fetch booked slots when date changes
  useEffect(() => {
    const fetchBookedSlots = async () => {
      if (!selectedDate) return;

      const dateStr = format(selectedDate, "yyyy-MM-dd");
      const { data } = await supabase
        .from("consultation_reservations")
        .select("reservation_time")
        .eq("academy_id", academyId)
        .eq("reservation_date", dateStr)
        .in("status", ["pending", "confirmed"]);

      setBookedSlots(data?.map(r => r.reservation_time) || []);
    };

    fetchBookedSlots();
  }, [selectedDate, academyId]);

  // Generate time slots
  const timeSlots = useMemo(() => {
    const slots: { time: string; disabled: boolean }[] = [];
    const startTime = parse(settings.consultation_start_time, "HH:mm", new Date());
    const endTime = parse(settings.consultation_end_time, "HH:mm", new Date());
    const breakStart = settings.break_start_time
      ? parse(settings.break_start_time, "HH:mm", new Date())
      : null;
    const breakEnd = settings.break_end_time
      ? parse(settings.break_end_time, "HH:mm", new Date())
      : null;

    let current = startTime;
    while (isBefore(current, endTime)) {
      const timeStr = format(current, "HH:mm");
      
      // Check if in break time
      const isBreakTime = breakStart && breakEnd && 
        !isBefore(current, breakStart) && 
        isBefore(current, breakEnd);
      
      // Check if already booked
      const isBooked = bookedSlots.includes(timeStr);

      slots.push({
        time: timeStr,
        disabled: isBreakTime || isBooked,
      });

      current = addDays(current, 0);
      current = new Date(current.getTime() + settings.slot_duration * 60 * 1000);
    }

    return slots;
  }, [settings, bookedSlots]);

  // Disable dates in calendar
  const isDateDisabled = (date: Date) => {
    const today = startOfDay(new Date());
    if (isBefore(date, today)) return true;
    
    const dayOfWeek = date.getDay();
    if (settings.closed_days.includes(dayOfWeek)) return true;
    
    // Check temporary closed dates
    const dateStr = format(date, "yyyy-MM-dd");
    if (settings.temporary_closed_dates.includes(dateStr)) return true;
    
    return false;
  };

  const handleDateSelect = (date: Date | undefined) => {
    setSelectedDate(date);
    setSelectedTime(null);
  };

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time);
  };

  const handleNext = () => {
    if (selectedDate && selectedTime) {
      setStep("info");
    }
  };

  const handleBack = () => {
    setStep("datetime");
  };

  const handleSubmit = async () => {
    if (!userId) {
      toast.error("로그인이 필요합니다");
      return;
    }

    if (!studentName.trim()) {
      toast.error("학생 이름을 입력해주세요");
      return;
    }

    if (!studentGrade) {
      toast.error("학년을 선택해주세요");
      return;
    }

    if (!selectedDate || !selectedTime) {
      toast.error("날짜와 시간을 선택해주세요");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from("consultation_reservations").insert({
        academy_id: academyId,
        parent_id: userId,
        student_name: studentName.trim(),
        student_grade: studentGrade,
        reservation_date: format(selectedDate, "yyyy-MM-dd"),
        reservation_time: selectedTime,
        message: message.trim() || null,
        status: "pending",
      });

      if (error) throw error;

      toast.success("상담 예약이 완료되었습니다");
      onOpenChange(false);
      onSuccess?.();
      
      // Reset form
      setStep("datetime");
      setSelectedDate(undefined);
      setSelectedTime(null);
      setStudentName("");
      setStudentGrade("");
      setMessage("");
    } catch (error) {
      console.error("Error creating reservation:", error);
      toast.error("예약에 실패했습니다");
    } finally {
      setSubmitting(false);
    }
  };

  const formattedDate = selectedDate
    ? format(selectedDate, "M월 d일 (EEE)", { locale: ko })
    : null;

  const morningSlots = timeSlots.filter(({ time }) => Number(time.split(":")[0]) < NOON_HOUR);
  const afternoonSlots = timeSlots.filter(({ time }) => Number(time.split(":")[0]) >= NOON_HOUR);

  const renderSlotGroup = (label: string, slots: { time: string; disabled: boolean }[]) => (
    <div>
      <p className="mb-2.5 text-body-md text-app-text">{label}</p>
      <div className="grid grid-cols-4 gap-2">
        {slots.map(({ time, disabled }) => (
          <button
            key={time}
            type="button"
            onClick={() => !disabled && handleTimeSelect(time)}
            disabled={disabled}
            className={cn(
              "flex aspect-[2.35] items-center justify-center rounded-lg border text-body-sm",
              disabled
                ? "cursor-not-allowed border-transparent bg-app-gray-50 text-app-gray-300 line-through"
                : selectedTime === time
                ? "border-app-green2 bg-app-mint font-medium text-app-gray-900"
                : "border-transparent bg-app-gray-50 text-app-gray-900"
            )}
          >
            {time}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2.5rem)] max-w-sm max-h-[calc(100dvh-8rem)] sm:max-h-[90vh] overflow-hidden flex flex-col gap-0 rounded-[20px] border-0 bg-white p-0 sm:rounded-[20px]">
        <DialogHeader className="shrink-0 space-y-0.5 border-b border-app-gray-100 px-12 py-3.5 text-center sm:text-center">
          <DialogTitle className="text-[16px] leading-[21px] font-medium tracking-[-0.2px] text-app-text">
            방문 상담 예약
          </DialogTitle>
          <p className="truncate text-body-sm text-app-gray-600">{academyName}</p>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto">
          {step === "datetime" ? (
            <div>
              {/* 달력 */}
              <div className="px-5 pb-5 pt-3">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={handleDateSelect}
                  disabled={isDateDisabled}
                  locale={ko}
                  formatters={{ formatCaption: (month) => format(month, "yyyy년 M월") }}
                  className="pointer-events-auto w-full p-0"
                  classNames={CALENDAR_CLASS_NAMES}
                />
              </div>

              {/* 시간 */}
              {selectedDate && (
                <div className="space-y-5 border-t border-app-gray-100 px-5 pb-6 pt-5">
                  {morningSlots.length > 0 && renderSlotGroup("오전", morningSlots)}
                  {afternoonSlots.length > 0 && renderSlotGroup("오후", afternoonSlots)}
                  {timeSlots.length === 0 && (
                    <p className="text-body-md text-app-gray-600">
                      선택한 날짜에 예약 가능한 시간이 없습니다.
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="px-5 py-6">
              {/* 선택한 일시 */}
              <div className="mb-6 flex items-center justify-between rounded-lg border border-app-green2 bg-app-mint px-3 py-2.5">
                <div>
                  <p className="text-body-sm text-app-gray-700">선택한 일시</p>
                  <p className="mt-0.5 text-body-md font-medium text-app-gray-900">
                    {formattedDate} {selectedTime}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleBack}
                  className="px-2 py-1 text-body-md font-medium text-app-gray-700"
                >
                  변경
                </button>
              </div>

              <h3 className="text-title-lg font-semibold text-app-text">학생 정보</h3>
              <p className="mt-2 text-body-md text-app-text">정보를 입력해주세요.</p>

              <div className="mt-5 space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="studentName" className={FIELD_LABEL_CLASS}>
                    학생 이름<span className="text-app-favorite"> *</span>
                  </Label>
                  <Input
                    id="studentName"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="학생 이름을 입력해주세요."
                    maxLength={20}
                    className="rounded text-app-gray-900"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="studentGrade" className={FIELD_LABEL_CLASS}>
                    학년<span className="text-app-favorite"> *</span>
                  </Label>
                  <Select value={studentGrade} onValueChange={setStudentGrade}>
                    <SelectTrigger
                      id="studentGrade"
                      className="h-11 rounded border-app-gray-100 bg-white px-3 text-[14px] leading-5 text-app-gray-900 focus:border-app-main focus:ring-0 focus:ring-offset-0 data-[placeholder]:text-app-gray-300"
                    >
                      <SelectValue placeholder="학년을 선택해주세요." />
                    </SelectTrigger>
                    <SelectContent className="rounded-lg border-app-gray-100 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
                      {gradeOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message" className={FIELD_LABEL_CLASS}>
                    문의사항
                  </Label>
                  <Textarea
                    id="message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={"상담 시 전달하고 싶은 내용을 입력해주세요.\n(ex. 공부 태도, 학습량 등)"}
                    rows={5}
                    maxLength={500}
                    className="rounded py-3.5 text-app-gray-900"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 하단 버튼 */}
        <div className="shrink-0 border-t border-app-gray-100 bg-white px-5 pb-5 pt-3">
          {step === "datetime" ? (
            <>
              {selectedDate && selectedTime && (
                <p className="mb-3 text-center text-body-md text-app-gray-600">
                  <span className="font-medium text-app-gray-900">
                    {formattedDate} {selectedTime}
                  </span>
                  에 방문 상담 예약
                </p>
              )}
              <button
                type="button"
                className={BOTTOM_BUTTON_CLASS}
                disabled={!selectedDate || !selectedTime}
                onClick={handleNext}
              >
                다음
              </button>
            </>
          ) : (
            <>
              <p className="mb-3 text-center text-body-md text-app-gray-600">
                <span className="font-medium text-app-gray-900">
                  {formattedDate} {selectedTime}
                </span>
                에 방문 상담 신청
              </p>
              <button
                type="button"
                className={BOTTOM_BUTTON_CLASS}
                onClick={handleSubmit}
                disabled={submitting || !studentName.trim() || !studentGrade}
              >
                {submitting ? "예약 중..." : "예약하기"}
              </button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ConsultationReservationDialog;
