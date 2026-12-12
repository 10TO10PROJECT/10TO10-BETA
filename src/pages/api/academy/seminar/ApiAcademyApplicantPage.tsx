// 앱 seminar/academy_applicant_page.dart: 설명회 신청자 관리 화면 (Figma: 04 · ACA-SM · 신청자 관리)
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api/client";
import {
  confirmAcademySeminarApplication,
  fetchAcademySeminarApplications,
  isApplicationConfirmed,
  isApplicationPending,
  type AcademySeminarApplication,
  type AcademySeminarApplications,
} from "@/lib/api/academySeminarApplicants";
import { exportAcademySeminarApplications } from "@/lib/api/academySeminarApplicantsExport";
import { logError } from "@/lib/errorLogger";
import {
  ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  AcademyAsync,
  AcademyErrorRetryView,
  AcademyPageFrame,
  AcademyPageHeader,
  AcademyPalette,
  AcademyStatusPill,
  AppColors,
  acaText,
  useRunListAction,
} from "@/pages/api/academy/shared";
import { downloadBlob } from "./applicantFileDownload";
import {
  ApplicantEmptyMessage,
  ApplicantSummaryRow,
  applicantKeys,
  readStateText,
  seminarDisplayTitle,
  useSeminarRouteIds,
} from "./applicantParts";

const STATUS_BADGE_MAX_WIDTH_PX = 80;
const INVALID_SEMINAR_MESSAGE = "설명회를 찾을 수 없어요.";

/** 대기·확정 외 상태의 배지 문구. 모르는 코드는 그대로 보인다. */
function otherStatusLabel(status: string): string {
  return status === "CANCELLED" ? "취소" : status;
}

interface StatusBadgeProps {
  label: string;
  background: string;
  foreground: string;
}

// 모르는 상태 코드가 길어도 행이 넘치지 않도록 폭을 제한한다.
const StatusBadge = ({ label, background, foreground }: StatusBadgeProps) => (
  <AcademyStatusPill
    label={label}
    background={background}
    textStyle={acaText(11, 600, foreground)}
    maxWidth={STATUS_BADGE_MAX_WIDTH_PX}
  />
);

interface ApplicantStatusProps {
  application: AcademySeminarApplication;
  isProcessing: boolean;
  onConfirm: () => void;
}

/** 확정이면 민트 배지, 대기면 참석 확정 버튼, 그 외에는 상태를 회색 배지로 보인다. */
const ApplicantStatus = ({ application, isProcessing, onConfirm }: ApplicantStatusProps) => {
  if (isApplicationConfirmed(application)) {
    return <StatusBadge label="참석 확정" background={AppColors.mint} foreground={AppColors.green2} />;
  }
  if (isApplicationPending(application)) {
    return (
      <button
        type="button"
        disabled={isProcessing}
        onClick={onConfirm}
        className="box-border flex h-[34px] shrink-0 items-center justify-center rounded border border-app-gray-300 bg-app-mint px-3 disabled:opacity-40"
      >
        <span style={acaText(12, 600, AppColors.gray800)}>참석 확정</span>
      </button>
    );
  }
  return (
    <StatusBadge
      label={otherStatusLabel(application.status)}
      background={AppColors.gray50}
      foreground={AcademyPalette.textMuted}
    />
  );
};

interface ApplicantRowProps extends ApplicantStatusProps {
  onSurvey: () => void;
}

const ApplicantRow = ({ application, isProcessing, onConfirm, onSurvey }: ApplicantRowProps) => (
  <div className="flex items-center px-5 py-3.5">
    <div className="min-w-0 flex-1">
      <ApplicantSummaryRow application={application} />
    </div>
    <div className="ml-2.5 flex shrink-0">
      <ApplicantStatus application={application} isProcessing={isProcessing} onConfirm={onConfirm} />
    </div>
    <button
      type="button"
      onClick={onSurvey}
      className="ml-1.5 flex h-[34px] shrink-0 items-center justify-center rounded bg-app-gray-50 px-3.5"
    >
      <span style={acaText(12, 500, AppColors.gray800)}>설문 응답</span>
    </button>
  </div>
);

interface ApplicantSummaryProps {
  title: string;
  countLabel: string;
  isExporting: boolean;
  onExport: () => void;
}

