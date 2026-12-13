// 앱 features/academy/presentation/my/academy_branch_manage_page.dart: 학원 계정 지점 관리.
// 소속 지점과 연결된 지역을 보여 주고, 지점을 누르면 학부모 지역 검색에 쓰이는 지역을 바꾼다.
// 지점 추가·상세(멤버, 사업자 정보)는 API 가 없어 앱과 같이 제공하지 않는다.
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  isAcademyBranchActive,
  updateAcademyBranchRegion,
  type AcademyBranchInfo,
  type AcademyBranchRegion,
  type AcademyRegion,
} from "@/lib/api/academyHome";
import { apiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { MySubPage } from "@/pages/api/my/parts";
import {
  AcademyAsync,
  AcademyErrorRetryView,
  AcademyStatusPill,
  AppColors,
  academyKeys,
  useAcademyBranchRegions,
  useAcademyBranches,
  useAcademyPermissions,
} from "../shared";
import { BranchRegionSheet, regionSelectionLabel, type RegionSelection, type RegionSheetResult } from "./BranchRegionSheet";
import { AcademyEmptyMessage } from "./parts";

const NO_REGIONS: readonly AcademyRegion[] = [];
const PILL_TEXT_BASE = { fontSize: 10, lineHeight: "14px", fontWeight: 600, letterSpacing: -0.2 } as const;

/** `동탄2신도시 산척동`. 상위 지역 이름을 모르면 동 이름만 쓴다. */
function regionLabelOf(region: AcademyBranchRegion | null | undefined, regions: readonly AcademyRegion[]): string | null {
  if (!region) return null;
  const parent = regions.find((item) => item.id === region.parentId);
  return parent ? `${parent.name} ${region.name}` : region.name;
}

/** 지점에 연결된 지역을 시트의 현재 선택으로 바꾼다. parentId 가 없으면 상위 지역이다. */
function currentSelectionOf(region: AcademyBranchRegion | null | undefined): RegionSelection | null {
  if (!region) return null;
  if (region.parentId == null) {
    return { regionId: region.id, regionName: region.name, subRegionId: null, subRegionName: null };
  }
  return { regionId: region.parentId, regionName: "", subRegionId: region.id, subRegionName: region.name };
}

interface BranchCardProps {
  branch: AcademyBranchInfo;
  /** null 이면 지역 미설정 */
  regionLabel: string | null;
  isSaving: boolean;
  onTap: () => void;
}

const BranchCard = ({ branch, regionLabel, isSaving, onTap }: BranchCardProps) => {
  const address = branch.address?.trim() ?? "";
  const isActive = isAcademyBranchActive(branch);

  return (
    <button
      type="button"
      disabled={isSaving}
      onClick={onTap}
      className="flex w-full items-center rounded-xl border border-app-gray-100 bg-white py-3.5 pl-4 pr-3 text-left active:bg-app-gray-50"
    >
      <span className="flex min-w-0 flex-1 flex-col items-start">
        <span className="flex max-w-full items-center">
          <span className={cn("min-w-0 truncate text-title-md font-semibold", isActive ? "text-app-gray-900" : "text-app-gray-600")}>
            {branch.name}
          </span>
          <AcademyStatusPill
            className="ml-2"
            label={isActive ? "활성" : "비활성"}
            background={isActive ? AppColors.mint : AppColors.gray50}
            textStyle={{ ...PILL_TEXT_BASE, color: isActive ? AppColors.green2 : AppColors.gray500 }}
          />
        </span>
        {address !== "" && <span className="mt-1 max-w-full truncate text-body-sm text-app-gray-500">{address}</span>}
        <span
          className={cn(
            "mt-1.5 max-w-full truncate text-body-sm font-medium",
            regionLabel === null ? "text-app-error" : "text-app-green2",
          )}
        >
          {regionLabel === null ? "지역 미설정 · 학부모 지역 검색에 나오지 않아요" : `지역 · ${regionLabel}`}
        </span>
      </span>
      {isSaving ? (
        <Loader2 className="ml-2 h-5 w-5 shrink-0 animate-spin text-app-green2" aria-label="저장 중" />
      ) : (
        <ChevronRight className="ml-2 h-6 w-6 shrink-0 text-app-gray-700" />
      )}
    </button>
  );
};

/** 지역 선택 시트 열기·저장 */
function useBranchRegionEditor() {
  const queryClient = useQueryClient();
  const { isTeacher } = useAcademyPermissions();
  /** 지역 시트를 띄운 지점 */
  const [editingBranch, setEditingBranch] = useState<AcademyBranchInfo | null>(null);
  /** 지역을 저장 중인 지점 id */
  const [savingBranchId, setSavingBranchId] = useState<number | null>(null);

  const openEditor = (branch: AcademyBranchInfo) => {
    if (savingBranchId !== null) return;
    if (isTeacher) {
      toast("지점 지역은 원장·관리자만 바꿀 수 있어요.");
      return;
    }
    setEditingBranch(branch);
  };

  const closeEditor = async (result: RegionSheetResult | null) => {
    const branch = editingBranch;
    setEditingBranch(null);
    if (result === null || branch === null) return;

    const { selection } = result;
    const regionId = selection?.subRegionId ?? selection?.regionId ?? null;
    if (regionId === (branch.region?.id ?? null)) return;

    setSavingBranchId(branch.id);
    try {
      await updateAcademyBranchRegion(branch.id, regionId);
      void queryClient.invalidateQueries({ queryKey: academyKeys.branches });
      toast(selection === null ? "지역 연결을 해제했어요." : `지역을 ${regionSelectionLabel(selection)}(으)로 바꿨어요.`);
    } catch (error) {
      toast(apiErrorMessage(error, "지역을 저장하지 못했어요."));
    } finally {
      setSavingBranchId(null);
    }
  };

  return { editingBranch, savingBranchId, openEditor, closeEditor };
}

const ApiAcademyBranchManagePage = () => {
  const branchesQuery = useAcademyBranches();
  // 동만 연결된 지점의 상위 지역 이름을 보여 주려고 지역 목록도 받는다.
  const regions = useAcademyBranchRegions().data ?? NO_REGIONS;
  const editor = useBranchRegionEditor();
  // 닫히는 동안에도 제목이 비지 않도록 마지막으로 띄운 지점을 기억해 둔다.
  const [lastEditedBranch, setLastEditedBranch] = useState<AcademyBranchInfo | null>(null);
  if (editor.editingBranch !== null && editor.editingBranch !== lastEditedBranch) {
    setLastEditedBranch(editor.editingBranch);
  }
  const sheetBranch = editor.editingBranch ?? lastEditedBranch;

  return (
    <MySubPage title="지점 관리">
      <AcademyAsync
        query={branchesQuery}
        error={(error) => (
          <AcademyErrorRetryView
            message={apiErrorMessage(error, "지점 목록을 불러오지 못했어요.")}
            onRetry={() => void branchesQuery.refetch()}
          />
        )}
      >
        {(branches) =>
          branches.length === 0 ? (
            <AcademyEmptyMessage message="소속 지점이 없어요." />
          ) : (
            <ul className="flex flex-col gap-3 px-5 pb-6 pt-7">
              {branches.map((branch) => (
                <li key={branch.id}>
                  <BranchCard
                    branch={branch}
                    regionLabel={regionLabelOf(branch.region, regions)}
                    isSaving={editor.savingBranchId === branch.id}
                    onTap={() => editor.openEditor(branch)}
                  />
                </li>
              ))}
            </ul>
          )
        }
      </AcademyAsync>
      <BranchRegionSheet
        open={editor.editingBranch !== null}
        title={`${sheetBranch?.name ?? ""} 지역`}
        message="학부모가 지역으로 학원을 찾을 때 이 지역으로 검색돼요."
        noneLabel="지역 없음"
        current={currentSelectionOf(sheetBranch?.region)}
        onClose={(result) => void editor.closeEditor(result)}
      />
    </MySubPage>
  );
};

export default ApiAcademyBranchManagePage;
