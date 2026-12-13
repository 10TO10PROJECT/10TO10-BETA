// 앱 seminar/academy_benefit_template_page.dart + widgets/seminar_list_editor.dart: 참석자 혜택 화면 (Figma: 10 · ACA-SM · 참석자 혜택)
// 시안의 쿠폰 필드(사용 채널·사용 안내 등) 대신 API 필드(배지·유효 일수·최대 발급 수·사용 조건)를 쓴다.
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api/client";
import {
  benefitToJson,
  fetchAcademySeminarBenefits,
  fetchAcademySeminarSummary,
  saveAcademySeminarBenefits,
  type AcademySeminarBenefit,
} from "@/lib/api/academySeminarApplicants";
import { cn } from "@/lib/utils";
import {
  ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  AcademyAsync,
  AcademyDashedButton,
  AcademyErrorRetryView,
  AcademyPageFrame,
  AcademyPageHeader,
  AcademyPalette,
  AcademySaveBar,
  AppColors,
  acaText,
  useAcademyOverlays,
} from "@/pages/api/academy/shared";
import { applicantKeys, readStateText, seminarDisplayTitle, useSeminarRouteIds } from "./applicantParts";
import { BenefitCard } from "./benefitCard";
import { BenefitDialog, type BenefitDialogResult } from "./benefitDialog";

/** 혜택 최대 개수 (API 제한) */
const MAX_BENEFITS = 5;
const INVALID_SEMINAR_MESSAGE = "설명회를 찾을 수 없어요.";

/** 혜택 id·순서·내용을 담은 비교용 문자열 */
function signatureOf(benefits: readonly AcademySeminarBenefit[]): string {
  return JSON.stringify(benefits.map((benefit) => ({ id: benefit.id, ...benefitToJson(benefit) })));
}

interface BenefitEditing {
  /** 편집 중인 혜택 */
  benefits: readonly AcademySeminarBenefit[];
  /** 받은 혜택의 서명. 바뀐 것이 있는지 비교한다. */
  loadedSignature: string;
}

/** 다이얼로그 대상. index 가 null 이면 새로 추가한다. */
interface DialogTarget {
  index: number | null;
}

/** 다이얼로그 결과를 목록에 반영한 새 목록을 돌려준다. */
function applyDialogResult(
  benefits: readonly AcademySeminarBenefit[],
  index: number | null,
  edited: AcademySeminarBenefit | null,
): readonly AcademySeminarBenefit[] {
  if (index === null) {
    return edited !== null && benefits.length < MAX_BENEFITS ? [...benefits, edited] : benefits;
  }
  if (edited === null) return benefits.filter((_, position) => position !== index);
  return benefits.map((benefit, position) => (position === index ? edited : benefit));
}

interface BenefitBodyProps {
  seminarTitle: string;
  benefits: readonly AcademySeminarBenefit[];
  onOpenDialog: (target: DialogTarget) => void;
}

const BenefitBody = ({ seminarTitle, benefits, onOpenDialog }: BenefitBodyProps) => (
  <div className="flex flex-col items-stretch px-5 pb-6 pt-5">
    <span className="mb-4" style={acaText(18, 600, AcademyPalette.text)}>
      {seminarDisplayTitle(seminarTitle)}
    </span>
    <div className="flex flex-col items-stretch gap-3">
      {benefits.map((benefit, index) => (
        <BenefitCard key={`${index}-${benefit.id ?? "new"}`} benefit={benefit} onTap={() => onOpenDialog({ index })} />
      ))}
      <AcademyDashedButton
        label="혜택 추가"
        borderColor={AppColors.gray100}
        dashLength={2}
        gapLength={2}
        foreground={AcademyPalette.accent}
        onTap={
          benefits.length < MAX_BENEFITS
            ? () => onOpenDialog({ index: null })
            : () => toast(`혜택은 최대 ${MAX_BENEFITS}개까지 추가할 수 있어요`)
        }
      />
    </div>
    <span className="mt-4" style={acaText(12, 400, AcademyPalette.textMuted)}>
      학부모 1명 당 등록된 혜택 1장씩 받게 됩니다
    </span>
  </div>
);

