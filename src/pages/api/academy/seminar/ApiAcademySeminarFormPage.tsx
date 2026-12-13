// 앱 seminar/academy_seminar_form_page.dart: 설명회 등록/수정 화면 (Figma: 02 · ACA-SM · 설명회 등록)
//   /admin/seminars/new?branchId=     등록 (branchId 는 처음 고를 지점)
//   /admin/seminars/:seminarId/edit   수정 (목록이 state.seminar 로 넘긴 값, 없으면 id 로 다시 조회)
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  academySeminarKeys,
  fetchAcademySeminar,
  parseAcademySeminarState,
  type AcademySeminar,
  type AcademySeminarDetail,
} from "@/lib/api/academySeminar";
import { apiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import {
  ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  AcademyErrorRetryView,
  AcademyFormSection,
  AcademyLoadingView,
  AcademyPageFrame,
  AcademyPageHeader,
  AcademyPalette,
  AcademySaveBar,
  AcademyTextBox,
  AcademyTimeField,
  AppColors,
  acaText,
  formatHourMinute,
  parseHourMinute,
  useAcademyBranchSelection,
  useAcademyOverlays,
  type AcademyBranchSelection,
} from "@/pages/api/academy/shared";
import {
  SEMINAR_DEFAULT_START_HOUR,
  SEMINAR_TITLE_MAX_LENGTH,
  digitsOnly,
  seminarDateRange,
} from "./formModel";
import {
  SEMINAR_FORM_SECTION_GAP,
  SeminarBranchPickerSheet,
  SeminarBranchRow,
  SeminarDateField,
  SeminarImageSection,
  SeminarSurveyRow,
} from "./formParts";
import { SEMINAR_FORM_DRAFT_KEY, parseSeminarFormDraft, stateRecord, type SeminarFormDraft } from "./formDraft";
import { useSeminarForm } from "./formState";
import { parseSeminarRouteId } from "./listModel";

const EDIT_TITLE = "설명회 수정";
const CREATE_TITLE = "설명회 등록";
/** 수정 화면의 대상·설명 힌트. 단건 조회로 기존 값을 못 받으면 빈 칸으로 연다. */
const KEEP_HINT = "비워 두면 기존 내용을 유지해요";
const SURVEY_AFTER_CREATE_MESSAGE = "설명회를 등록한 뒤 설문을 설정할 수 있어요";

interface BranchRowModel {
  label: string;
  isPlaceholder: boolean;
  canSwitch: boolean;
}

/** 개최 지점 행에 보일 내용. 등록은 홈 지점에서 고르고(지점을 모르면 숨김), 수정은 표시만 한다. */
function branchRowModel(branch: AcademyBranchSelection, initial: AcademySeminar | null): BranchRowModel | null {
  const { home } = branch;
  if (initial !== null) {
    const label = [home?.organization?.name ?? "", initial.branchName].filter((part) => part.length > 0).join(" ");
    return label.length === 0 ? null : { label, isPlaceholder: false, canSwitch: false };
  }
  if (home === null || home.branches.length === 0) return null;
  // 홈에 현재 지점이 없으면 직접 고를 때까지 안내 문구를 보인다.
  const isPlaceholder = branch.branchId === null;
  const label = isPlaceholder ? "지점을 선택해 주세요" : branch.selectedBranchLabel;
  return label.length === 0 ? null : { label, isPlaceholder, canSwitch: branch.canSwitchBranch };
}

interface SeminarFormProps {
  initial: AcademySeminar | null;
  detail: AcademySeminarDetail | null;
  /** 신청자 설문 화면에 다녀오기 전에 입력하던 값 */
  draft: SeminarFormDraft | null;
  initialBranchId: number | null;
}

const SeminarForm = ({ initial, detail, draft, initialBranchId }: SeminarFormProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isEditing = initial !== null;
  const branch = useAcademyBranchSelection({ initialBranchId, sync: !isEditing });
  const { overlays, showAcademyTimePicker } = useAcademyOverlays();
  const [isBranchPickerOpen, setIsBranchPickerOpen] = useState(false);
  /** 첨부한 설명회 사진 (앱과 같이 고르기만 하고 요청에는 담지 않는다) */
  const [images, setImages] = useState<File[]>([]);

  // 지점을 모르면(홈 실패·지점 없음) 지점 없이 등록하고, 고를 지점이 여럿이면 하나를 골라야 한다.
  const branchSettled = branch.branchReady && (!branch.canSwitchBranch || branch.branchId !== null);
  const form = useSeminarForm({
    initial,
    detail,
    draft,
    branchId: branch.branchId,
    branchSettled,
    onDone: () => navigate(-1),
  });
  const { values, setValue, base, isSaving } = form;
  const branchRow = branchRowModel(branch, initial);

  const pickTime = async () => {
    const current = values.startTime === null ? "" : formatHourMinute(values.startTime);
    const picked = await showAcademyTimePicker(current, { fallbackHour: SEMINAR_DEFAULT_START_HOUR });
    if (picked !== null) setValue("startTime", parseHourMinute(picked));
  };

  const openSurvey = () => {
    // 설문은 설명회 id 로 저장하므로 등록 뒤에 설정한다.
    if (initial === null) {
      toast(SURVEY_AFTER_CREATE_MESSAGE);
      return;
    }
    // 설문 화면에서 돌아왔을 때 입력하던 값을 되살리도록 지금 기록에 남겨 둔다.
    const state = { ...stateRecord(location.state), [SEMINAR_FORM_DRAFT_KEY]: { values, base } };
    navigate(`${location.pathname}${location.search}`, { replace: true, state });
    navigate(`/admin/seminars/${initial.id}/survey`);
  };

  return (
    <AcademyPageFrame>
      <AcademyPageHeader title={isEditing ? EDIT_TITLE : CREATE_TITLE} backEnabled={!isSaving} />
      {/* 저장 중에는 입력을 막는다. */}
      <div className={cn("flex flex-col items-stretch pb-6", isSaving && "pointer-events-none")} aria-busy={isSaving}>
        <div className="flex flex-col items-stretch gap-[18px] px-5 pb-2 pt-5">
          {branchRow && (
            <SeminarBranchRow
              label={branchRow.label}
              isPlaceholder={branchRow.isPlaceholder}
              onTap={branchRow.canSwitch ? () => setIsBranchPickerOpen(true) : undefined}
            />
          )}
          <AcademyFormSection title="설명회 제목" gap={SEMINAR_FORM_SECTION_GAP}>
            <AcademyTextBox
              value={values.title}
              onChange={(value) => setValue("title", value)}
              hintText="설명회를 입력해주세요"
              maxLength={SEMINAR_TITLE_MAX_LENGTH}
            />
          </AcademyFormSection>
          <SeminarDateField
            date={values.date}
            range={seminarDateRange(new Date(), values.date, isEditing)}
            onPick={(date) => setValue("date", date)}
          />
          <AcademyTimeField
            label="시작 시간"
            value={values.startTime === null ? "시간 선택" : formatHourMinute(values.startTime)}
            valueStyle={values.startTime === null ? acaText(14, 400, AcademyPalette.textMuted) : undefined}
            borderColor={AppColors.gray100}
            onTap={() => void pickTime()}
          />
          <AcademyFormSection title="장소" gap={SEMINAR_FORM_SECTION_GAP}>
            <AcademyTextBox
              value={values.place}
              onChange={(value) => setValue("place", value)}
              hintText="장소를 자세히 입력해주세요"
            />
          </AcademyFormSection>
          <AcademyFormSection title="대상" gap={SEMINAR_FORM_SECTION_GAP}>
            <AcademyTextBox
              value={values.target}
              onChange={(value) => setValue("target", value)}
              hintText={isEditing && base.initialTarget === null ? KEEP_HINT : "예) 예비 중 1-3학년 학생 및 학부모"}
            />
          </AcademyFormSection>
          <AcademyFormSection title="정원" gap={SEMINAR_FORM_SECTION_GAP}>
            <AcademyTextBox
              value={values.capacity}
              onChange={(value) => setValue("capacity", digitsOnly(value))}
              hintText="참석 가능한 최대 인원을 숫자로 알려주세요"
              inputMode="numeric"
            />
          </AcademyFormSection>
          <AcademyFormSection title="설명회 설명 (선택)" gap={SEMINAR_FORM_SECTION_GAP}>
            <AcademyTextBox
              value={values.description}
              onChange={(value) => setValue("description", value)}
              hintText={isEditing && base.initialDescription === null ? KEEP_HINT : "설명회 내용을 입력해주세요"}
            />
          </AcademyFormSection>
          <SeminarImageSection images={images} onChange={setImages} />
        </div>
        <div className="h-2 bg-app-gray-50" />
        <SeminarSurveyRow onTap={openSurvey} />
      </div>
      <AcademySaveBar
        label={isEditing ? "수정하기" : "등록하기"}
        enabled={form.canSubmit && !isSaving}
        onTap={() => void form.save()}
      />
      <SeminarBranchPickerSheet
        open={isBranchPickerOpen}
        onOpenChange={setIsBranchPickerOpen}
        branches={branch.branchLabels}
        selected={branch.selectedBranchLabel}
        onSelect={branch.selectBranchLabel}
      />
      {overlays}
    </AcademyPageFrame>
  );
};

/** 수정 화면: 목록이 넘긴 값이 없으면(새로고침 등) id 로 설명회를 다시 읽은 뒤 폼을 연다. */
interface SeminarEditLoaderProps {
  seminarId: number | null;
  passed: AcademySeminar | null;
  draft: SeminarFormDraft | null;
}

const SeminarEditLoader = ({ seminarId, passed, draft }: SeminarEditLoaderProps) => {
  const detailQuery = useQuery({
    queryKey: academySeminarKeys.detail(seminarId ?? 0),
    queryFn: () => fetchAcademySeminar(seminarId ?? 0),
    enabled: seminarId !== null && passed === null,
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });

  if (passed !== null) return <SeminarForm initial={passed} detail={null} draft={draft} initialBranchId={null} />;
  if (detailQuery.data) {
    return (
      <SeminarForm initial={detailQuery.data.seminar} detail={detailQuery.data} draft={draft} initialBranchId={null} />
    );
  }

  const hasFailed = seminarId === null || (detailQuery.isError && !detailQuery.isFetching);
  return (
    <AcademyPageFrame>
      <AcademyPageHeader title={EDIT_TITLE} />
      {hasFailed ? (
        <AcademyErrorRetryView
          message={apiErrorMessage(detailQuery.error, "설명회를 불러오지 못했어요.")}
          onRetry={seminarId === null ? undefined : () => void detailQuery.refetch()}
        />
      ) : (
        <AcademyLoadingView />
      )}
    </AcademyPageFrame>
  );
};

/** 목록이 state.seminar 로 넘긴 설명회. 없거나 다른 설명회의 값이면 null */
function passedSeminar(state: unknown, seminarId: number | null): AcademySeminar | null {
  const value = typeof state === "object" && state !== null && "seminar" in state ? state.seminar : null;
  const passed = parseAcademySeminarState(value);
  return passed !== null && passed.id === seminarId ? passed : null;
}

const ApiAcademySeminarFormPage = () => {
  const params = useParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const seminarId = parseSeminarRouteId(params.seminarId);
  const state: unknown = location.state;
  // 폼이 기준으로 삼는 값이므로 렌더링마다 새 객체가 되지 않게 한다.
  const passed = useMemo(() => passedSeminar(state, seminarId), [state, seminarId]);
  const draft = useMemo(() => parseSeminarFormDraft(state), [state]);

  if (params.seminarId === undefined) {
    const initialBranchId = parseSeminarRouteId(searchParams.get("branchId"));
    return <SeminarForm initial={null} detail={null} draft={null} initialBranchId={initialBranchId} />;
  }
  return <SeminarEditLoader key={params.seminarId} seminarId={seminarId} passed={passed} draft={draft} />;
};

export default ApiAcademySeminarFormPage;
