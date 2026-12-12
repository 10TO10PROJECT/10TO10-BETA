// 외부·카탈로그 설명회 상세의 본문.
import { useState } from "react";
import ResearchChip from "@/components/app/home/ResearchChip";
import { isExternalAvailable, type ResearchAudienceInfo, type SeminarDetail } from "@/lib/api/research";
import { formatSeminarDate, seminarDDay, seminarDDayLabel } from "@/lib/researchFeed/format";
import brandLogo from "@/assets/app/common/mainlogo.png";
import { Expansion, gradeLabel, ResearchAudience, ResearchSources } from "./parts";

const SUBJECT_LABELS: Record<string, string> = {
  KOREAN: "국어",
  MATH: "수학",
  ENGLISH: "영어",
  SCIENCE: "과학",
  CODING: "코딩",
  ETC: "기타",
};
const RESEARCH_IMPORT = "RESEARCH_IMPORT";

/** 상세용 "2026년 7월 1일 오후 2시". 일정이 없거나 읽을 수 없으면 빈 문자열. */
function formatSeminarDateWithYear(scheduledAt: string | null): string {
  const dayAndTime = formatSeminarDate(scheduledAt);
  if (!scheduledAt || !dayAndTime) return "";
  return `${new Date(scheduledAt).getFullYear()}년 ${dayAndTime}`;
}

function audienceText(audience: ResearchAudienceInfo): string {
  const current = audience.currentGrades.map(gradeLabel).join(", ");
  const preparatory = audience.preparatoryGrades.map((grade) => `예비 ${gradeLabel(grade)}`).join(", ");
  return [current, preparatory].filter((part) => part.length > 0).join(" · ") || "대상 미확인";
}

const BannerImage = ({ url }: { url: string | null }) => {
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex h-44 w-full items-center justify-center bg-app-gray-50">
      {url && !failed ? (
        <img src={url} alt="" className="h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <img src={brandLogo} alt="" className="h-[34px] w-[34px] object-contain" />
      )}
    </div>
  );
};

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-start pb-3 text-body-md">
    <span className="w-10 shrink-0 text-app-gray-600">{label}</span>
    <span className="min-w-0 flex-1 break-words text-app-text">{value}</span>
  </div>
);

const SeminarChips = ({ seminar }: { seminar: SeminarDetail }) => {
  const scheduledAt = seminar.scheduledAt ?? null;
  const dDay = seminarDDay(scheduledAt);
  return (
    <div className="flex flex-wrap gap-x-1.5 gap-y-1">
      {seminar.organizer.badgeLabel && (
        <span title={seminar.organizer.badgeExplanation}>
          <ResearchChip tone="mint" tall>
            {seminar.organizer.badgeLabel}
          </ResearchChip>
        </span>
      )}
      {dDay !== null && (
        <ResearchChip tone="blue" tall>
          {seminarDDayLabel(dDay)}
        </ResearchChip>
      )}
      {seminar.subject && <ResearchChip tall>{SUBJECT_LABELS[seminar.subject] ?? seminar.subject}</ResearchChip>}
    </div>
  );
};

const SeminarSummary = ({ seminar }: { seminar: SeminarDetail }) => {
  const scheduledAt = seminar.scheduledAt ?? null;
  return (
    <div className="p-5">
      <SeminarChips seminar={seminar} />
      <h1 className="mt-3.5 break-words text-headline font-bold tracking-normal text-app-text">{seminar.title}</h1>
      <div className="mt-2.5 flex items-center">
        <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-app-mint">
          <img src={brandLogo} alt="" className="w-[15px] object-contain" />
        </span>
        <span className="ml-1.5 min-w-0 flex-1 text-body-md text-app-gray-600">{seminar.organizer.displayName}</span>
      </div>
      <div className="mt-7">
        <InfoRow label="날짜" value={formatSeminarDateWithYear(scheduledAt) || "일정 미확인"} />
        <InfoRow label="대상" value={audienceText(seminar.audience)} />
        <InfoRow label="장소" value={seminar.location.displayText || "장소 미확인"} />
        <InfoRow label="인원" value={seminar.capacity === null ? "정원 미확인" : `정원 ${seminar.capacity}명`} />
      </div>
    </div>
  );
};

const SeminarBody = ({ seminar }: { seminar: SeminarDetail }) => (
  <>
    <BannerImage url={seminar.thumbnailUrl ?? null} />
    <SeminarSummary seminar={seminar} />
    <div className="my-2 h-px bg-app-gray-100" />
    <div className="p-5">
      <h2 className="text-headline font-semibold text-app-text">설명회 안내</h2>
      <p className="mt-4 whitespace-pre-line break-words text-[14px] leading-[1.65] text-app-gray-600">
        {seminar.summary}
      </p>
      <p className="mt-4 text-body-sm text-app-gray-500">
        {seminar.contentOrigin === RESEARCH_IMPORT
          ? "공개 자료를 바탕으로 정리한 정보예요."
          : "학원이 직접 게시한 정보예요."}
      </p>
      {!isExternalAvailable(seminar) && (
        <p className="text-body-sm text-app-text">
          {seminar.application.label || "신청 링크를 확인할 수 없거나 접수가 마감되었어요."}
        </p>
      )}
      <div className="mt-6">
        <ResearchSources sources={seminar.sources} evidence={seminar.evidence} />
      </div>
      <Expansion title="학년·학년도 적용 정보">
        <ResearchAudience audience={seminar.audience} />
      </Expansion>
    </div>
  </>
);

export default SeminarBody;