/** 설명회 제목. 앱처럼 목록 화면이 넘겨준 값을 쓰고, 없으면 id 로 다시 읽는다(받기 전에는 빈 문구). */
function useSeminarTitle(seminarId: number | null): string {
  const location = useLocation();
  const passedTitle = readStateText(location.state, "seminarTitle");
  const summaryQuery = useQuery({
    queryKey: applicantKeys.summary(seminarId ?? 0),
    queryFn: () => fetchAcademySeminarSummary(seminarId ?? 0),
    enabled: seminarId !== null && passedTitle === null,
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });
  return passedTitle ?? summaryQuery.data?.title ?? "";
}

const ApiAcademyBenefitTemplatePage = () => {
  const { seminarId } = useSeminarRouteIds();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { overlays, showAcademyDiscardConfirm } = useAcademyOverlays();
  const seminarTitle = useSeminarTitle(seminarId);
  const [editing, setEditing] = useState<BenefitEditing | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [dialogTarget, setDialogTarget] = useState<DialogTarget | null>(null);

  const benefitsQuery = useQuery({
    queryKey: applicantKeys.benefits(seminarId ?? 0),
    queryFn: () => fetchAcademySeminarBenefits(seminarId ?? 0),
    enabled: seminarId !== null,
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });

  // 처음 받은 혜택으로 편집을 시작한다.
  const loaded = benefitsQuery.data;
  if (loaded !== undefined && editing === null) {
    setEditing({ benefits: loaded, loadedSignature: signatureOf(loaded) });
  }

  const isDirty = editing !== null && signatureOf(editing.benefits) !== editing.loadedSignature;

  /** 바뀐 것이 있으면 버릴지 물은 뒤 닫는다. */
  const confirmLeave = async () => {
    if (isSaving) return;
    if (isDirty && !(await showAcademyDiscardConfirm())) return;
    navigate(-1);
  };

  /** 저장한 뒤 안내를 띄우고 닫는다. 바뀐 것이 없으면 요청 없이 닫는다. */
  const save = async () => {
    if (isSaving || editing === null || seminarId === null) return;
    if (!isDirty) {
      navigate(-1);
      return;
    }
    setIsSaving(true);
    try {
      await saveAcademySeminarBenefits(seminarId, editing.benefits);
      void queryClient.invalidateQueries({ queryKey: applicantKeys.benefits(seminarId) });
      // 목록의 혜택 수가 바뀌므로 설명회 목록 전체(모든 지점 키)를 무효화한다.
      void queryClient.invalidateQueries({ queryKey: applicantKeys.seminarLists });
      toast("참석자 혜택을 저장했어요");
      setIsSaving(false);
      navigate(-1);
    } catch (error) {
      toast(apiErrorMessage(error, "참석자 혜택을 저장하지 못했어요. 잠시 후 다시 시도해 주세요."));
      setIsSaving(false);
    }
  };

  const closeDialog = (result: BenefitDialogResult | null) => {
    const target = dialogTarget;
    setDialogTarget(null);
    if (result === null || target === null) return;
    setEditing((current) =>
      current === null
        ? current
        : { ...current, benefits: applyDialogResult(current.benefits, target.index, result.benefit) },
    );
  };

  const dialogIndex = dialogTarget?.index ?? null;

  return (
    <AcademyPageFrame>
      <AcademyPageHeader title="참석자 혜택" backEnabled={!isSaving} onBack={() => void confirmLeave()} />
      {seminarId === null ? (
        <AcademyErrorRetryView message={INVALID_SEMINAR_MESSAGE} />
      ) : (
        <AcademyAsync
          query={benefitsQuery}
          error={(error) => (
            <AcademyErrorRetryView
              message={apiErrorMessage(error, "참석자 혜택을 불러오지 못했어요.")}
              onRetry={() => void benefitsQuery.refetch()}
            />
          )}
        >
          {() => (
            // 저장 중에는 입력을 막는다.
            <div className={cn(isSaving && "pointer-events-none")}>
              <BenefitBody seminarTitle={seminarTitle} benefits={editing?.benefits ?? []} onOpenDialog={setDialogTarget} />
            </div>
          )}
        </AcademyAsync>
      )}
      <AcademySaveBar label="저장하기" enabled={editing !== null && !isSaving} onTap={() => void save()} />
      <BenefitDialog
        open={dialogTarget !== null}
        initial={dialogIndex === null ? null : (editing?.benefits[dialogIndex] ?? null)}
        onClose={closeDialog}
      />
      {overlays}
    </AcademyPageFrame>
  );
};

export default ApiAcademyBenefitTemplatePage;
