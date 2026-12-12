// 리서치 상세 화면(기사·설명회)이 함께 쓰는 부품.
// 앱 research_design.dart 의 ResearchSourceAvatar·ResearchSourceByline, research_details.dart 의 ResearchSources·ResearchAudience.
import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api/client";
import {
  ResearchFormatError,
  sourceIconUrl,
  validatedPublicUrl,
  type ResearchAudienceInfo,
  type ResearchEvidence,
  type ResearchSource,
} from "@/lib/api/research";
import { formatTimeAgo } from "@/lib/researchFeed/format";
import { cn } from "@/lib/utils";
import brandLogo from "@/assets/app/common/mainlogo.png";

/** 앱 ChildGrade 전체 값. 학년 확인 선택지와 대상 학년 표기에 쓴다. */
export const RESEARCH_GRADES: readonly { apiValue: string; label: string }[] = [
  { apiValue: "PRESCHOOL", label: "유아" },
  { apiValue: "ELEM_1", label: "초1" },
  { apiValue: "ELEM_2", label: "초2" },
  { apiValue: "ELEM_3", label: "초3" },
  { apiValue: "ELEM_4", label: "초4" },
  { apiValue: "ELEM_5", label: "초5" },
  { apiValue: "ELEM_6", label: "초6" },
  { apiValue: "MIDDLE_1", label: "중1" },
  { apiValue: "MIDDLE_2", label: "중2" },
  { apiValue: "MIDDLE_3", label: "중3" },
  { apiValue: "HIGH_1", label: "고1" },
  { apiValue: "HIGH_2", label: "고2" },
  { apiValue: "HIGH_3", label: "고3" },
  { apiValue: "N_YEAR", label: "N수" },
  { apiValue: "ADULT", label: "성인" },
  { apiValue: "ETC", label: "그 외" },
];

/** 학년 코드의 화면 표기. 모르는 값은 그대로 보여 준다. */
export const gradeLabel = (apiValue: string): string =>
  RESEARCH_GRADES.find((grade) => grade.apiValue === apiValue)?.label ?? apiValue;

const DEFAULT_ERROR_MESSAGE = "요청을 처리하지 못했어요.";

/** 서버 오류 문구나 검증 실패 문구는 그대로, 그 밖에는 기본 문구를 쓴다. */
export const researchErrorMessage = (error: unknown, fallback: string = DEFAULT_ERROR_MESSAGE): string =>
  error instanceof ApiError || error instanceof ResearchFormatError ? error.message : fallback;

export const showResearchError = (error: unknown): void => {
  toast.error(researchErrorMessage(error));
};

/** 검증을 통과한 공개 주소만 새 창으로 연다. */
export const openPublicUrl = (url: URL): void => {
  window.open(url.toString(), "_blank", "noopener,noreferrer");
};

/** 출처 원문 열기. 주소가 검증을 통과하지 못하면 열지 않고 알린다. */
export const openSource = (rawUrl: string): void => {
  try {
    openPublicUrl(validatedPublicUrl(rawUrl));
  } catch (error) {
    showResearchError(error);
  }
};

export const CenteredSpinner = ({ className }: { className?: string }) => (
  <div className={cn("flex items-center justify-center", className)}>
    <Loader2 className="h-8 w-8 animate-spin text-app-main" />
  </div>
);

