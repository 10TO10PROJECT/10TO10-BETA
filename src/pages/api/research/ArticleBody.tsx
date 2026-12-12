// 기사 상세의 본문: 칩·제목·출처·그림·핵심 요약·본문 블록·출처 목록·좋아요.
import { useState } from "react";
import { Heart, MessageCircle } from "lucide-react";
import ResearchChip from "@/components/app/home/ResearchChip";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import type { ArticleDetail, ArticleInteraction, ResearchEvidence } from "@/lib/api/research";
import { cn } from "@/lib/utils";
import heroBooksImage from "@/assets/app/research/hero_books.png";
import { Expansion, openSource, ResearchAudience, ResearchSources, SourceByline, TextAction } from "./parts";

const ACADEMY_NEWS = "ACADEMY_NEWS";

const claimText = (article: ArticleDetail, claimId: string): string =>
  article.claims.find((claim) => claim.id === claimId)?.text ?? "";

const findEvidence = (article: ArticleDetail, evidenceId: string): ResearchEvidence | undefined =>
  article.evidence.find((evidence) => evidence.id === evidenceId);

/** 근거가 가리키는 출처들. 앱처럼 id 가 같은 것을 모두 고른다. */
const sourcesOf = (article: ArticleDetail, evidence: ResearchEvidence | undefined) =>
  article.sources.filter((source) => (source.id ?? null) === (evidence?.sourceRevisionId ?? null));

const HeroIllustration = ({ url }: { url: string | null }) => {
  const [failed, setFailed] = useState(false);
  return (
    <div className="h-[175px] w-full">
      {url && !failed ? (
        <img src={url} alt="" className="h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <img src={heroBooksImage} alt="" className="h-full w-full object-contain" />
      )}
    </div>
  );
};

const SummaryBox = ({ article }: { article: ArticleDetail }) => (
  <div className="mt-[15px] rounded-[10px] border-[0.5px] border-app-primary-dark bg-app-mint px-4 pb-[13.5px] pt-4">
    <h2 className="text-title-md font-semibold text-app-text">핵심 요약</h2>
    <ul className="mt-2 space-y-[5px]">
      {article.summaryClaimIds.map((claimId, index) => (
        <li key={`${claimId}-${index}`} className="flex items-start text-[14px] leading-[22.5px] text-app-text">
          <span className="shrink-0 whitespace-pre">{"•  "}</span>
          <span className="min-w-0 flex-1 break-words">{claimText(article, claimId)}</span>
        </li>
      ))}
    </ul>
  </div>
);

interface CitationsProps {
  article: ArticleDetail;
  claimId: string;
  onSelect: (evidenceId: string) => void;
}

/** 주장 아래의 근거 번호. 번호는 출처 목록의 순서다. */
const Citations = ({ article, claimId, onSelect }: CitationsProps) => {
  const evidenceIds = article.claims.find((claim) => claim.id === claimId)?.evidenceIds ?? [];
  return (
    <div className="flex flex-wrap gap-x-1">
      {evidenceIds.map((evidenceId, index) => {
        const evidence = findEvidence(article, evidenceId);
        const sourceIndex = article.sources.findIndex(
          (source) => (source.id ?? null) === (evidence?.sourceRevisionId ?? null),
        );
        return (
          <button
            key={`${evidenceId}-${index}`}
            type="button"
            onClick={() => onSelect(evidenceId)}
            className="mb-1 mt-1.5 rounded bg-app-gray-50 px-1.5 py-0.5 text-body-sm text-app-text"
          >
            {sourceIndex < 0 ? "근거" : sourceIndex + 1}
          </button>
        );
      })}
    </div>
  );
};

interface EvidenceSheetProps {
  article: ArticleDetail;
  evidenceId: string | null;
  onClose: () => void;
}

