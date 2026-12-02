import { Plus, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import BottomNavigation from "@/components/BottomNavigation";
import AppHeader from "@/components/app/AppHeader";
import { useClassEnrollments, parseScheduleMultiple } from "@/hooks/useClassEnrollments";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";

interface ScheduleBlock {
  id: string;
  className: string;
  academyName?: string;
  day: string;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  colorIndex: number;
  isManual: boolean;
  academyId?: string;
  childName?: string;
}

interface ManualSchedule {
  id: string;
  title: string;
  day: string;
  start_time: string;
  end_time: string;
  color_index: number;
  child_id: string | null;
}

// 앱 시간표 그리드 수치: 시간 열 22px, 요일 머리글 24px, 한 시간 48px
const GRID_COLUMNS_CLASS = "grid grid-cols-[22px_repeat(7,minmax(0,1fr))]";
const DIALOG_CONTENT_CLASS = "w-[calc(100vw-4rem)] max-w-sm gap-0 rounded-[20px] border-0 bg-white p-5";
const DIALOG_TITLE_CLASS = "text-left text-title-lg font-semibold leading-[26px] tracking-[-0.4px] text-app-gray-900";
const DIALOG_FOOTER_CLASS = "mt-6 flex-row gap-2 sm:space-x-0";
const DIALOG_BUTTON_CLASS = "flex h-12 flex-1 items-center justify-center rounded-lg text-body-md font-medium";
const FIELD_LABEL_CLASS = "block text-body-md font-normal text-app-text";
const SELECT_TRIGGER_CLASS =
  "h-11 rounded-lg border-app-gray-100 bg-white px-3 text-body-md text-app-gray-900 focus:border-app-green2 focus:ring-0 focus:ring-offset-0";
const LIST_CARD_CLASS =
  "flex cursor-pointer items-center gap-3 rounded-xl border border-app-gray-100 bg-white py-3 pl-4 pr-2 active:bg-app-gray-50";

const TimetablePage = () => {
  const navigate = useNavigate();
  const routePrefix = useRoutePrefix();
  const { enrollments, loading: enrollmentsLoading, userId, unenrollClass } = useClassEnrollments();
  const [manualSchedules, setManualSchedules] = useState<ManualSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDay, setNewDay] = useState("월");
  const [newStartTime, setNewStartTime] = useState("09:00");
  const [newEndTime, setNewEndTime] = useState("10:00");
  const [selectedBlock, setSelectedBlock] = useState<ScheduleBlock | null>(null);
  const [showClassDetailDialog, setShowClassDetailDialog] = useState(false);
  const [deleteEnrollment, setDeleteEnrollment] = useState<{ isOpen: boolean; enrollment: any | null }>({ isOpen: false, enrollment: null });

  const days = ["월", "화", "수", "목", "금", "토", "일"];
  const hours = Array.from({ length: 14 }, (_, i) => i + 9); // 09:00 ~ 22:00

  // Generate time options (15 min intervals)
  const timeOptions: string[] = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 15) {
      timeOptions.push(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
    }
  }

  useEffect(() => {
    const fetchManualSchedules = async () => {
      if (!userId) {
        setLoading(false);
        return;
      }

      let query = supabase
        .from("manual_schedules")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: true });


      const { data, error } = await query;

      if (error) {
        console.error("Error fetching manual schedules:", error);
      } else {
        setManualSchedules(data || []);
      }
      setLoading(false);
    };

    if (!enrollmentsLoading) {
      fetchManualSchedules();
    }
  }, [userId, enrollmentsLoading]);

  // Parse all enrolled class schedules into blocks
  const scheduleBlocks: ScheduleBlock[] = [];

  enrollments.forEach((enrollment, colorIndex) => {
    const entries = parseScheduleMultiple(enrollment.class?.schedule || null);

    entries.forEach((entry) => {
      scheduleBlocks.push({
        id: `${enrollment.class_id}-${entry.day}`,
        className: enrollment.class?.name || "강좌",
        academyName: enrollment.class?.academy?.name || "학원",
        academyId: enrollment.class?.academy?.id,
        day: entry.day,
        startHour: entry.startHour,
        startMinute: entry.startMinute,
        endHour: entry.endHour,
        endMinute: entry.endMinute,
        colorIndex,
        isManual: false,
      });
    });
  });

  // Add manual schedules
  manualSchedules.forEach((schedule, idx) => {
    const [startHour, startMinute] = schedule.start_time.split(":").map(Number);
    const [endHour, endMinute] = schedule.end_time.split(":").map(Number);

    scheduleBlocks.push({
      id: schedule.id,
      className: schedule.title,
      day: schedule.day,
      startHour,
      startMinute,
      endHour,
      endMinute,
      colorIndex: enrollments.length + idx,
      isManual: true,
    });
  });

  // Check if this is the starting cell for a block
  const isStartingCell = (block: ScheduleBlock, hour: number) => {
    return block.startHour === hour;
  };

  // Calculate block height in cells (considering partial hours)
  const getBlockHeight = (block: ScheduleBlock) => {
    const startTotal = block.startHour * 60 + block.startMinute;
    const endTotal = block.endHour * 60 + block.endMinute;
    return (endTotal - startTotal) / 60;
  };

  // Get top offset for a block
  const getBlockTopOffset = (block: ScheduleBlock) => {
    return (block.startMinute / 60) * 48; // 48px per hour
  };

  // Get blocks that start in a specific hour
  const getStartingBlocksForCell = (day: string, hour: number) => {
    return scheduleBlocks.filter(
      (block) => block.day === day && block.startHour === hour
    );
  };

  const handleAddSchedule = async () => {
    if (!userId || !newTitle.trim()) {
      toast.error("일정 이름을 입력해주세요");
      return;
    }

    const { data, error } = await supabase
      .from("manual_schedules")
      .insert({
        user_id: userId,
        title: newTitle.trim(),
        day: newDay,
        start_time: newStartTime,
        end_time: newEndTime,
        color_index: enrollments.length + manualSchedules.length,
        child_id: null,
      })
      .select()
      .single();

    if (error) {
      console.error("Error adding schedule:", error);
      toast.error("일정 추가에 실패했습니다");
      return;
    }

    setManualSchedules(prev => [...prev, data]);
    setShowAddDialog(false);
    setNewTitle("");
    setNewDay("월");
    setNewStartTime("09:00");
    setNewEndTime("10:00");
    toast.success("일정이 추가되었습니다");
  };

  const handleDeleteSchedule = async (id: string) => {
    const { error } = await supabase
      .from("manual_schedules")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Error deleting schedule:", error);
      toast.error("일정 삭제에 실패했습니다");
      return;
    }

    setManualSchedules(prev => prev.filter(s => s.id !== id));
    toast.success("일정이 삭제되었습니다");
  };

  const handleBlockClick = (block: ScheduleBlock) => {
    if (block.isManual) {
      if (confirm("이 일정을 삭제하시겠습니까?")) {
        handleDeleteSchedule(block.id);
      }
    } else {
      setSelectedBlock(block);
      setShowClassDetailDialog(true);
    }
  };

  // Find enrollment info for selected block by colorIndex
  const getEnrollmentByColorIndex = (colorIndex: number | null) => {
    if (colorIndex === null || colorIndex >= enrollments.length) return null;
    return enrollments[colorIndex];
  };

  // Get all schedule blocks with same colorIndex (same class)
  const getBlocksForColorIndex = (colorIndex: number | null) => {
    if (colorIndex === null) return [];
    return scheduleBlocks.filter(b => b.colorIndex === colorIndex && !b.isManual);
  };

  const selectedEnrollment = getEnrollmentByColorIndex(selectedBlock?.colorIndex ?? null);
  const selectedClassBlocks = getBlocksForColorIndex(selectedBlock?.colorIndex ?? null);

  // Handle card click to show class detail
  const handleCardClick = (colorIndex: number) => {
    const block = scheduleBlocks.find(b => b.colorIndex === colorIndex && !b.isManual);
    if (block) {
      setSelectedBlock(block);
      setShowClassDetailDialog(true);
    }
  };

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      {/* Header */}
      <AppHeader title="시간표" />

      <main className="max-w-lg mx-auto">
        {/* 제목 + 추가하기 */}
        <div className="flex items-center justify-between px-5 pt-5">
          <h2 className="py-2 text-title-lg font-semibold text-app-text">내 시간표</h2>
          <button
            type="button"
            onClick={() => setShowAddDialog(true)}
            className="flex items-center gap-0.5 py-2 text-body-md font-medium text-app-gray-800"
          >
            <Plus className="h-5 w-5" />
            추가하기
          </button>
        </div>

        {/* Weekly Calendar */}
        {loading || enrollmentsLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-app-green2" />
          </div>
        ) : (
          <div className="overflow-x-auto px-5 py-3">
            <div className="min-w-[320px] overflow-hidden rounded border border-app-gray-100 bg-white">
              {/* Days Header */}
              <div className={GRID_COLUMNS_CLASS}>
                <div className="h-6" />
                {days.map((day) => (
                  <div
                    key={day}
                    className="flex h-6 items-center justify-center border-l border-app-gray-100 text-body-sm text-app-gray-700"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Time Slots */}
              <div className="relative">
                {hours.map((hour) => {
                  const displayHour = hour > 12 ? hour - 12 : hour;

                  return (
                    <div key={hour} className={`${GRID_COLUMNS_CLASS} h-12 border-t border-app-gray-100`}>
                      {/* Time Label */}
                      <div className="h-full pr-0.5 pt-0.5 text-right text-caption-ss font-medium text-app-gray-600">
                        {displayHour}
                      </div>
                      {days.map((day) => {
                        const startingBlocks = getStartingBlocksForCell(day, hour);

                        return (
                          <div
                            key={`${day}-${hour}`}
                            className="h-full border-l border-app-gray-100 relative"
                          >
                            {startingBlocks.map((block) => (
                              <div
                                key={block.id}
                                className="absolute inset-x-0 z-20 flex cursor-pointer flex-col overflow-hidden bg-app-mint p-1"
                                style={{
                                  top: `${getBlockTopOffset(block)}px`,
                                  height: `${getBlockHeight(block) * 48}px`,
                                }}
                                onClick={() => handleBlockClick(block)}
                              >
                                <p className="min-h-0 flex-1 overflow-hidden break-all text-caption-ss font-semibold leading-[1.25] text-app-gray-800">
                                  {block.className}
                                </p>
                                {block.academyName && (
                                  <p className="line-clamp-2 break-all text-caption-ss leading-[1.2] text-app-gray-600">
                                    {block.academyName}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Enrolled Classes Cards */}
        {enrollments.length > 0 && (
          <div className="mt-3 px-5">
            <p className="text-body-md font-semibold text-app-text">등록된 강좌</p>
            <div className="mt-2 grid gap-3">
              {enrollments.map((enrollment, idx) => {
                const entries = parseScheduleMultiple(enrollment.class?.schedule || null);
                const scheduleText = entries.map(e =>
                  `${e.day} ${e.startHour.toString().padStart(2, '0')}:${e.startMinute.toString().padStart(2, '0')}-${e.endHour.toString().padStart(2, '0')}:${e.endMinute.toString().padStart(2, '0')}`
                ).join(', ');

                return (
                  <div
                    key={enrollment.id}
                    className={LIST_CARD_CLASS}
                    onClick={() => handleCardClick(idx)}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-caption-md text-app-gray-500">
                        {scheduleText || '시간 미정'}
                      </p>
                      <p className="truncate text-title-md font-medium text-app-gray-900">
                        {enrollment.class?.name}
                      </p>
                      <p className="truncate text-body-sm text-app-gray-600">
                        {enrollment.class?.academy?.name}
                      </p>
                    </div>
                    <button
                      aria-label="강좌 삭제"
                      className="flex h-10 w-10 shrink-0 items-center justify-center text-app-gray-400"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteEnrollment({ isOpen: true, enrollment });
                      }}
                    >
                      <X className="h-[18px] w-[18px]" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Manual Schedules Cards */}
        {manualSchedules.length > 0 && (
          <div className="mt-6 px-5">
            <p className="text-body-md font-semibold text-app-text">직접 추가한 일정</p>
            <div className="mt-2 grid gap-3">
              {manualSchedules.map((schedule) => (
                <div
                  key={schedule.id}
                  className={`${LIST_CARD_CLASS} pr-4`}
                  onClick={() => {
                    if (confirm("이 일정을 삭제하시겠습니까?")) {
                      handleDeleteSchedule(schedule.id);
                    }
                  }}
                >
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-caption-md text-app-gray-500">
                      {schedule.day} {schedule.start_time}-{schedule.end_time}
                    </p>
                    <p className="truncate text-title-md font-medium text-app-gray-900">
                      {schedule.title}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Info Text */}
        <p className="mt-4 px-5 text-body-sm text-app-gray-500">
          {scheduleBlocks.length === 0
            ? "MY CLASS에 강좌를 등록하거나 일정을 추가해주세요"
            : "강좌 클릭 시 상세 정보 확인, 직접 추가한 일정 클릭 시 삭제 가능"}
        </p>
      </main>

      {/* Class Detail Dialog */}
      <Dialog open={showClassDetailDialog} onOpenChange={setShowClassDetailDialog}>
        <DialogContent className={DIALOG_CONTENT_CLASS}>
          <DialogHeader className="space-y-1.5 pr-6">
            <DialogTitle className={DIALOG_TITLE_CLASS}>
              {selectedBlock?.className}
            </DialogTitle>
            <DialogDescription className="text-left text-body-md text-app-gray-700">
              {selectedBlock?.academyName}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-1 space-y-3">
            {/* Schedule Info - Show all days/times for this class */}
            <div className="space-y-0.5 text-body-md text-app-gray-500">
              {selectedClassBlocks.length > 0 ? (
                selectedClassBlocks.map((block, idx) => (
                  <p key={idx}>
                    {block.day}요일{" "}
                    {`${block.startHour.toString().padStart(2, '0')}:${block.startMinute.toString().padStart(2, '0')} - ${block.endHour.toString().padStart(2, '0')}:${block.endMinute.toString().padStart(2, '0')}`}
                  </p>
                ))
              ) : (
                <p>시간 정보 없음</p>
              )}
            </div>

            {/* Additional Info */}
            {(selectedEnrollment?.class?.teacher?.name || selectedEnrollment?.class?.fee) && (
              <dl className="space-y-2 border-t border-app-gray-100 pt-3 text-body-md">
                {selectedEnrollment?.class?.teacher?.name && (
                  <div className="flex">
                    <dt className="w-16 shrink-0 text-app-gray-500">강사</dt>
                    <dd className="text-app-gray-900">{selectedEnrollment.class.teacher.name}</dd>
                  </div>
                )}
                {selectedEnrollment?.class?.fee && (
                  <div className="flex">
                    <dt className="w-16 shrink-0 text-app-gray-500">수강료</dt>
                    <dd className="text-app-gray-900">{selectedEnrollment.class.fee.toLocaleString()}원</dd>
                  </div>
                )}
              </dl>
            )}
          </div>

          <DialogFooter className={DIALOG_FOOTER_CLASS}>
            <button
              type="button"
              onClick={() => setShowClassDetailDialog(false)}
              className={`${DIALOG_BUTTON_CLASS} border border-app-gray-200 bg-white text-app-gray-800`}
            >
              닫기
            </button>
            {selectedBlock?.academyId && (
              <button
                type="button"
                onClick={() => {
                  setShowClassDetailDialog(false);
                  navigate(`${routePrefix}/academy/${selectedBlock.academyId}`);
                }}
                className={`${DIALOG_BUTTON_CLASS} bg-app-gray-50 text-app-gray-800`}
              >
                학원 페이지로 이동
              </button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Schedule Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className={DIALOG_CONTENT_CLASS}>
          <DialogHeader>
            <DialogTitle className={DIALOG_TITLE_CLASS}>시간표 추가</DialogTitle>
          </DialogHeader>
          <div className="mt-6 space-y-6">
            <div className="space-y-2">
              <Label className={FIELD_LABEL_CLASS}>
                수업 이름 <span className="text-app-error">*</span>
              </Label>
              <Input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="수업 이름을 입력해주세요."
                className="h-11 focus-visible:border-app-green2"
              />
            </div>
            <div className="space-y-3">
              <Label className={FIELD_LABEL_CLASS}>
                요일 <span className="text-app-error">*</span>
              </Label>
              <div className="flex gap-1.5">
                {days.map((day) => {
                  const selected = newDay === day;
                  return (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={selected}
                      aria-label={`${day}요일`}
                      onClick={() => setNewDay(day)}
                      className={`flex h-10 min-w-0 flex-1 items-center justify-center rounded-lg text-body-md font-medium ${
                        selected
                          ? "border border-app-green2 bg-app-mint text-app-green2"
                          : "bg-app-gray-100 text-app-gray-400"
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className={FIELD_LABEL_CLASS}>
                  시작 시간 <span className="text-app-error">*</span>
                </Label>
                <Select value={newStartTime} onValueChange={setNewStartTime}>
                  <SelectTrigger className={SELECT_TRIGGER_CLASS}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {timeOptions.map((time) => (
                      <SelectItem key={time} value={time}>{time}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className={FIELD_LABEL_CLASS}>
                  종료 시간 <span className="text-app-error">*</span>
                </Label>
                <Select value={newEndTime} onValueChange={setNewEndTime}>
                  <SelectTrigger className={SELECT_TRIGGER_CLASS}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {timeOptions.map((time) => (
                      <SelectItem key={time} value={time}>{time}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter className={DIALOG_FOOTER_CLASS}>
            <button
              type="button"
              onClick={() => setShowAddDialog(false)}
              className={`${DIALOG_BUTTON_CLASS} bg-app-gray-50 text-app-gray-800`}
            >
              취소
            </button>
            <button
              type="button"
              onClick={handleAddSchedule}
              className={`${DIALOG_BUTTON_CLASS} bg-app-green2 font-semibold text-white`}
            >
              추가하기
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Enrollment Confirmation Dialog */}
      <Dialog open={deleteEnrollment.isOpen} onOpenChange={(open) => !open && setDeleteEnrollment({ isOpen: false, enrollment: null })}>
        <DialogContent className={DIALOG_CONTENT_CLASS}>
          <DialogHeader className="space-y-1.5 pr-6">
            <DialogTitle className={DIALOG_TITLE_CLASS}>강좌 삭제</DialogTitle>
            <DialogDescription className="text-left text-body-md text-app-gray-800">
              <span className="font-medium text-app-gray-900">{deleteEnrollment.enrollment?.class?.name}</span> 강좌를 삭제하시겠습니까?{"\n"}MY CLASS에서도 함께 삭제됩니다.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className={DIALOG_FOOTER_CLASS}>
            <button
              type="button"
              onClick={() => setDeleteEnrollment({ isOpen: false, enrollment: null })}
              className={`${DIALOG_BUTTON_CLASS} bg-app-gray-50 text-app-gray-800`}
            >
              취소
            </button>
            <button
              type="button"
              className={`${DIALOG_BUTTON_CLASS} bg-app-error-bg text-app-error`}
              onClick={async () => {
                if (deleteEnrollment.enrollment) {
                  const success = await unenrollClass(deleteEnrollment.enrollment.class_id);
                  if (success) {
                    toast.success("강좌가 삭제되었습니다");
                  } else {
                    toast.error("삭제에 실패했습니다");
                  }
                }
                setDeleteEnrollment({ isOpen: false, enrollment: null });
              }}
            >
              삭제하기
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <BottomNavigation />
    </div>
  );
};

export default TimetablePage;