/** 앱 TextButton 에 해당하는 글자 버튼 */
export const TextAction = ({
  children,
  onClick,
  disabled,
  className,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={cn("px-3 py-2 text-body-md font-medium text-app-green2 disabled:text-app-gray-300", className)}
  >
    {children}
  </button>
);

const BRAND_LOGO_RATIO = 2 / 3;
const INITIAL_FONT_RATIO = 4 / 9;

interface SourceAvatarProps {
  source: ResearchSource;
  size: number;
  brandFallback: boolean;
}

export const SourceAvatar = ({ source, size, brandFallback }: SourceAvatarProps) => {
  const [failed, setFailed] = useState(false);
  const iconUrl = sourceIconUrl(source);
  const box = { width: size, height: size };
  if (iconUrl && !failed) {
    return (
      <img
        src={iconUrl}
        alt=""
        style={box}
        className="shrink-0 rounded-full object-cover"
        onError={() => setFailed(true)}
      />
    );
  }
  const logoSize = size * BRAND_LOGO_RATIO;
  return (
    <span
      style={{ ...box, fontSize: size * INITIAL_FONT_RATIO }}
      className="flex shrink-0 items-center justify-center rounded-full bg-app-mint font-medium text-app-text"
    >
      {brandFallback ? (
        <img src={brandLogo} alt="" style={{ width: logoSize, height: logoSize }} className="object-contain" />
      ) : (
        (Array.from(source.publisher)[0] ?? "출")
      )}
    </span>
  );
};

const BYLINE_AVATAR_SIZE = 18;
const BYLINE_AVATAR_STEP = 14;
const BYLINE_MAX_AVATARS = 3;

/** 앱 ResearchSourceByline: 겹친 출처 아바타 + "출처 N곳 · 3일 전" */
export const SourceByline = ({ sources, publishedAt }: { sources: ResearchSource[]; publishedAt: string }) => {
  const timeAgo = formatTimeAgo(publishedAt || null);
  return (
    <div className="flex min-w-0 items-center">
      <div className="relative h-[18px] w-[46px] shrink-0">
        {sources.slice(0, BYLINE_MAX_AVATARS).map((source, index) => (
          <span key={index} className="absolute top-0" style={{ left: index * BYLINE_AVATAR_STEP }}>
            <SourceAvatar source={source} size={BYLINE_AVATAR_SIZE} brandFallback={index === 0} />
          </span>
        ))}
      </div>
      <span className="ml-1.5 truncate text-body-sm text-app-gray-500">
        {`출처 ${sources.length}곳${timeAgo ? ` · ${timeAgo}` : ""}`}
      </span>
    </div>
  );
};

/** 앱 ExpansionTile(dense): 누르면 아래 내용이 펼쳐지는 작은 제목 줄 */
export const Expansion = ({ title, children }: { title: string; children: ReactNode }) => {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((previous) => !previous)}
        className="flex min-h-7 w-full items-center justify-between py-1 text-left text-body-sm text-app-gray-500"
      >
        <span>{title}</span>
        <ChevronDown className={cn("h-5 w-5 transition-transform", open && "rotate-180")} />
      </button>
      {open && <div className="pb-2">{children}</div>}
    </div>
  );
};

const SOURCE_AVATAR_SIZE = 20;

const evidenceLine = (evidence: ResearchEvidence): string =>
  `${evidence.excerpt}\n${evidence.locator?.value ?? ""}${evidence.attachment ? ` · ${evidence.attachment.parseStatus}` : ""}`;

interface ResearchSourcesProps {
  sources: ResearchSource[];
  evidence: ResearchEvidence[];
}

/** 앱 ResearchSources: 출처 목록(누르면 원문)과 접힌 "원문 근거 · 확인 정보" */
export const ResearchSources = ({ sources, evidence }: ResearchSourcesProps) => (
  <div>
    <h2 className="text-title-lg font-semibold text-app-text">{`출처 ${sources.length}곳`}</h2>
    <div className="mt-3 divide-y divide-app-gray-100 rounded-xl border border-app-gray-100">
      {sources.map((source, index) => (
        <button
          key={index}
          type="button"
          onClick={() => openSource(source.canonicalUrl)}
          className="flex w-full items-center px-3 py-[11px] text-left"
        >
          <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded bg-app-gray-50 text-body-sm text-app-text">
            {index + 1}
          </span>
          <span className="ml-2.5">
            <SourceAvatar source={source} size={SOURCE_AVATAR_SIZE} brandFallback />
          </span>
          <span className="ml-2 min-w-0 flex-1 text-body-md font-medium text-app-text">{source.publisher}</span>
          <ChevronRight className="h-[18px] w-[18px] shrink-0 text-app-gray-500" />
        </button>
      ))}
    </div>
    {evidence.length > 0 && (
      <Expansion title="원문 근거 · 확인 정보">
        {sources.map((source, index) => (
          <p key={`source-${index}`} className="py-1.5 text-body-sm text-app-text">
            {`${source.publisher} · 확인 ${source.lastVerifiedAt || source.fetchedAt}`}
          </p>
        ))}
        {evidence.map((item, index) => (
          <p key={`evidence-${index}`} className="whitespace-pre-line break-words py-1.5 text-body-sm text-app-text">
            {evidenceLine(item)}
          </p>
        ))}
      </Expansion>
    )}
  </div>
);

const gradeList = (grades: string[]): string => grades.map(gradeLabel).join(", ");

/** 앱 ResearchAudience: 대상 학년·학년도 적용 정보 */
export const ResearchAudience = ({ audience }: { audience: ResearchAudienceInfo }) => {
  const current = gradeList(audience.currentGrades);
  const preparatory = gradeList(audience.preparatoryGrades);
  return (
    <div className="text-body-md text-app-text">
      {current && <p>{`현재 학년 대상: ${current}`}</p>}
      {preparatory && <p>{`예비 학년 대상: ${preparatory}`}</p>}
      {audience.gradeAcademicYear !== null && audience.gradeAcademicYear !== undefined && (
        <p>{`학년 기준: ${audience.gradeAcademicYear}학년도`}</p>
      )}
      {audience.curriculumAcademicYears.length > 0 && (
        <p>{`교육과정 적용: ${audience.curriculumAcademicYears.join(", ")}학년도`}</p>
      )}
      {audience.admissionYears.length > 0 && <p>{`입학·대입: ${audience.admissionYears.join(", ")}학년도`}</p>}
    </div>
  );
};
