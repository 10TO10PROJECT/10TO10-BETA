// 시간표 메인 화면. 앱 TimetablePage 와 같다.
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import AppHeader from "@/components/app/AppHeader";
import { apiErrorMessage } from "@/lib/api/client";
import { cancelEnrollment } from "@/lib/api/myClass";
import {
  deleteTimetableEntry,
  getParentChildren,
  getTimetable,
  isPendingCourse,
  type ParentChild,
  type TimetableEnrolledCourse,
  type TimetableEntry,
} from "@/lib/api/timetable";
import { logError } from "@/lib/errorLogger";
import TimetableGrid from "./TimetableGrid";
import { EntrySheet, PendingSheet, StudentSheet } from "./TimetableSheets";
import { ConfirmDialog, ErrorRetryView, LoadingView, PageFrame } from "./parts";
import {
  CHILDREN_QUERY_KEY,
  CHILD_ADD_PATH,
  TIMETABLE_ADD_PATH,
  TIMETABLE_QUERY_KEY,
  classDetailPath,
  readSelectedChildId,
  rememberChildrenBeforeAdd,
  resolveSelectedChild,
  storeSelectedChildId,
  takeNewlyAddedChild,
  timetableQueryKey,
} from "./queries";

const DEFAULT_STUDENT_NAME = "학생";

type ConfirmTarget = { kind: "delete"; entry: TimetableEntry } | { kind: "cancel"; course: TimetableEnrolledCourse };

function confirmTexts(target: ConfirmTarget): { title: string; message: string; confirmLabel: string } {
  if (target.kind === "delete") {
    return { title: "일정 삭제", message: `'${target.entry.title}'을 삭제하시겠습니까?`, confirmLabel: "삭제하기" };
  }
  return { title: "수강 신청 취소", message: `'${target.course.title}' 신청을 취소하시겠습니까?`, confirmLabel: "취소하기" };
}

const EMPTY_CHILDREN: readonly ParentChild[] = [];

/** 자녀 목록과 고른 자녀. 학생 추가 화면에서 돌아오면 새 자녀를 고른다. */
function useSelectedChild() {
  const [selectedId, setSelectedId] = useState<number | null>(readSelectedChildId);
  const childrenQuery = useQuery({ queryKey: CHILDREN_QUERY_KEY, queryFn: getParentChildren, retry: false });
  const students = childrenQuery.data ?? EMPTY_CHILDREN;

  const select = (childId: number) => {
    storeSelectedChildId(childId);
    setSelectedId(childId);
  };

  const { isFetchedAfterMount, isFetching } = childrenQuery;
  useEffect(() => {
    // 새 자녀가 든 목록을 받은 뒤에 고른다.
    if (!isFetchedAfterMount || isFetching) return;
    const added = takeNewlyAddedChild(students);
    if (added === null) return;
    storeSelectedChildId(added.id);
    setSelectedId(added.id);
  }, [isFetchedAfterMount, isFetching, students]);

  return { childrenQuery, students, child: resolveSelectedChild(students, selectedId), select };
}

