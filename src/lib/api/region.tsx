// 앱(10TO10-FE)의 지역 선택을 옮긴 것.
//   features/explore/presentation/widgets/region_select_sheet.dart
//   selectedRegionProvider / exploreRegionsProvider (parent_explore_repository.dart)
//   GET /api/parent/explore/regions
// 홈·탐색·커뮤니티가 같은 지역을 쓴다. 앱처럼 고른 값은 메모리에만 둔다(새로고침하면 전체 지역).
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Loader2, X } from "lucide-react";
import { z } from "zod";
import { apiErrorMessage, apiRequest } from "./client";
import { cn } from "@/lib/utils";

/** 상단 지역 이름. 고른 지역이 없으면 이 문구를 보여 준다. */
export const REGION_ALL_LABEL = "전체 지역";

/** 홈·탐색에서 고른 지역. regionId 가 null 이면 전체, subRegionId 가 null 이면 상위 지역 전체다. */
export interface ApiRegion {
  regionId: number | null;
  subRegionId: number | null;
  /** 상단에 보여 줄 이름. 동을 골랐으면 동, 아니면 상위 지역 이름. */
  label: string;
}

export const ALL_API_REGION: ApiRegion = { regionId: null, subRegionId: null, label: REGION_ALL_LABEL };

// ── 지역 목록 ──────────────────────────────────────────────
const REGIONS_PATH = "/api/parent/explore/regions";
const REGIONS_QUERY_KEY = ["explore", "regions"] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const objectList = <T extends z.ZodTypeAny>(item: T) =>
  z
    .unknown()
    .transform((value) => (Array.isArray(value) ? value.filter(isRecord) : []))
    .pipe(z.array(item));

const subRegionSchema = z.object({ id: z.number(), name: z.string().catch("") });
const regionSchema = z.object({
  id: z.number(),
  name: z.string().catch(""),
  subRegions: objectList(subRegionSchema),
});
const regionsResponseSchema = z.object({ regions: objectList(regionSchema) });

/** 상위 지역(예: 동탄2신도시). id 가 목록 API 의 regionId, subRegions[].id 가 subRegionId 다. */
export type ExploreRegion = z.infer<typeof regionSchema>;

export async function getExploreRegions(): Promise<ExploreRegion[]> {
  return regionsResponseSchema.parse(await apiRequest(REGIONS_PATH)).regions;
}

// ── 선택한 지역 ─────────────────────────────────────────────
interface ApiRegionContextValue {
  region: ApiRegion;
  setRegion: (region: ApiRegion) => void;
}

const ApiRegionContext = createContext<ApiRegionContextValue | null>(null);

export const ApiRegionProvider = ({ children }: { children: ReactNode }) => {
  const [region, setRegion] = useState<ApiRegion>(ALL_API_REGION);
  const value = useMemo(() => ({ region, setRegion }), [region]);
  return <ApiRegionContext.Provider value={value}>{children}</ApiRegionContext.Provider>;
};

export function useApiRegion(): ApiRegionContextValue {
  const context = useContext(ApiRegionContext);
  if (!context) throw new Error("useApiRegion 은 ApiRegionProvider 안에서만 쓸 수 있습니다.");
  return context;
}

// ── 선택 시트 ───────────────────────────────────────────────
const SHEET_MESSAGE = "현재는 동탄 지역을 중심으로 서비스를 제공하고 있어요.";

interface CellProps {
  label: string;
  selected: boolean;
  onClick: () => void;
}

const Cell = ({ label, selected, onClick }: CellProps) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      "mb-2 h-11 w-full truncate rounded-lg px-1 text-center text-body-md font-medium",
      selected ? "border border-app-green2 bg-app-green2/[0.12] text-app-green2" : "bg-app-gray-50 text-app-gray-800",
    )}
  >
    {label}
  </button>
);

function selectionFrom(regions: ExploreRegion[], regionId: number | null, subRegionId: number | null): ApiRegion {
  const region = regions.find((item) => item.id === regionId);
  if (!region) return ALL_API_REGION;
  const sub = region.subRegions.find((item) => item.id === subRegionId);
  return { regionId: region.id, subRegionId: sub?.id ?? null, label: sub?.name ?? region.name };
}

interface RegionSheetBodyProps {
  regions: ExploreRegion[];
  current: ApiRegion;
  /** 바꾼 것이 없으면 null (현재 값 유지) */
  onSubmit: (selection: ApiRegion | null) => void;
}

