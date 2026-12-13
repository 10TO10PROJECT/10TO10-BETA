// 앱 `features/explore/presentation/seminar_detail_page.dart` 의 설명회 상세 화면.
// 목록에서 넘어올 때 `navigate(path, { state: { title, dDay } })` 로 제목·D-Day 문구를 넘기면
// 상세 응답에 값이 없을 때 대신 쓴다(없어도 동작한다).
import { useQuery } from "@tanstack/react-query";
import { Image as ImageIcon } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { z } from "zod";
import AppBottomBar from "@/components/app/AppBottomBar";
import AppHeader from "@/components/app/AppHeader";
import mainLogo from "@/assets/app/common/mainlogo.png";
import { apiErrorMessage } from "@/lib/api/client";
import { getSeminarDetail, seminarDetailQueryKey, type SeminarDetail } from "@/lib/api/seminar";
import { seminarDDayLabel } from "@/lib/researchFeed/format";
import { cn } from "@/lib/utils";
import { formatSeminarDateWithYear } from "./format";
import { ErrorRetryView, ImageOrPlaceholder, LabelValueRow, LoadingView, PageFrame, parseRouteId } from "./parts";

const DEFAULT_HEADER_TITLE = "설명회";
const LOAD_ERROR_MESSAGE = "설명회 정보를 불러오지 못했어요.";
const URGENT_DDAY_MAX = 2;
const INVALID_SEMINAR_ID = -1;

const fallbackStateSchema = z.object({
  title: z.string().optional().catch(undefined),
  dDay: z.string().optional().catch(undefined),
});

interface FallbackState {
  title: string;
  dDay: string;
}

function readFallbackState(state: unknown): FallbackState {
  const parsed = fallbackStateSchema.safeParse(state);
  return { title: parsed.success ? (parsed.data.title ?? "") : "", dDay: parsed.success ? (parsed.data.dDay ?? "") : "" };
}

interface SeminarTagProps {
  label: string;
  className: string;
}

/** 앱 SeminarTag: radius 4 의 작은 태그(12px Medium). */
const SeminarTag = ({ label, className }: SeminarTagProps) => (
  <span className={cn("inline-flex items-center rounded px-2 py-0.5 text-body-sm font-medium", className)}>{label}</span>
);

const PartnerBadge = ({ label, explanation }: { label: string; explanation: string }) => (
  <span
    title={explanation}
    className="inline-flex h-5 items-center gap-[3px] rounded border border-app-green2 bg-app-mint px-1 text-body-md text-app-gray-800"
  >
    <img src={mainLogo} alt="" className="h-3 w-3" />
    {label}
  </span>
);

const thumbnailFallback = (
  <div className="flex h-full w-full items-center justify-center bg-app-gray-200">
    <ImageIcon className="h-12 w-12 text-app-gray-400" strokeWidth={1.5} />
  </div>
);

const OrganizationRow = ({ name, logoUrl }: { name: string; logoUrl: string | null }) => (
  <div className="mt-2 flex items-center gap-1">
    <div className="h-4 w-4 shrink-0 overflow-hidden rounded-lg">
      <ImageOrPlaceholder
        url={logoUrl}
        placeholder={logoUrl ? null : <div className="h-4 w-4 rounded-full bg-app-gray-200" />}
      />
    </div>
    <span className="min-w-0 flex-1 truncate text-body-md text-app-gray-700">{name}</span>
  </div>
);

const DetailRow = ({ label, value }: { label: string; value: string }) => (
  <LabelValueRow label={label} value={value} labelWidthClass="w-10" valueColorClass="text-app-gray-800" />
);

