import { AVAILABLE_REGIONS, ALL_REGIONS } from "@/contexts/RegionContext";
import {
  AcademyChip,
  AcademySectionTitle,
} from "@/components/app/academy-profile/AcademyFormParts";

interface TargetRegionSelectorProps {
  selectedRegions: string[];
  onChange: (regions: string[]) => void;
}

const TargetRegionSelector = ({ selectedRegions, onChange }: TargetRegionSelectorProps) => {
  const toggleRegion = (regionId: string) => {
    if (selectedRegions.includes(regionId)) {
      onChange(selectedRegions.filter(r => r !== regionId));
    } else {
      onChange([...selectedRegions, regionId]);
    }
  };

  const selectAll = () => {
    onChange(ALL_REGIONS.map(r => r.id));
  };

  const clearAll = () => {
    onChange([]);
  };

  return (
    <section>
      <AcademySectionTitle
        title="홍보 타겟 지역"
        hint="선택한 지역의 학부모에게 학원이 노출됩니다"
        trailing={
          <div className="ml-2 flex items-center gap-2 text-body-sm">
            <button type="button" onClick={selectAll} className="font-medium text-app-primary-dark">
              전체 선택
            </button>
            <span className="text-app-gray-200">|</span>
            <button type="button" onClick={clearAll} className="text-app-gray-600">
              초기화
            </button>
          </div>
        }
      />

      <div className="mt-3 space-y-4">
        {Object.entries(AVAILABLE_REGIONS).map(([groupName, regions]) => (
          <div key={groupName}>
            <h4 className="mb-2 text-body-sm font-medium text-app-gray-600">{groupName}</h4>
            <div className="flex flex-wrap gap-2">
              {regions.map((region) => {
                const isSelected = selectedRegions.includes(region.id);
                return (
                  <AcademyChip
                    key={region.id}
                    selected={isSelected}
                    onClick={() => toggleRegion(region.id)}
                  >
                    {region.name}
                  </AcademyChip>
                );
              })}
            </div>
          </div>
        ))}

        {selectedRegions.length > 0 && (
          <div className="border-t border-app-gray-100 pt-3">
            <p className="mb-2 text-body-sm text-app-gray-600">
              선택된 지역 ({selectedRegions.length}개)
            </p>
            <div className="flex flex-wrap gap-x-2 gap-y-1">
              {selectedRegions.map(regionId => {
                const region = ALL_REGIONS.find(r => r.id === regionId);
                return region ? (
                  <span
                    key={regionId}
                    className="rounded bg-app-gray-50 px-2 py-0.5 text-body-sm text-app-gray-800"
                  >
                    {region.name}
                  </span>
                ) : null;
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default TargetRegionSelector;