/** 왼쪽은 상위 지역, 오른쪽은 그 지역의 동이다. */
const RegionSheetBody = ({ regions, current, onSubmit }: RegionSheetBodyProps) => {
  const [regionId, setRegionId] = useState<number | null>(current.regionId);
  /** null 이면 상위 지역 전체 */
  const [subRegionId, setSubRegionId] = useState<number | null>(current.subRegionId);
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
          <Cell label={REGION_ALL_LABEL} selected={regionId === null} onClick={() => select(null, null)} />
          {regions.map((item) => (
            <Cell
              key={item.id}
              label={item.name}
              selected={regionId === item.id}
              onClick={() => select(item.id, regionId === item.id ? subRegionId : null)}
            />
          ))}
        </div>
        {region && (
          <div className="col-span-2 grid grid-cols-2 gap-x-2">
            <Cell
              label={`${region.name} 전체`}
              selected={subRegionId === null}
              onClick={() => select(region.id, null)}
            />
            {region.subRegions.map((sub) => (
              <Cell
                key={sub.id}
                label={sub.name}
                selected={subRegionId === sub.id}
                onClick={() => select(region.id, sub.id)}
              />
            ))}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => onSubmit(changed ? selectionFrom(regions, regionId, subRegionId) : null)}
        className="mt-3 h-12 shrink-0 rounded-md bg-app-green2 text-title-md font-semibold text-white"
      >
        선택하기
      </button>
    </div>
  );
};

interface RegionSheetProps {
  onClose: () => void;
}

const RegionSheet = ({ onClose }: RegionSheetProps) => {
  const { region, setRegion } = useApiRegion();
  // 지역 목록은 자주 바뀌지 않아 앱이 켜져 있는 동안 한 번만 받는다.
  const regionsQuery = useQuery({
    queryKey: REGIONS_QUERY_KEY,
    queryFn: getExploreRegions,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });

  const submit = (selection: ApiRegion | null) => {
    if (selection) setRegion(selection);
    onClose();
  };

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-[70] bg-black/45" />
      <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 z-[70] mx-auto flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-[20px] bg-white px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-5 focus:outline-none">
        <div className="flex items-center justify-between">
          <DialogPrimitive.Title className="text-title-lg font-bold text-app-gray-900">지역 선택</DialogPrimitive.Title>
          <DialogPrimitive.Close aria-label="닫기" className="text-app-gray-700">
            <X className="h-6 w-6" />
          </DialogPrimitive.Close>
        </div>
        <DialogPrimitive.Description className="mt-1 text-body-md text-app-gray-700">
          {SHEET_MESSAGE}
        </DialogPrimitive.Description>
        <div className="mt-5 flex min-h-0 flex-col">
          {regionsQuery.isPending && (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-app-green2" />
            </div>
          )}
          {regionsQuery.isError && (
            <div className="flex h-[200px] flex-col items-center justify-center px-6 text-center">
              <p className="text-title-md text-app-gray-600">
                {apiErrorMessage(regionsQuery.error, "지역 목록을 불러오지 못했어요.")}
              </p>
              <button
                type="button"
                onClick={() => void regionsQuery.refetch()}
                className="mt-4 rounded-md bg-app-green2 px-4 py-2 text-body-md font-medium text-white"
              >
                다시 시도
              </button>
            </div>
          )}
          {regionsQuery.isSuccess && <RegionSheetBody regions={regionsQuery.data} current={region} onSubmit={submit} />}
        </div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
};

interface ApiRegionSelectorProps {
  /** 트리거 글자 모양. 기본은 탐색 상단의 20px SemiBold. */
  className?: string;
}

/** 헤더에 놓는 "지역명 ▾" 트리거와 지역 선택 시트. */
export const ApiRegionSelector = ({ className }: ApiRegionSelectorProps) => {
  const { region } = useApiRegion();
  const [open, setOpen] = useState(false);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger
        className={cn("flex items-center gap-1 text-headline font-semibold text-app-text", className)}
      >
        <span>{region.label}</span>
        <ChevronDown className="h-5 w-5 shrink-0 text-app-gray-800" />
      </DialogPrimitive.Trigger>
      {open && <RegionSheet onClose={() => setOpen(false)} />}
    </DialogPrimitive.Root>
  );
};
