// 앱 features/explore/presentation/widgets/region_select_sheet.dart 의 showRegionPickerSheet 를
// 학원 지점 지역 설정용으로 옮긴 것(상위 지역 > 동 2단계 선택 시트).
import { useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { AcademyRegion } from "@/lib/api/academyHome";
import { apiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import {
  ACADEMY_BARRIER_CLASS,
  ACADEMY_OVERLAY_Z_CLASS,
  AcademyErrorRetryView,
  AcademyLoadingView,
  useAcademyBranchRegions,
} from "../shared";

/** 고른 지역. subRegionId 가 없으면 상위 지역 전체다. */
export interface RegionSelection {
  regionId: number;
  regionName: string;
  subRegionId: number | null;
  subRegionName: string | null;
}

/** 보여 줄 이름. 동을 골랐으면 동, 아니면 상위 지역 이름. */
export function regionSelectionLabel(selection: RegionSelection): string {
  return selection.subRegionName ?? selection.regionName;
}

/** 시트를 그냥 닫은 것(null)과 noneLabel 항목을 고른 것(selection === null)을 구분한다. */
export interface RegionSheetResult {
  selection: RegionSelection | null;
}

interface CellProps {
  label: string;
  selected: boolean;
  onTap: () => void;
}

const Cell = ({ label, selected, onTap }: CellProps) => (
  <button
    type="button"
    aria-pressed={selected}
    onClick={onTap}
    className={cn(
      "mb-2 h-11 w-full truncate rounded-lg px-1 text-center text-body-md font-medium",
      selected ? "border border-app-green2 bg-app-green2/[0.12] text-app-green2" : "bg-app-gray-50 text-app-gray-800",
    )}
  >
    {label}
  </button>
);

function selectionFrom(
  regions: readonly AcademyRegion[],
  regionId: number | null,
  subRegionId: number | null,
): RegionSelection | null {
  const region = regions.find((item) => item.id === regionId);
  if (!region) return null;
  const sub = region.subRegions.find((item) => item.id === subRegionId);
  return { regionId: region.id, regionName: region.name, subRegionId: sub?.id ?? null, subRegionName: sub?.name ?? null };
}

interface SheetBodyProps {
  regions: readonly AcademyRegion[];
  current: RegionSelection | null;
  noneLabel: string;
  onSubmit: (result: RegionSheetResult | null) => void;
}

/** 왼쪽은 상위 지역, 오른쪽은 그 지역의 동이다. */
const SheetBody = ({ regions, current, noneLabel, onSubmit }: SheetBodyProps) => {
  const [regionId, setRegionId] = useState<number | null>(current?.regionId ?? null);
  /** null 이면 상위 지역 전체 */
  const [subRegionId, setSubRegionId] = useState<number | null>(current?.subRegionId ?? null);
  // 현재 지역이 목록에 없을 때 그대로 '선택하기'를 눌러 지역이 지워지지 않도록,
  // 항목을 하나도 누르지 않았으면 결과를 보내지 않는다.
  const [changed, setChanged] = useState(false);

  const select = (nextRegionId: number | null, nextSubRegionId: number | null) => {
    setChanged(true);
    setRegionId(nextRegionId);
    setSubRegionId(nextSubRegionId);
  };
  const region = regions.find((item) => item.id === regionId);

  return (
    <div className="flex min-h-0 flex-col">
      <div className="grid min-h-0 grid-cols-3 items-start gap-x-2 overflow-y-auto">
        <div>
          <Cell label={noneLabel} selected={regionId === null} onTap={() => select(null, null)} />
          {regions.map((item) => (
            <Cell
              key={item.id}
              label={item.name}
              selected={regionId === item.id}
              onTap={() => select(item.id, regionId === item.id ? subRegionId : null)}
            />
          ))}
        </div>
        {region && (
          <div className="col-span-2 grid grid-cols-2 gap-x-2">
            <Cell label={`${region.name} 전체`} selected={subRegionId === null} onTap={() => select(region.id, null)} />
            {region.subRegions.map((sub) => (
              <Cell key={sub.id} label={sub.name} selected={subRegionId === sub.id} onTap={() => select(region.id, sub.id)} />
            ))}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => onSubmit(changed ? { selection: selectionFrom(regions, regionId, subRegionId) } : null)}
        className="mt-3 h-12 shrink-0 rounded-md bg-app-green2 text-title-md font-semibold text-white"
      >
        선택하기
      </button>
    </div>
  );
};

interface BranchRegionSheetProps {
  open: boolean;
  title: string;
  message: string;
  noneLabel: string;
  current: RegionSelection | null;
  /** 그냥 닫거나 아무것도 바꾸지 않고 '선택하기'를 누르면 null(현재 값 유지). */
  onClose: (result: RegionSheetResult | null) => void;
}

/** 지점 지역 선택 바텀시트 */
export const BranchRegionSheet = ({ open, title, message, noneLabel, current, onClose }: BranchRegionSheetProps) => {
  const regionsQuery = useAcademyBranchRegions();

  const renderBody = () => {
    if (regionsQuery.data) {
      return <SheetBody regions={regionsQuery.data} current={current} noneLabel={noneLabel} onSubmit={onClose} />;
    }
    if (regionsQuery.isError && !regionsQuery.isFetching) {
      return (
        <div className="flex h-[200px]">
          <AcademyErrorRetryView
            message={apiErrorMessage(regionsQuery.error, "지역 목록을 불러오지 못했어요.")}
            onRetry={() => void regionsQuery.refetch()}
          />
        </div>
      );
    }
    return (
      <div className="flex h-40">
        <AcademyLoadingView />
      </div>
    );
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose(null)}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={cn(ACADEMY_BARRIER_CLASS, ACADEMY_OVERLAY_Z_CLASS)} />
        <DialogPrimitive.Content
          className={cn(
            "fixed inset-x-0 bottom-0 mx-auto flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-[20px] bg-white px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-5 focus:outline-none",
            ACADEMY_OVERLAY_Z_CLASS,
          )}
        >
          <div className="flex items-center justify-between">
            <DialogPrimitive.Title className="truncate text-title-lg font-bold text-app-gray-900">{title}</DialogPrimitive.Title>
            <DialogPrimitive.Close aria-label="닫기" className="shrink-0 text-app-gray-700">
              <X className="h-6 w-6" />
            </DialogPrimitive.Close>
          </div>
          <DialogPrimitive.Description className="mt-1 text-body-md text-app-gray-700">{message}</DialogPrimitive.Description>
          {/* 열 때마다 현재 지역에서 시작하도록 열린 동안에만 본문을 그린다. */}
          <div className="mt-5 flex min-h-0 flex-col">{open && renderBody()}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
