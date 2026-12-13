// 앱 seminar/academy_survey_form_page.dart (+ widgets/seminar_list_editor.dart 의 나가기 확인·저장·화면 틀)
// 신청자 설문 편집 화면 (Figma: 05 · ACA-SM · 설문 폼 빌더) — /admin/seminars/:seminarId/survey
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  academySeminarKeys,
  fetchAcademySeminarForm,
  saveAcademySeminarForm,
  type AcademySeminarForm,
  type AcademySeminarFormField,
} from "@/lib/api/academySeminar";
import { apiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import {
  ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  AcademyAsync,
  AcademyDashedButton,
  AcademyErrorRetryView,
  AcademyFormSection,
  AcademyPageFrame,
  AcademyPageHeader,
  AcademyPalette,
  AcademySaveBar,
  AppColors,
  useAcademyOverlays,
} from "@/pages/api/academy/shared";
import { parseSeminarRouteId } from "./listModel";
import { SURVEY_MAX_QUESTIONS, surveySignature, type SurveyDraft } from "./surveyModel";
import { SurveyFixedItem, SurveyQuestionList } from "./surveyParts";
import { SurveyQuestionSheet } from "./surveyQuestionSheet";

const PAGE_TITLE = "신청자 설문";
const LOAD_ERROR_MESSAGE = "설문을 불러오지 못했어요.";
const SAVE_SUCCESS_MESSAGE = "설문을 저장했어요";
const SAVE_FAILURE_MESSAGE = "설문을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.";
const INVALID_SEMINAR_MESSAGE = "설명회를 찾을 수 없어요.";
const MAX_QUESTION_NOTICE = `커스텀 항목은 최대 ${SURVEY_MAX_QUESTIONS}개까지 추가할 수 있어요`;

/** 편집 시트 상태. editingKey 가 null 이면 새 항목 */
interface SheetState {
  editingKey: string | null;
}

const SurveyEditor = ({ seminarId }: { seminarId: number }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { overlays, showAcademyDiscardConfirm } = useAcademyOverlays();
  /** 편집 중인 커스텀 항목. 폼을 받기 전에는 null */
  const [drafts, setDrafts] = useState<SurveyDraft[] | null>(null);
  /** 받은 커스텀 항목의 서명. 바뀐 것이 있는지 비교한다. */
  const [loadedSignature, setLoadedSignature] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const nextKeyRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const formQuery = useQuery({
    queryKey: academySeminarKeys.form(seminarId),
    queryFn: () => fetchAcademySeminarForm(seminarId),
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });

  const toDraft = (field: AcademySeminarFormField): SurveyDraft => {
    nextKeyRef.current += 1;
    return { key: `question-${nextKeyRef.current}`, field };
  };

  // 처음 받은 커스텀 항목으로 편집을 시작한다.
  const loadedForm = formQuery.data;
  useEffect(() => {
    if (!loadedForm || drafts !== null) return;
    setDrafts(loadedForm.customFields.map(toDraft));
    setLoadedSignature(surveySignature(loadedForm.customFields));
    // 처음 받았을 때만 채운다(이후 다시 조회한 값으로 편집 내용을 덮지 않는다).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedForm]);

  const fields = drafts?.map((draft) => draft.field) ?? null;
  const isDirty = fields !== null && surveySignature(fields) !== loadedSignature;

  /** 바뀐 것이 있으면 버릴지 물은 뒤 닫는다. */
  const confirmLeave = async () => {
    if (isSaving) return;
    if (isDirty && !(await showAcademyDiscardConfirm())) return;
    if (mountedRef.current) navigate(-1);
  };

  /** 저장한 뒤 안내를 띄우고 닫는다. 바뀐 것이 없으면 요청 없이 닫는다. */
  const save = async () => {
    if (isSaving || fields === null) return;
    if (!isDirty) {
      navigate(-1);
      return;
    }
    setIsSaving(true);
    try {
      await saveAcademySeminarForm(seminarId, fields);
      void queryClient.invalidateQueries({ queryKey: academySeminarKeys.form(seminarId) });
      if (!mountedRef.current) return;
      toast(SAVE_SUCCESS_MESSAGE);
      setIsSaving(false);
      navigate(-1);
    } catch (error: unknown) {
      if (!mountedRef.current) return;
      toast(apiErrorMessage(error, SAVE_FAILURE_MESSAGE));
      setIsSaving(false);
    }
  };

  const openAddSheet = () => {
    if ((drafts?.length ?? 0) >= SURVEY_MAX_QUESTIONS) {
      toast(MAX_QUESTION_NOTICE);
      return;
    }
    setSheet({ editingKey: null });
  };

  const closeSheet = (question: AcademySeminarFormField | null) => {
    const editingKey = sheet?.editingKey ?? null;
    setSheet(null);
    if (question === null || drafts === null) return;
    if (editingKey !== null) {
      setDrafts(drafts.map((draft) => (draft.key === editingKey ? { ...draft, field: question } : draft)));
      return;
    }
    if (drafts.length < SURVEY_MAX_QUESTIONS) setDrafts([...drafts, toDraft(question)]);
  };

  const renderBody = (form: AcademySeminarForm) => {
    const questions = drafts ?? [];
    return (
      // 저장 중에는 입력을 막는다.
      <div className={cn("flex flex-col items-stretch px-5 pb-6 pt-5", isSaving && "pointer-events-none")}>
        {form.fixedFields.length > 0 && (
          <div className="mb-7">
            <AcademyFormSection title="기본 항목 (편집 불가)">
              <div className="flex flex-col gap-2">
                {form.fixedFields.map((field, index) => (
                  // 기본 항목은 서버가 준 순서 그대로이고 바뀌지 않는다.
                  <SurveyFixedItem key={`${index}-${field.question}`} field={field} />
                ))}
              </div>
            </AcademyFormSection>
          </div>
        )}
        <AcademyFormSection title={`커스텀 항목 (${questions.length}/${SURVEY_MAX_QUESTIONS})`}>
          <SurveyQuestionList
            drafts={questions}
            onReorder={setDrafts}
            onEdit={(key) => setSheet({ editingKey: key })}
            onDelete={(key) => setDrafts(questions.filter((draft) => draft.key !== key))}
          />
          <div className={questions.length > 0 ? "mt-2.5" : undefined}>
            <AcademyDashedButton
              label="설문 추가"
              borderColor={AppColors.gray100}
              dashLength={2}
              gapLength={2}
              foreground={AcademyPalette.accent}
              onTap={openAddSheet}
            />
          </div>
        </AcademyFormSection>
      </div>
    );
  };

  const editingField = drafts?.find((draft) => draft.key === sheet?.editingKey)?.field ?? null;

  return (
    <AcademyPageFrame>
      <AcademyPageHeader title={PAGE_TITLE} backEnabled={!isSaving} onBack={() => void confirmLeave()} />
      <AcademyAsync
        query={formQuery}
        error={(error) => (
          <AcademyErrorRetryView
            message={apiErrorMessage(error, LOAD_ERROR_MESSAGE)}
            onRetry={() => void formQuery.refetch()}
          />
        )}
      >
        {renderBody}
      </AcademyAsync>
      <AcademySaveBar label="저장하기" enabled={drafts !== null && !isSaving} onTap={() => void save()} />
      <SurveyQuestionSheet open={sheet !== null} question={editingField} onClose={closeSheet} />
      {overlays}
    </AcademyPageFrame>
  );
};

const ApiAcademySurveyFormPage = () => {
  const seminarId = parseSeminarRouteId(useParams().seminarId);
  if (seminarId === null) {
    return (
      <AcademyPageFrame>
        <AcademyPageHeader title={PAGE_TITLE} />
        <AcademyErrorRetryView message={INVALID_SEMINAR_MESSAGE} />
      </AcademyPageFrame>
    );
  }
  return <SurveyEditor key={seminarId} seminarId={seminarId} />;
};

export default ApiAcademySurveyFormPage;
