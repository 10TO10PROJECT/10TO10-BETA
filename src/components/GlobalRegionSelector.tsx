import { useState } from "react";
import { ChevronDown, X } from "lucide-react";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { useRegion, AVAILABLE_REGIONS, REGION_ALL } from "@/contexts/RegionContext";

const REGION_ALL_LABEL = "전체 지역";

const GlobalRegionSelector = () => {
  const [open, setOpen] = useState(false);
  const { selectedRegion, selectedRegionName, setSelectedRegion } = useRegion();

  const handleSelect = (regionId: string) => {
    setSelectedRegion(regionId);
    setOpen(false);
  };

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-1 text-headline font-semibold text-app-text"
        >
          <span>{selectedRegion === REGION_ALL ? REGION_ALL_LABEL : selectedRegionName}</span>
          <ChevronDown className="h-5 w-5 text-app-gray-800" />
        </button>
      </DrawerTrigger>
      {/* 앱 지역 선택 시트에는 손잡이가 없어 Drawer 기본 손잡이를 숨긴다. */}
      <DrawerContent className="mx-auto max-h-[85vh] max-w-lg rounded-t-[20px] border-0 bg-white px-5 pt-5 [&>div:first-child]:hidden">
        <div className="flex items-center">
          <DrawerTitle className="text-[18px] font-bold leading-[26px] tracking-[-0.4px] text-app-gray-900">
            지역 선택
          </DrawerTitle>
          <DrawerClose asChild>
            <button type="button" aria-label="닫기" className="ml-auto text-app-gray-700">
              <X className="h-6 w-6" />
            </button>
          </DrawerClose>
        </div>
        <DrawerDescription className="mt-1 text-[14px] leading-5 text-app-gray-700">
          현재는 동탄 지역을 중심으로 서비스를 제공하고 있어요.
        </DrawerDescription>
        {/* 하단 탭이 시트 위에 떠 있어 그만큼 아래 여백을 둔다. */}
        <div className="mt-5 min-h-0 flex-1 overflow-y-auto pb-[calc(env(safe-area-inset-bottom)+7rem)]">
          {Object.entries(AVAILABLE_REGIONS).map(([groupName, regions]) => (
            <div key={groupName} className="mb-3 last:mb-0">
              <h3 className="mb-2 text-body-sm font-medium text-app-gray-700">
                {groupName}
                <span className="ml-1.5 font-normal text-app-gray-500">
                  {[...new Set(regions.map((region) => region.district))].join(", ")}
                </span>
              </h3>
              <div className="grid grid-cols-3 gap-x-2">
                {regions.map((region) => (
                  <button
                    key={region.id}
                    type="button"
                    aria-pressed={selectedRegion === region.id}
                    onClick={() => handleSelect(region.id)}
                    className={
                      selectedRegion === region.id
                        ? "mb-2 h-11 truncate rounded-lg border border-app-green2 bg-app-green2/[0.12] px-1 text-body-md font-medium text-app-green2"
                        : "mb-2 h-11 truncate rounded-lg bg-app-gray-50 px-1 text-body-md font-medium text-app-gray-800"
                    }
                  >
                    {region.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DrawerContent>
    </Drawer>
  );
};

export default GlobalRegionSelector;
