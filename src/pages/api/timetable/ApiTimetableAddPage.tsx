// 시간표 추가·수정 화면. `?scheduleId=` 가 있으면 수정, `?childId=` 는 새 일정을 넣을 자녀다.
import { useQuery } from "@tanstack/react-query";
import { useLocation, useSearchParams } from "react-router-dom";
import { z } from "zod";
import AppHeader from "@/components/app/AppHeader";
import { apiErrorMessage } from "@/lib/api/client";
import { getTimetable, timetableEntrySchema, type TimetableEntry } from "@/lib/api/timetable";
import TimetableForm from "./TimetableForm";
import { ErrorRetryView, LoadingView, PageFrame } from "./parts";
import { timetableQueryKey } from "./queries";

const SCHEDULE_ID_PARAM = "scheduleId";
const CHILD_ID_PARAM = "childId";
const ENTRY_NOT_FOUND_MESSAGE = "일정을 찾을 수 없어요.";
const LOAD_FAILED_MESSAGE = "시간표를 불러오지 못했어요.";

const locationStateSchema = z.object({ entry: timetableEntrySchema });

function readPositiveInt(value: string | null): number | null {
  if (value === null || !/^\d+$/.test(value)) return null;
  const parsed = Number.parseInt(value, 10);
  return parsed > 0 ? parsed : null;
}

/** 시간표 화면이 넘겨 준 일정. 없거나 다른 일정이면 null. */
function readEntryFromState(state: unknown, scheduleId: number): TimetableEntry | null {
  const parsed = locationStateSchema.safeParse(state);
  return parsed.success && parsed.data.entry.id === scheduleId ? parsed.data.entry : null;
}

interface EditLoaderProps {
  scheduleId: number;
}

/** 새로고침 등으로 넘겨받은 일정이 없을 때 전체 시간표에서 다시 찾는다. */
const EditLoader = ({ scheduleId }: EditLoaderProps) => {
  const query = useQuery({ queryKey: timetableQueryKey(null), queryFn: () => getTimetable(null), retry: false });

  if (query.isPending || (query.isError && query.isFetching)) return <LoadingView />;
  if (query.isError) {
    return <ErrorRetryView message={apiErrorMessage(query.error, LOAD_FAILED_MESSAGE)} onRetry={() => void query.refetch()} />;
  }
  const entry = query.data.entries.find((candidate) => candidate.id === scheduleId) ?? null;
  if (entry === null) return <ErrorRetryView message={ENTRY_NOT_FOUND_MESSAGE} />;
  return <TimetableForm entry={entry} childId={null} />;
};

const ApiTimetableAddPage = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const scheduleId = readPositiveInt(searchParams.get(SCHEDULE_ID_PARAM));
  const childId = readPositiveInt(searchParams.get(CHILD_ID_PARAM));
  const isEdit = scheduleId !== null;
  const entryFromState = scheduleId === null ? null : readEntryFromState(location.state, scheduleId);

  return (
    <PageFrame>
      <AppHeader title={isEdit ? "시간표 수정" : "시간표 추가"} />
      {scheduleId !== null && entryFromState === null ? (
        <EditLoader scheduleId={scheduleId} />
      ) : (
        <TimetableForm entry={entryFromState} childId={childId} />
      )}
    </PageFrame>
  );
};

export default ApiTimetableAddPage;
