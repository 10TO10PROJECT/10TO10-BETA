import { useState } from "react";
import { Clock, Users } from "lucide-react";
import ResearchChip from "@/components/app/home/ResearchChip";
import { formatSeminarDate, seminarDDay, seminarDDayLabel } from "@/lib/researchFeed/format";
import type { SeminarCatalogItem } from "@/lib/researchFeed";
import { cn } from "@/lib/utils";
import brandLogo from "@/assets/app/common/mainlogo.png";

interface SeminarCatalogTileProps {
  item: SeminarCatalogItem;
  onClick?: () => void;
}

/** 앱 ResearchBrandImage: 72×96 포스터. 없으면 회색 바탕에 로고. */
const Poster = ({ url }: { url: string | null }) => {
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex h-24 w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-app-gray-50">
      {url && !failed ? (
        <img src={url} alt="" className="h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <img src={brandLogo} alt="" className="h-[34px] w-[34px] object-contain" />
      )}
    </div>
  );
};

/** 앱 SeminarCatalogTile: 글 목록의 설명회 행. */
const SeminarCatalogTile = ({ item, onClick }: SeminarCatalogTileProps) => {
  const dDayLabel = seminarDDayLabel(seminarDDay(item.scheduledAt));
  const dateLabel = formatSeminarDate(item.scheduledAt);

  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(event) => {
        if (onClick && event.key === "Enter") onClick();
      }}
      className={cn("flex items-center py-4", onClick && "cursor-pointer active:bg-app-gray-50")}
    >
      <Poster url={item.thumbnailUrl} />
      <div className="ml-3 min-w-0 flex-1">
        <div className="flex flex-wrap gap-1">
          {item.organizerBadgeLabel && (
            <ResearchChip tone="mint" tall>
              {item.organizerBadgeLabel}
            </ResearchChip>
          )}
          {dDayLabel && (
            <ResearchChip tone="blue" tall>
              {dDayLabel}
            </ResearchChip>
          )}
          {item.subjectLabel && <ResearchChip tall>{item.subjectLabel}</ResearchChip>}
        </div>
        <p className="mt-1.5 line-clamp-2 text-title-md font-medium text-app-text">{item.title}</p>
        <div className="mt-1.5 flex items-center text-body-sm text-app-gray-600">
          <Clock className="h-3.5 w-3.5 shrink-0 text-app-gray-500" strokeWidth={2} />
          <span className="ml-1 truncate">{dateLabel}</span>
          <Users className="ml-1.5 h-3.5 w-3.5 shrink-0 text-app-gray-500" strokeWidth={2} />
          <span className="ml-1 shrink-0">{item.capacity === null ? "정원 미확인" : `${item.capacity}명`}</span>
        </div>
        <p className="mt-1.5 truncate text-body-sm text-app-gray-600">{item.organizerName}</p>
      </div>
    </div>
  );
};

export default SeminarCatalogTile;
