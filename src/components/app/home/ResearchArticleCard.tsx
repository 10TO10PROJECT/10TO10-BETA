import { useState } from "react";
import { Heart, MessageCircle } from "lucide-react";
import ResearchChip from "@/components/app/home/ResearchChip";
import { formatTimeAgo } from "@/lib/researchFeed/format";
import type { FeedArticle, FeedSource } from "@/lib/researchFeed";
import { cn } from "@/lib/utils";
import brandLogo from "@/assets/app/common/mainlogo.png";
import booksImage from "@/assets/app/signup/books.png";
import heroBooksImage from "@/assets/app/research/hero_books.png";
import recommendationArt from "@/assets/app/research/home_recommendation_art.png";

const CATEGORY_LABEL: Record<FeedArticle["category"], string> = {
  ADMISSIONS_NEWS: "입시뉴스",
  ACADEMY_NEWS: "학원소식",
};

const MAX_SOURCE_AVATARS = 3;

interface ResearchArticleCardProps {
  article: FeedArticle;
  /** 목록의 첫 글: 큰 그림과 큰 제목으로 보여 준다. */
  featured: boolean;
  onClick?: () => void;
}

/** 주소가 없거나 불러오지 못하면 대체 그림을 보여 주는 이미지. */
const ImageWithFallback = ({
  src,
  fallback,
  className,
  fallbackClassName,
}: {
  src: string | null;
  fallback: string;
  className: string;
  fallbackClassName: string;
}) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <img src={fallback} alt="" className={fallbackClassName} />;
  }
  return <img src={src} alt="" className={className} onError={() => setFailed(true)} />;
};

const SourceAvatar = ({ source, brandFallback }: { source: FeedSource; brandFallback: boolean }) => {
  const [failed, setFailed] = useState(false);
  if (source.iconUrl && !failed) {
    return (
      <img
        src={source.iconUrl}
        alt=""
        className="h-[18px] w-[18px] rounded-full object-cover"
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-app-mint text-[8px] font-medium text-app-text">
      {brandFallback ? (
        <img src={brandLogo} alt="" className="h-3 w-3 object-contain" />
      ) : (
        (source.publisher.charAt(0) || "출")
      )}
    </span>
  );
};

const SourceByline = ({ article }: { article: FeedArticle }) => {
  const avatars = article.sources.slice(0, MAX_SOURCE_AVATARS);
  const timeAgo = formatTimeAgo(article.publishedAt);
  return (
    <div className="flex min-w-0 items-center">
      {avatars.length > 0 && (
        // 아바타는 14px 간격으로 겹쳐 놓는다.
        <div className="relative h-[18px] shrink-0" style={{ width: 18 + (avatars.length - 1) * 14 }}>
          {avatars.map((source, index) => (
            <span key={`${source.publisher}-${index}`} className="absolute top-0" style={{ left: index * 14 }}>
              <SourceAvatar source={source} brandFallback={index === 0} />
            </span>
          ))}
        </div>
      )}
      <span className={cn("truncate text-body-sm text-app-gray-500", avatars.length > 0 && "ml-1.5")}>
        {[article.bylineLabel, timeAgo].filter(Boolean).join(" · ")}
      </span>
    </div>
  );
};

const Counts = ({ article }: { article: FeedArticle }) => (
  <div className="flex shrink-0 items-center text-body-sm text-app-gray-500">
    <Heart className="h-[17px] w-[17px]" strokeWidth={1.75} />
    <span className="ml-[3px]">{article.likeCount}</span>
    <MessageCircle className="ml-1.5 h-4 w-4" strokeWidth={1.75} />
    <span className="ml-[3px]">{article.commentCount}</span>
  </div>
);

const Chips = ({ article, featured }: { article: FeedArticle; featured: boolean }) => (
  <div className="flex flex-wrap gap-x-1.5 gap-y-1">
    <ResearchChip tone={featured ? "blue" : "gray"}>{CATEGORY_LABEL[article.category]}</ResearchChip>
    {article.recommendationReason && <ResearchChip tone="mint">{article.recommendationReason}</ResearchChip>}
  </div>
);

const FeaturedIllustration = ({ article }: { article: FeedArticle }) => {
  // AI 추천 글인데 그림이 없으면 앱처럼 "10to10 AI 추천" 문구가 들어간 전용 그림을 쓴다.
  if (article.aiRecommended && !article.thumbnailUrl) {
    return <img src={recommendationArt} alt="10to10 AI 추천" className="w-full object-contain" />;
  }
  return (
    <div className="relative h-[173px] w-full">
      <ImageWithFallback
        src={article.thumbnailUrl}
        fallback={heroBooksImage}
        className="h-full w-full rounded-lg object-cover"
        fallbackClassName="h-full w-full object-contain"
      />
      {article.aiRecommended && (
        <span className="absolute -left-1 -top-1 rounded-3xl bg-app-text px-2.5 py-[5px] text-[12px] font-medium leading-4 text-white">
          10to10 AI 추천
        </span>
      )}
    </div>
  );
};

/** 앱 ResearchArticleCard: 글 목록의 카드. 첫 글만 큰 형태(featured)로 보여 준다. */
const ResearchArticleCard = ({ article, featured, onClick }: ResearchArticleCardProps) => (
  <article
    role={onClick ? "button" : undefined}
    tabIndex={onClick ? 0 : undefined}
    onClick={onClick}
    onKeyDown={(event) => {
      if (onClick && event.key === "Enter") onClick();
    }}
    className={cn(
      "mb-5 rounded-2xl border border-app-gray-100 bg-white",
      featured ? "px-4 pb-3.5 pt-4" : "p-4",
      onClick && "cursor-pointer active:bg-app-gray-50",
    )}
  >
    {featured ? (
      <>
        <FeaturedIllustration article={article} />
        <div className="mt-2">
          <Chips article={article} featured />
        </div>
        <h3 className="mt-2 text-[20px] font-bold leading-7 tracking-normal text-app-text">{article.title}</h3>
        {article.summary && (
          <p className="mt-2 line-clamp-3 whitespace-pre-line text-[14.5px] leading-[21px] tracking-[0.15px] text-app-gray-600">
            {article.summary}
          </p>
        )}
        <div className="h-3" />
      </>
    ) : (
      <>
        <div className="flex items-start">
          <div className="min-w-0 flex-1">
            <Chips article={article} featured={false} />
            <h3 className="mt-2 line-clamp-2 text-[16px] font-semibold leading-[21px] tracking-normal text-app-text">
              {article.title}
            </h3>
            {article.summary && (
              <p className="mt-2 line-clamp-2 text-[14px] leading-[1.6] text-app-gray-600">{article.summary}</p>
            )}
          </div>
          <div className="ml-2.5 h-[85px] w-[76px] shrink-0 overflow-hidden rounded-lg">
            <ImageWithFallback
              src={article.thumbnailUrl}
              fallback={booksImage}
              className="h-full w-full object-cover"
              fallbackClassName="h-full w-full object-contain"
            />
          </div>
        </div>
        <div className="h-3.5" />
      </>
    )}
    <div className="flex items-center justify-between gap-1.5">
      <SourceByline article={article} />
      <Counts article={article} />
    </div>
  </article>
);

export default ResearchArticleCard;
