// 앱 `features/explore/presentation/seminar_apply_page.dart` 의 설명회 참가 신청 화면.
// 설명회 제목은 상세 화면이 `state.seminarTitle` 로 넘겨 준다. 새로고침 등으로 없으면 상세를 다시 조회한다.
import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Minus, Plus } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import AppBottomBar from "@/components/app/AppBottomBar";
import AppHeader from "@/components/app/AppHeader";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { apiErrorMessage } from "@/lib/api/client";
import { reservationsQueryKey } from "@/lib/api/reservations";
import { applySeminar, getSeminarDetail, seminarDetailQueryKey } from "@/lib/api/seminar";
import { logError } from "@/lib/errorLogger";
import { cn } from "@/lib/utils";
import GradeDropdown from "./GradeDropdown";
import { PageFrame, parseRouteId } from "./parts";

const GRADES = ["중1", "중2", "중3", "고1", "고2", "고3"] as const;
const MIN_ATTENDEE_COUNT = 1;
const QUESTION_ROWS = 8;
const SUBMIT_ERROR_MESSAGE = "신청에 실패했어요. 다시 시도해주세요.";
const INVALID_SEMINAR_ID = -1;
const RESERVATIONS_PATH = "/p/my/reservations";

const titleStateSchema = z.object({ seminarTitle: z.string() });

const FieldLabel = ({ children, required }: { children: ReactNode; required: boolean }) => (
  <p className="mb-2 mt-5 text-body-md text-app-text">
    {children}
    {required && <span className="text-app-error"> *</span>}
  </p>
);

interface AttendeeCounterProps {
  count: number;
  onChange: (count: number) => void;
}

const AttendeeCounter = ({ count, onChange }: AttendeeCounterProps) => {
  const canDecrease = count > MIN_ATTENDEE_COUNT;
  return (
    <div className="flex items-center">
      <button
        type="button"
        aria-label="인원 줄이기"
        disabled={!canDecrease}
        onClick={() => onChange(count - 1)}
        className={cn("flex h-[52px] w-11 items-center justify-center", canDecrease ? "text-app-gray-400" : "text-app-gray-300")}
      >
        <Minus className="h-6 w-6" />
      </button>
      <div className="flex h-11 flex-1 items-center justify-center gap-1 rounded border border-app-gray-100 bg-white text-body-md text-app-text">
        <span>{count}</span>
        <span>명</span>
      </div>
      <button
        type="button"
        aria-label="인원 늘리기"
        onClick={() => onChange(count + 1)}
        className="flex h-[52px] w-11 items-center justify-center text-app-green2"
      >
        <Plus className="h-6 w-6" />
      </button>
    </div>
  );
};

interface ApplyCompleteDialogProps {
  open: boolean;
  seminarTitle: string;
  onClose: () => void;
  onOpenReservations: () => void;
}

const ApplyCompleteDialog = ({ open, seminarTitle, onClose, onOpenReservations }: ApplyCompleteDialogProps) => (
  <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
    {/* 앱과 같이 바깥을 누르면 닫히고, 닫기(X) 버튼은 없다. */}
    <DialogContent
      className="w-[calc(100%-4rem)] gap-0 [&>button:last-child]:hidden"
      onInteractOutside={() => undefined}
      onPointerDownOutside={() => undefined}
    >
      <DialogTitle className="text-left text-title-lg font-semibold text-app-gray-900">설명회 신청 완료</DialogTitle>
      <DialogDescription asChild>
        <div className="mt-1 text-left text-body-md">
          <p className="font-medium text-app-primary-deep">{seminarTitle}</p>
          <p className="text-app-gray-800">시간과 장소를 잘 확인하여 방문해주세요</p>
        </div>
      </DialogDescription>
      <button
        type="button"
        onClick={onOpenReservations}
        className="mt-6 h-12 w-full rounded-lg bg-app-mint text-title-md font-medium text-app-gray-900"
      >
        예약 내역 확인하러 가기
      </button>
    </DialogContent>
  </Dialog>
);

const ApiSeminarApplyPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const seminarId = parseRouteId(useParams().id);
  const titleState = titleStateSchema.safeParse(useLocation().state);
  const stateTitle = titleState.success ? titleState.data.seminarTitle : null;
  const detailQuery = useQuery({
    queryKey: seminarDetailQueryKey(seminarId ?? INVALID_SEMINAR_ID),
    queryFn: () => getSeminarDetail(seminarId ?? INVALID_SEMINAR_ID),
    enabled: seminarId !== null && stateTitle === null,
  });
  const seminarTitle = stateTitle ?? detailQuery.data?.title ?? "";

  const [name, setName] = useState("");
  const [grade, setGrade] = useState<string | null>(null);
  const [attendeeCount, setAttendeeCount] = useState(MIN_ATTENDEE_COUNT);
  const [question, setQuestion] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  const trimmedName = name.trim();
  const formValid =
    seminarId !== null && trimmedName.length > 0 && grade !== null && attendeeCount >= MIN_ATTENDEE_COUNT;

  const submit = async () => {
    if (!formValid || seminarId === null || grade === null) return;
    setSubmitting(true);
    try {
      await applySeminar(seminarId, { studentName: trimmedName, gradeLabel: grade, attendeeCount, notes: question.trim() });
      void queryClient.invalidateQueries({ queryKey: reservationsQueryKey });
      void queryClient.invalidateQueries({ queryKey: seminarDetailQueryKey(seminarId) });
      setCompleted(true);
    } catch (error) {
      logError("ApiSeminarApplyPage.submit", error);
      toast(apiErrorMessage(error, SUBMIT_ERROR_MESSAGE));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageFrame>
      <AppHeader title="설명회 신청" />
      <div className="px-5 pb-[120px] pt-4">
        <h2 className="mb-1 text-title-lg font-semibold text-app-text">학생 정보</h2>
        <FieldLabel required>학생 이름</FieldLabel>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="학생 이름을 입력해주세요."
          className="h-11 w-full rounded border border-app-gray-100 bg-white px-2 text-body-md text-app-gray-900 outline-none placeholder:text-app-gray-400"
        />
        <FieldLabel required>학년</FieldLabel>
        <GradeDropdown value={grade} options={GRADES} onChange={setGrade} />
        <FieldLabel required>참석 인원</FieldLabel>
        <AttendeeCounter count={attendeeCount} onChange={setAttendeeCount} />
        <FieldLabel required={false}>문의사항 (선택)</FieldLabel>
        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          rows={QUESTION_ROWS}
          placeholder="설명회에서 듣고 싶은 내용이 있으시면 작성해 주세요."
          className="block min-h-[150px] w-full resize-none rounded border border-app-gray-100 bg-white px-3 py-3.5 text-body-md text-app-gray-900 outline-none placeholder:text-app-gray-400"
        />
      </div>
      <AppBottomBar className="pt-4 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        <button
          type="button"
          disabled={!formValid || submitting}
          onClick={() => void submit()}
          className="h-12 w-full rounded-lg bg-app-main text-title-md font-medium text-white disabled:bg-app-gray-300"
        >
          신청하기
        </button>
      </AppBottomBar>
      <ApplyCompleteDialog
        open={completed}
        seminarTitle={seminarTitle}
        onClose={() => setCompleted(false)}
        onOpenReservations={() => navigate(RESERVATIONS_PATH, { replace: true })}
      />
    </PageFrame>
  );
};

export default ApiSeminarApplyPage;