const ApiTimetablePage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { childrenQuery, students, child, select } = useSelectedChild();
  const [studentSheetOpen, setStudentSheetOpen] = useState(false);
  const [entryInSheet, setEntryInSheet] = useState<TimetableEntry | null>(null);
  const [pendingInSheet, setPendingInSheet] = useState<TimetableEnrolledCourse | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget | null>(null);

  const childId = child?.id ?? null;
  // 자녀 목록을 받기 전에 전체 자녀 시간표를 먼저 불러오지 않도록 기다린다.
  // 목록을 못 받으면 자녀 구분 없이(전체) 보여 준다.
  const waitingChildren = childrenQuery.isPending;
  const timetableQuery = useQuery({
    queryKey: timetableQueryKey(childId),
    queryFn: () => getTimetable(childId),
    enabled: !waitingChildren,
    retry: false,
  });
  const isLoading = waitingChildren || timetableQuery.isPending || (timetableQuery.isError && timetableQuery.isFetching);
  const studentName = child?.displayName ?? (timetableQuery.data?.childName || DEFAULT_STUDENT_NAME);

  const refreshTimetable = () => queryClient.invalidateQueries({ queryKey: TIMETABLE_QUERY_KEY });

  const retryAll = () => {
    void childrenQuery.refetch();
    void refreshTimetable();
  };

  const handleCourseTap = (course: TimetableEnrolledCourse) => {
    if (isPendingCourse(course)) setPendingInSheet(course);
    else navigate(classDetailPath(course.enrollmentId));
  };

  const handleAddStudent = () => {
    setStudentSheetOpen(false);
    rememberChildrenBeforeAdd(students);
    navigate(CHILD_ADD_PATH);
  };

  const handleEdit = (entry: TimetableEntry) => {
    setEntryInSheet(null);
    navigate(`${TIMETABLE_ADD_PATH}?scheduleId=${entry.id}`, { state: { entry } });
  };

  const deleteEntry = async (entry: TimetableEntry) => {
    setEntryInSheet(null);
    try {
      await deleteTimetableEntry(entry.id);
      await refreshTimetable();
    } catch (error) {
      logError("ApiTimetablePage.deleteEntry", error);
      toast(apiErrorMessage(error, "시간표를 삭제하지 못했어요. 다시 시도해주세요."));
    }
  };

  const cancelCourse = async (course: TimetableEnrolledCourse) => {
    try {
      await cancelEnrollment(course.enrollmentId);
      setPendingInSheet(null);
      await refreshTimetable();
    } catch (error) {
      logError("ApiTimetablePage.cancelCourse", error);
      toast(apiErrorMessage(error, "신청을 취소하지 못했어요. 다시 시도해주세요."));
    }
  };

  const handleConfirm = () => {
    if (confirmTarget === null) return;
    if (confirmTarget.kind === "delete") void deleteEntry(confirmTarget.entry);
    else void cancelCourse(confirmTarget.course);
  };

  const texts = confirmTarget ? confirmTexts(confirmTarget) : null;

  return (
    <PageFrame>
      <div className="sticky top-0 z-40 bg-white">
        <AppHeader title="시간표" />
        <div className="flex items-center justify-between px-5 pt-5">
          <button type="button" onClick={() => setStudentSheetOpen(true)} className="flex min-w-0 items-center gap-1 py-2">
            <span className="truncate text-title-lg font-semibold text-app-text">{studentName}</span>
            <ChevronDown className="h-5 w-5 shrink-0 text-app-gray-900" />
          </button>
          <button
            type="button"
            onClick={() => navigate(childId === null ? TIMETABLE_ADD_PATH : `${TIMETABLE_ADD_PATH}?childId=${childId}`)}
            className="flex shrink-0 items-center gap-0.5 py-2 text-body-md font-medium text-app-gray-800"
          >
            <Plus className="h-5 w-5" />
            추가하기
          </button>
        </div>
      </div>

      {isLoading && <LoadingView />}
      {!isLoading && timetableQuery.isError && (
        <ErrorRetryView message={apiErrorMessage(timetableQuery.error, "시간표를 불러오지 못했어요.")} onRetry={retryAll} />
      )}
      {!isLoading && timetableQuery.data && !timetableQuery.isError && (
        <div className="px-5 pb-[31px] pt-3">
          <TimetableGrid data={timetableQuery.data} onEntryTap={setEntryInSheet} onCourseTap={handleCourseTap} />
        </div>
      )}

      <StudentSheet
        open={studentSheetOpen}
        onOpenChange={setStudentSheetOpen}
        students={students}
        selectedId={childId}
        loadFailed={childrenQuery.isError}
        onRetry={() => {
          void childrenQuery.refetch();
          setStudentSheetOpen(false);
        }}
        onSelect={(selected) => {
          select(selected.id);
          setStudentSheetOpen(false);
        }}
        onAdd={handleAddStudent}
      />
      <EntrySheet
        entry={entryInSheet}
        onClose={() => setEntryInSheet(null)}
        onDelete={(entry) => setConfirmTarget({ kind: "delete", entry })}
        onEdit={handleEdit}
      />
      <PendingSheet
        course={pendingInSheet}
        onClose={() => setPendingInSheet(null)}
        onCancelEnrollment={(course) => setConfirmTarget({ kind: "cancel", course })}
      />
      <ConfirmDialog
        open={confirmTarget !== null}
        title={texts?.title ?? ""}
        message={texts?.message ?? ""}
        confirmLabel={texts?.confirmLabel ?? ""}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmTarget(null)}
      />
    </PageFrame>
  );
};

export default ApiTimetablePage;
