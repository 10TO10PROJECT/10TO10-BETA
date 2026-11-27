import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { parseScheduleMultiple } from "@/hooks/useClassEnrollments";

interface TodayClass {
  id: string;
  className: string;
  academyName: string;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  colorIndex: number;
}

type ScheduleStatus = "upcoming" | "inProgress" | "completed";

const getScheduleStatus = (
  startHour: number,
  startMinute: number,
  endHour: number,
  endMinute: number
): ScheduleStatus => {
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  const currentTime = currentHour * 60 + currentMinute;

  const startTime = startHour * 60 + startMinute;
  const endTime = endHour * 60 + endMinute;

  if (currentTime < startTime) return "upcoming";
  if (currentTime >= startTime && currentTime < endTime) return "inProgress";
  return "completed";
};

// 앱 홈 _scheduleStatusStyle 과 같은 문구·색
const getStatusLabel = (status: ScheduleStatus): { text: string; className: string } => {
  switch (status) {
    case "upcoming":
      return { text: "예정", className: "bg-app-blue" };
    case "inProgress":
      return { text: "진행 중", className: "bg-app-green" };
    case "completed":
      return { text: "종료", className: "bg-app-gray-400" };
  }
};

const formatTime = (hour: number, minute: number) =>
  `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;

const SECTION_TITLE_CLASS = "px-5 pb-3 pt-8 text-title-lg font-semibold text-app-gray-900";

const getDuration = (
  startHour: number,
  startMinute: number,
  endHour: number,
  endMinute: number
): string => {
  const totalMinutes = (endHour * 60 + endMinute) - (startHour * 60 + startMinute);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  return `${minutes}m`;
};

const TodayScheduleSection = () => {
  const [todayClasses, setTodayClasses] = useState<TodayClass[]>([]);
  const [loading, setLoading] = useState(true);
  

  useEffect(() => {
    const fetchTodaySchedule = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) {
          setLoading(false);
          return;
        }

        let query = supabase
          .from("class_enrollments")
          .select(`
            *,
            class:classes (
              id,
              name,
              schedule,
              academy:academies (
                id,
                name
              )
            )
          `)
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: true });


        const { data, error } = await query;

        if (error) throw error;

        // Get today's day of week in Korean
        const days = ["일", "월", "화", "수", "목", "금", "토"];
        const today = days[new Date().getDay()];

        const classes: TodayClass[] = [];
        
        (data || []).forEach((enrollment: any, index: number) => {
          if (!enrollment.class?.schedule) return;
          
          const scheduleEntries = parseScheduleMultiple(enrollment.class.schedule);
          
          scheduleEntries.forEach(entry => {
            if (entry.day === today) {
              classes.push({
                id: `${enrollment.class.id}-${entry.day}-${entry.startHour}`,
                className: enrollment.class.name,
                academyName: enrollment.class.academy?.name || "",
                startHour: entry.startHour,
                startMinute: entry.startMinute,
                endHour: entry.endHour,
                endMinute: entry.endMinute,
                colorIndex: index,
              });
            }
          });
        });

        // Sort by start time
        classes.sort((a, b) => {
          const aTime = a.startHour * 60 + a.startMinute;
          const bTime = b.startHour * 60 + b.startMinute;
          return aTime - bTime;
        });

        setTodayClasses(classes);
      } catch (error) {
        console.error("Error fetching today's schedule:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTodaySchedule();
  }, []);

  if (loading) {
    return (
      <section className="pb-2">
        <h3 className={SECTION_TITLE_CLASS}>오늘의 일정</h3>
        <div className="px-5">
          <div className="h-[82px] animate-pulse rounded-xl bg-app-gray-50" />
        </div>
      </section>
    );
  }

  return (
    <section className="pb-2">
      <h3 className={SECTION_TITLE_CLASS}>오늘의 일정</h3>

      <div className="px-5">
        {todayClasses.length === 0 ? (
          <div className="flex h-[82px] w-full items-center justify-center rounded-xl border border-app-gray-100 bg-white">
            <p className="text-body-md text-app-gray-400">오늘 수업이 없어요</p>
          </div>
        ) : (
          <div className="space-y-3">
            {todayClasses.map((classItem) => {
              const status = getScheduleStatus(
                classItem.startHour,
                classItem.startMinute,
                classItem.endHour,
                classItem.endMinute
              );
              const statusInfo = getStatusLabel(status);
              const duration = getDuration(
                classItem.startHour,
                classItem.startMinute,
                classItem.endHour,
                classItem.endMinute
              );

              return (
                <div
                  key={classItem.id}
                  className="flex h-[82px] items-center rounded-xl border border-app-gray-100 bg-white px-4"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-app-mint text-title-md font-semibold text-app-gray-700">
                    {classItem.academyName ? classItem.academyName.charAt(0) : "?"}
                  </div>

                  <div className="ml-4 min-w-0 flex-1">
                    <p className="truncate text-body-sm text-app-gray-500">
                      {formatTime(classItem.startHour, classItem.startMinute)} -{" "}
                      {formatTime(classItem.endHour, classItem.endMinute)}
                      {classItem.academyName && ` · ${classItem.academyName}`}
                    </p>
                    <p className="truncate text-title-md font-medium text-app-text">
                      {classItem.className}
                    </p>
                  </div>

                  {/* 상태 알약 + 수업 길이(WEB 전용) */}
                  <div className="ml-3 flex shrink-0 flex-col items-end gap-0.5">
                    <span
                      className={`inline-flex h-[26px] items-center rounded-full px-3 text-body-sm font-medium text-white ${statusInfo.className}`}
                    >
                      {statusInfo.text}
                    </span>
                    <span className="text-caption-ss font-medium text-app-gray-500">{duration}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default TodayScheduleSection;
