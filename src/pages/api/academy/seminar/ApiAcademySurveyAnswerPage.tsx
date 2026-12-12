// 앱 seminar/academy_survey_answer_page.dart: 설문 응답 보기 화면 (Figma: 06D · ACA-SM · 설문 응답 보기)
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import { apiErrorMessage } from "@/lib/api/client";
import {
  fetchAcademySeminarApplication,
  fetchAcademySeminarApplications,
  type AcademySeminarAnswer,
  type AcademySeminarApplication,
} from "@/lib/api/academySeminarApplicants";
import {
  ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  AcademyAsync,
  AcademyErrorRetryView,
  AcademyPageFrame,
  AcademyPageHeader,
  AcademyPalette,
  acaText,
} from "@/pages/api/academy/shared";
import { AnswerBlock, AnswerSection, AnswerValue, PlainValue } from "./applicantAnswerParts";
import {
  ApplicantSummaryRow,
  applicantGradeLabel,
  applicantKeys,
  readStateText,
  seminarDisplayTitle,
  useSeminarRouteIds,
} from "./applicantParts";

const INVALID_APPLICATION_MESSAGE = "신청 정보를 찾을 수 없어요.";

interface SeminarHeading {
  seminarTitle: string;
  /** 신청자 관리 화면의 `신청 N명 · 정원 N명` */
  countLabel: string;
}

/**
 * 화면 상단의 설명회 제목·인원 문구. 앱처럼 신청자 관리 화면이 넘겨준 값을 쓰고,
 * 새로고침 등으로 값이 없으면 신청자 목록을 다시 읽어 같은 문구를 만든다(받기 전에는 빈 문구).
 */
function useSeminarHeading(seminarId: number | null): SeminarHeading {
  const location = useLocation();
  const seminarTitle = readStateText(location.state, "seminarTitle");
  const countLabel = readStateText(location.state, "countLabel");
  const hasState = seminarTitle !== null && countLabel !== null;

  const applicationsQuery = useQuery({
    queryKey: applicantKeys.applications(seminarId ?? 0),
    queryFn: () => fetchAcademySeminarApplications(seminarId ?? 0),
    enabled: seminarId !== null && !hasState,
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });

  if (hasState) return { seminarTitle, countLabel };
  const data = applicationsQuery.data;
  if (!data) return { seminarTitle: "", countLabel: "" };
  return {
    seminarTitle: data.seminarTitle,
    countLabel: `신청 ${data.applications.length}명 · 정원 ${data.capacity}명`,
  };
}

const TopSection = ({ heading, application }: { heading: SeminarHeading; application: AcademySeminarApplication }) => (
  <div className="flex w-full flex-col items-stretch bg-white px-5 pb-5 pt-4">
    <span style={acaText(18, 600, AcademyPalette.text)}>{seminarDisplayTitle(heading.seminarTitle)}</span>
    <span className="mb-4 mt-0.5" style={acaText(14, 400, AcademyPalette.text)}>
      {heading.countLabel}
    </span>
    <ApplicantSummaryRow application={application} />
  </div>
);

/** 기본 항목(신청서 고정 항목) 응답 */
const BasicSection = ({ application }: { application: AcademySeminarApplication }) => (
  <AnswerSection>
    <AnswerBlock question="학생 이름">
      <PlainValue value={application.studentName} />
    </AnswerBlock>
    <AnswerBlock question="자녀 학년">
      <PlainValue value={applicantGradeLabel(application.studentGrade)} />
    </AnswerBlock>
    <AnswerBlock question="신청자 연락처">
      <PlainValue value={application.guardianPhone} />
    </AnswerBlock>
    <AnswerBlock question="참석 인원">
      <PlainValue value={`${application.attendeeCount}명`} />
    </AnswerBlock>
  </AnswerSection>
);

/** 커스텀 항목 응답. 이미 `displayOrder` 순으로 정렬되어 있다. */
const CustomSection = ({ answers }: { answers: readonly AcademySeminarAnswer[] }) => {
  if (answers.length === 0) {
    return (
      <div className="flex justify-center py-10">
        <span style={acaText(14, 400, AcademyPalette.textMuted)}>추가 설문 응답이 없어요</span>
      </div>
    );
  }
  return (
    <AnswerSection>
      {answers.map((answer, index) => (
        // 질문이 비어 있으면 폼에서 지운 항목의 응답이다.
        <AnswerBlock key={index} question={answer.question.length === 0 ? "삭제된 항목" : answer.question}>
          <AnswerValue answer={answer} />
        </AnswerBlock>
      ))}
    </AnswerSection>
  );
};

const ApiAcademySurveyAnswerPage = () => {
  const { seminarId, applicationId } = useSeminarRouteIds();
  const heading = useSeminarHeading(seminarId);
  const hasIds = seminarId !== null && applicationId !== null;

  const detailQuery = useQuery({
    queryKey: applicantKeys.application(seminarId ?? 0, applicationId ?? 0),
    queryFn: () => fetchAcademySeminarApplication(seminarId ?? 0, applicationId ?? 0),
    enabled: hasIds,
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });

  return (
    <AcademyPageFrame>
      <AcademyPageHeader title="설문 응답" />
      {!hasIds ? (
        <AcademyErrorRetryView message={INVALID_APPLICATION_MESSAGE} />
      ) : (
        <AcademyAsync
          query={detailQuery}
          error={(error) => (
            <AcademyErrorRetryView
              message={apiErrorMessage(error, "설문 응답을 불러오지 못했어요.")}
              onRetry={() => void detailQuery.refetch()}
            />
          )}
        >
          {(detail) => (
            <div className="flex flex-col items-stretch pb-6">
              <TopSection heading={heading} application={detail.application} />
              <div className="h-2 bg-app-gray-50" />
              <BasicSection application={detail.application} />
              <div className="h-2 bg-app-gray-50" />
              <CustomSection answers={detail.answers} />
            </div>
          )}
        </AcademyAsync>
      )}
    </AcademyPageFrame>
  );
};

export default ApiAcademySurveyAnswerPage;