const SummarySection = ({ detail, title, dDayLabel }: { detail: SeminarDetail; title: string; dDayLabel: string }) => {
  const organizationName = detail.organizationName ?? "";
  const subjectLabel = detail.subjectLabel ?? "";
  const isUrgent = detail.dDay !== null && detail.dDay >= 0 && detail.dDay <= URGENT_DDAY_MAX;
  const dateText = formatSeminarDateWithYear(detail.scheduledAt);
  const capacityText =
    detail.capacity !== null && detail.applicantCount !== null ? `${detail.applicantCount}/${detail.capacity}명` : "";
  const rows = [
    { label: "날짜", value: dateText },
    { label: "대상", value: detail.targetDescription ?? "" },
    { label: "장소", value: detail.location ?? "" },
    { label: "인원", value: capacityText },
  ].filter((row) => row.value.length > 0);

  return (
    <div className="px-5 pb-7 pt-4">
      <div className="flex flex-wrap gap-1">
        {detail.badgeLabel !== null && (
          <PartnerBadge label={detail.badgeLabel} explanation={detail.badgeExplanation ?? ""} />
        )}
        {dDayLabel && (
          <SeminarTag label={dDayLabel} className={cn("text-white", isUrgent ? "bg-app-error-strong" : "bg-app-blue")} />
        )}
        {subjectLabel && <SeminarTag label={subjectLabel} className="bg-app-gray-50 text-app-gray-800" />}
      </div>
      <h1 className="mt-2 text-headline font-bold text-app-text">{title}</h1>
      {organizationName && <OrganizationRow name={organizationName} logoUrl={detail.organizationLogoUrl || null} />}
      <div className="mt-6 space-y-2">
        {rows.map((row) => (
          <DetailRow key={row.label} label={row.label} value={row.value} />
        ))}
      </div>
    </div>
  );
};

const GuideSection = ({ detail }: { detail: SeminarDetail }) => {
  const description = detail.description ?? "";
  const benefitTexts = detail.benefits
    .map((benefit) => benefit.title ?? benefit.description ?? "")
    .filter((text) => text.length > 0);
  if (!description && detail.benefits.length === 0) return null;

  return (
    <div className="p-5">
      <h2 className="text-headline font-bold text-app-text">설명회 안내</h2>
      {description && (
        <p className="mt-3 whitespace-pre-line text-[14px] leading-[1.5] text-app-gray-900">{description}</p>
      )}
      {detail.benefits.length > 0 && (
        <>
          <p className="mt-4 flex items-center gap-1">
            <span className="text-body-md">🌿</span>
            <span className="text-body-sm font-semibold text-app-gray-900">제공 자료</span>
          </p>
          <ul className="mt-2.5">
            {benefitTexts.map((text, index) => (
              <li key={index} className="flex items-start pb-1.5 text-[14px] leading-[1.5] text-app-gray-900">
                <span className="whitespace-pre">- </span>
                <span className="min-w-0 flex-1">{text}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

function applyButtonLabel(detail: SeminarDetail): string {
  if (detail.isApplied) return "신청 완료";
  return detail.canApply ? "설명회 신청하기" : "신청할 수 없어요";
}

const ApiSeminarDetailPage = () => {
  const navigate = useNavigate();
  const fallback = readFallbackState(useLocation().state);
  const seminarId = parseRouteId(useParams().id);
  const detailQuery = useQuery({
    queryKey: seminarDetailQueryKey(seminarId ?? INVALID_SEMINAR_ID),
    queryFn: () => getSeminarDetail(seminarId ?? INVALID_SEMINAR_ID),
    enabled: seminarId !== null,
  });

  if (seminarId === null || detailQuery.isError) {
    return (
      <PageFrame>
        <AppHeader title={DEFAULT_HEADER_TITLE} />
        <ErrorRetryView message={apiErrorMessage(detailQuery.error, LOAD_ERROR_MESSAGE)} />
      </PageFrame>
    );
  }
  if (detailQuery.isPending) {
    return (
      <PageFrame>
        <AppHeader title={DEFAULT_HEADER_TITLE} />
        <LoadingView />
      </PageFrame>
    );
  }

  const detail = detailQuery.data;
  const title = detail.title || fallback.title;
  const dDayLabel = seminarDDayLabel(detail.dDay) || fallback.dDay;
  const canOpenApply = !detail.isApplied && detail.canApply;

  return (
    <PageFrame className="pb-28">
      <AppHeader title={detail.organizationName || DEFAULT_HEADER_TITLE} />
      <div className="aspect-[375/176] w-full">
        <ImageOrPlaceholder url={detail.thumbnailUrl} placeholder={thumbnailFallback} />
      </div>
      <SummarySection detail={detail} title={title} dDayLabel={dDayLabel} />
      <div className="h-px bg-app-gray-100" />
      <GuideSection detail={detail} />
      <AppBottomBar className="pt-4 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        <button
          type="button"
          disabled={!canOpenApply}
          onClick={() => navigate(`/p/seminar/${seminarId}/apply`, { state: { seminarTitle: title } })}
          className="h-14 w-full rounded-lg bg-app-main text-[20px] font-bold text-white disabled:bg-app-gray-300"
        >
          {applyButtonLabel(detail)}
        </button>
      </AppBottomBar>
    </PageFrame>
  );
};

export default ApiSeminarDetailPage;