const ApplicantSummary = ({ title, countLabel, isExporting, onExport }: ApplicantSummaryProps) => (
  <div className="flex items-end p-5">
    <div className="flex min-w-0 flex-1 flex-col items-start">
      <span style={acaText(18, 600, AcademyPalette.text)}>{title}</span>
      <span className="mt-0.5" style={acaText(14, 400, AcademyPalette.text)}>
        {countLabel}
      </span>
    </div>
    <button
      type="button"
      disabled={isExporting}
      onClick={onExport}
      className="ml-3.5 box-border flex h-7 shrink-0 items-center justify-center rounded-lg border border-app-gray-800 bg-white px-[18px]"
    >
      <span style={acaText(12, 600, AppColors.gray800)}>{isExporting ? "내보내는 중…" : "엑셀로 내보내기"}</span>
    </button>
  </div>
);

interface ApplicantBodyProps {
  seminarId: number;
  data: AcademySeminarApplications;
  /** 응답의 설명회 제목이 비어 있을 때 쓰는 제목 */
  fallbackTitle: string;
}

const ApplicantBody = ({ seminarId, data, fallbackTitle }: ApplicantBodyProps) => {
  const navigate = useNavigate();
  const runListAction = useRunListAction();
  /** 참석 확정 처리 중인 신청 id */
  const [processingIds, setProcessingIds] = useState<ReadonlySet<number>>(new Set());
  /** 신청자 CSV 를 받는 중 */
  const [isExporting, setIsExporting] = useState(false);

  const title = data.seminarTitle.length > 0 ? data.seminarTitle : fallbackTitle;
  /** 화면에 보이는 제목(끝의 괄호 표기를 뗀 것). 내보내기 파일 이름에도 쓴다. */
  const displayTitle = seminarDisplayTitle(title);
  const { applications } = data;
  const countLabel = `신청 ${applications.length}명 · 정원 ${data.capacity}명`;

  const confirm = async (application: AcademySeminarApplication) => {
    if (processingIds.has(application.id)) return;
    setProcessingIds((current) => new Set(current).add(application.id));
    // 새 목록이 올 때까지 버튼을 비활성으로 둔다.
    await runListAction({
      listQueryKey: applicantKeys.applications(seminarId),
      request: () => confirmAcademySeminarApplication(seminarId, application.id),
      successMessage: "참석을 확정했어요",
    });
    setProcessingIds((current) => new Set([...current].filter((id) => id !== application.id)));
  };

  /** 신청자 CSV 를 받아 파일로 내려받는다(앱은 공유 시트). 파일 이름에는 화면에 보이는 제목을 쓴다. */
  const exportApplications = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const exported = await exportAcademySeminarApplications(seminarId, displayTitle);
      downloadBlob(exported.blob, exported.fileName);
    } catch (error) {
      logError("ApiAcademyApplicantPage.export", error);
      toast(apiErrorMessage(error, "신청자 목록을 내보내지 못했어요."));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col items-stretch">
      <ApplicantSummary
        title={displayTitle}
        countLabel={countLabel}
        isExporting={isExporting}
        onExport={() => void exportApplications()}
      />
      <div className="h-2 bg-app-gray-50" />
      {applications.length === 0 ? (
        <ApplicantEmptyMessage message="아직 신청자가 없어요" className="py-[60px]" />
      ) : (
        applications.map((application) => (
          <ApplicantRow
            key={application.id}
            application={application}
            isProcessing={processingIds.has(application.id)}
            onConfirm={() => void confirm(application)}
            onSurvey={() =>
              navigate(`/admin/seminars/${seminarId}/applicants/${application.id}`, {
                state: { seminarTitle: title, countLabel },
              })
            }
          />
        ))
      )}
    </div>
  );
};

const ApiAcademyApplicantPage = () => {
  const { seminarId } = useSeminarRouteIds();
  const location = useLocation();
  const fallbackTitle = readStateText(location.state, "title") ?? "";

  const applicationsQuery = useQuery({
    queryKey: applicantKeys.applications(seminarId ?? 0),
    queryFn: () => fetchAcademySeminarApplications(seminarId ?? 0),
    enabled: seminarId !== null,
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });

  return (
    <AcademyPageFrame>
      <AcademyPageHeader title="신청자 관리" />
      {seminarId === null ? (
        <AcademyErrorRetryView message={INVALID_SEMINAR_MESSAGE} />
      ) : (
        // 첫 로드만 로딩을 보여 주고, 재조회 중·재조회 실패 시에는 기존 목록을 유지한다.
        <AcademyAsync
          query={applicationsQuery}
          error={(error) => (
            <AcademyErrorRetryView
              message={apiErrorMessage(error, "신청자 목록을 불러오지 못했어요.")}
              onRetry={() => void applicationsQuery.refetch()}
            />
          )}
        >
          {(data) => <ApplicantBody seminarId={seminarId} data={data} fallbackTitle={fallbackTitle} />}
        </AcademyAsync>
      )}
    </AcademyPageFrame>
  );
};

export default ApiAcademyApplicantPage;
