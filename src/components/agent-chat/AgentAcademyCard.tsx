import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AcademyCardItem } from "@/types/agentChat";
import { cn } from "@/lib/utils";

interface AgentAcademyCardProps {
  academy: AcademyCardItem;
  expanded: boolean;
  onToggle: () => void;
  onConsult?: () => void;
  onViewDetail?: () => void;
}

export function AgentAcademyCard({
  academy,
  expanded,
  onToggle,
  onConsult,
  onViewDetail,
}: AgentAcademyCardProps) {
  return (
    <div
      className={cn(
        "cursor-pointer rounded-xl border bg-white transition-colors",
        expanded ? "border-app-green2" : "border-app-gray-100",
      )}
      onClick={onToggle}
    >
      <div className="flex items-start p-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-app-gray-100 text-2xl">
          {academy.thumbnail}
        </div>
        <div className="ml-2 min-w-0 flex-1">
          <p className="truncate text-title-md font-medium text-app-text">{academy.name}</p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            <span className="inline-flex items-center gap-0.5 rounded bg-app-mint px-2 py-0.5 text-body-sm font-medium text-app-primary-dark">
              <Star className="h-3 w-3 fill-app-primary-dark text-app-primary-dark" />
              {academy.match_score} match
            </span>
          </div>
          <p className="mt-1.5 text-body-sm text-app-gray-800">
            {academy.reason_tags.join(" · ")}
          </p>

          {expanded && (
            <div
              className="mt-3 space-y-1.5 border-t border-app-gray-100 pt-3 text-body-sm text-app-gray-600"
              onClick={(e) => e.stopPropagation()}
            >
              {academy.price_monthly != null && (
                <div className="flex justify-between gap-3">
                  <span>월 수강료</span>
                  <b className="font-medium text-app-gray-900">
                    {Math.round(academy.price_monthly / 10000)}만원
                  </b>
                </div>
              )}
              {academy.schedule && (
                <div className="flex justify-between gap-3">
                  <span>주 횟수</span>
                  <b className="font-medium text-app-gray-900">{academy.schedule}</b>
                </div>
              )}
              {academy.teachers && (
                <div className="flex justify-between gap-3">
                  <span>강사</span>
                  <b className="font-medium text-app-gray-900">{academy.teachers}</b>
                </div>
              )}
              {academy.feature && (
                <div className="flex justify-between gap-3">
                  <span className="shrink-0">특징</span>
                  <b className="text-right font-medium text-app-gray-900">{academy.feature}</b>
                </div>
              )}
              <div className="flex gap-2 pt-1.5">
                {onViewDetail && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 flex-1 px-2 text-body-sm"
                    onClick={onViewDetail}
                  >
                    상세 보기
                  </Button>
                )}
                <Button size="sm" className="h-9 flex-1 px-2 text-body-sm" onClick={onConsult}>
                  상담 신청하기
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