const EvidenceSheet = ({ article, evidenceId, onClose }: EvidenceSheetProps) => {
  const evidence = evidenceId === null ? undefined : findEvidence(article, evidenceId);
  return (
    <Sheet open={evidenceId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="bottom" className="mx-auto max-w-lg gap-0 rounded-t-2xl bg-white p-6">
        <SheetTitle className="text-title-lg font-semibold text-app-text">원문 근거</SheetTitle>
        <SheetDescription className="mt-4 whitespace-pre-line break-words text-[14px] leading-[1.6] text-app-text">
          {evidence?.excerpt ?? ""}
        </SheetDescription>
        {evidence?.locator && <p className="break-words text-body-sm text-app-text">{evidence.locator.value}</p>}
        <div className="mt-4 flex flex-col items-start">
          {sourcesOf(article, evidence).map((source, index) => (
            <TextAction key={index} onClick={() => openSource(source.canonicalUrl)}>
              {`${source.publisher} 원문 보기 ↗`}
            </TextAction>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
};

interface BlocksProps {
  article: ArticleDetail;
  onSelectEvidence: (evidenceId: string) => void;
}

const Blocks = ({ article, onSelectEvidence }: BlocksProps) => (
  <>
    {article.blocks.map((block, blockIndex) => (
      <section key={blockIndex} className="mt-6">
        <h2 className="text-title-lg font-semibold text-app-text">{block.heading}</h2>
        <div className="mt-3">
          {block.claimIds.map((claimId, index) => (
            <div key={`${claimId}-${index}`}>
              <p className="whitespace-pre-line break-words text-[15px] leading-[25px] tracking-normal text-app-gray-600">
                {claimText(article, claimId)}
              </p>
              <Citations article={article} claimId={claimId} onSelect={onSelectEvidence} />
            </div>
          ))}
          {block.editorialNote && (
            <p className="whitespace-pre-line text-body-sm text-app-gray-500">{block.editorialNote}</p>
          )}
        </div>
      </section>
    ))}
  </>
);

interface InteractionRowProps {
  interaction: ArticleInteraction;
  disabled: boolean;
  onToggleLike: () => void;
}

const InteractionRow = ({ interaction, disabled, onToggleLike }: InteractionRowProps) => (
  <div className="mt-3 flex items-center text-body-md text-app-gray-500">
    <button
      type="button"
      aria-label="좋아요"
      aria-pressed={interaction.liked}
      disabled={disabled}
      onClick={onToggleLike}
      className={cn("flex items-center", interaction.liked && "text-[#FF7A66]")}
    >
      <Heart className="h-[23px] w-[23px]" strokeWidth={1.75} fill={interaction.liked ? "currentColor" : "none"} />
      <span className="ml-[5px]">{interaction.likeCount}</span>
    </button>
    <MessageCircle className="ml-3.5 h-[22px] w-[22px]" strokeWidth={1.75} />
    <span className="ml-[5px]">{interaction.commentCount}</span>
  </div>
);

interface ArticleBodyProps {
  article: ArticleDetail;
  interaction: ArticleInteraction;
  mutating: boolean;
  onToggleLike: () => void;
}

const ArticleBody = ({ article, interaction, mutating, onToggleLike }: ArticleBodyProps) => {
  const [evidenceId, setEvidenceId] = useState<string | null>(null);
  const audienceLabel = article.recommendationReasons[0] ?? "";
  return (
    <div className="px-5 pb-6 pt-[17px]">
      <div className="flex flex-wrap gap-x-1.5 gap-y-1">
        <ResearchChip tone="blue">{article.category === ACADEMY_NEWS ? "학원소식" : "입시뉴스"}</ResearchChip>
        {audienceLabel && <ResearchChip tone="mint">{audienceLabel}</ResearchChip>}
      </div>
      <h1 className="mt-3 break-words text-headline-main font-bold tracking-normal text-app-text">{article.title}</h1>
      <div className="mt-3.5">
        <SourceByline sources={article.sources} publishedAt={article.publishedAt} />
      </div>
      <div className="mt-[39px]">
        <HeroIllustration url={article.thumbnailUrl ?? null} />
      </div>
      <SummaryBox article={article} />
      <Blocks article={article} onSelectEvidence={setEvidenceId} />
      {article.correctedAt && (
        <p className="mt-4 text-body-sm text-app-gray-500">{`수정 ${article.correctedAt} · ${article.correctionReason}`}</p>
      )}
      <div className="mt-7">
        <ResearchSources sources={article.sources} evidence={article.evidence} />
      </div>
      <Expansion title="학년·학년도 적용 정보">
        <ResearchAudience audience={article.audience} />
      </Expansion>
      <InteractionRow interaction={interaction} disabled={mutating} onToggleLike={onToggleLike} />
      <EvidenceSheet article={article} evidenceId={evidenceId} onClose={() => setEvidenceId(null)} />
    </div>
  );
};

export default ArticleBody;
