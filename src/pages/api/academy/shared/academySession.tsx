// 학원 홈 정보(앱 academyHomeProvider)와 지점 선택 상태(앱 AcademyBranchSelection mixin), 권한 헬퍼.
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import {
  EMPTY_ACADEMY_HOME_MENUS,
  academyRoleLabel,
  fetchAcademyBranchRegions,
  fetchAcademyBranches,
  fetchAcademyHome,
  type AcademyBranch,
  type AcademyBranchInfo,
  type AcademyHome,
  type AcademyHomeMenus,
  type AcademyOrganization,
  type AcademyRegion,
} from "@/lib/api/academyHome";

/** 학원 영역 쿼리 키. 다른 영역은 `[...academyKeys.all, "<영역>", ...]` 형태로 자기 키를 만든다. */
export const academyKeys = {
  all: ["academy"] as const,
  /** GET /api/academy/home — 지점 전환·승인·알림 읽음 뒤 무효화한다. */
  home: ["academy", "home"] as const,
  /** GET /api/academy/branches */
  branches: ["academy", "branches"] as const,
  /** GET /api/academy/branches/regions */
  branchRegions: ["academy", "branchRegions"] as const,
};

/** 앱 FutureProvider 처럼 한 번 받은 홈 정보는 무효화할 때까지 그대로 쓴다. */
const HOME_QUERY_OPTIONS = { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } as const;

/** 앱 autoDispose provider 처럼 화면을 다시 열면 새로 불러온다. */
export const ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS = {
  staleTime: 0,
  gcTime: 0,
  retry: false,
  refetchOnWindowFocus: false,
} as const;

/** 로그인한 학원 스태프의 홈 정보(조직·현재 지점·지점 목록·역할·메뉴 권한·안 읽은 알림 수). */
export function useAcademyHome(): UseQueryResult<AcademyHome> {
  return useQuery({ queryKey: academyKeys.home, queryFn: fetchAcademyHome, ...HOME_QUERY_OPTIONS });
}

/** 홈 정보를 다시 불러오게 하는 함수(앱 `ref.invalidate(academyHomeProvider)`). 끝날 때까지 기다릴 수 있다. */
export function useInvalidateAcademyHome(): () => Promise<void> {
  const queryClient = useQueryClient();
  return useCallback(() => queryClient.invalidateQueries({ queryKey: academyKeys.home }), [queryClient]);
}

/** 소속 지점 목록(연결된 지역 포함). 앱 academyBranchesProvider */
export function useAcademyBranches(): UseQueryResult<AcademyBranchInfo[]> {
  return useQuery({
    queryKey: academyKeys.branches,
    queryFn: fetchAcademyBranches,
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });
}

/** 지점 설정용 지역 목록. 앱 academyBranchRegionsProvider */
export function useAcademyBranchRegions(): UseQueryResult<AcademyRegion[]> {
  return useQuery({
    queryKey: academyKeys.branchRegions,
    queryFn: fetchAcademyBranchRegions,
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });
}

type HomeOrNone = AcademyHome | null | undefined;

/** 서버가 정한 현재 지점 id: isCurrent 지점 → currentBranch → 지점이 하나뿐이면 그 지점. 없으면 null. */
export function academyDefaultBranchId(home: AcademyHome): number | null {
  const current = home.branches.find((branch) => branch.isCurrent);
  if (current) return current.id;
  return home.currentBranch?.id ?? (home.branches.length === 1 ? home.branches[0].id : null);
}

/** "학원명 지점명" (학원 정보가 없으면 지점명만) */
export function academyBranchLabel(organization: AcademyOrganization | null, branch: AcademyBranch): string {
  return organization === null ? branch.name : `${organization.name} ${branch.name}`;
}

/** 드롭다운 항목 문구(지점 순서대로) */
export function academyBranchLabels(home: HomeOrNone): string[] {
  if (!home) return [];
  return home.branches.map((branch) => academyBranchLabel(home.organization, branch));
}

/** 선택기에 보일 문구. 지점 목록에 없으면 홈의 현재 지점, 그것도 없으면 학원명(홈이 없으면 빈 문자열). */
export function academySelectedBranchLabel(home: HomeOrNone, branchId: number | null): string {
  if (!home) return "";
  const branch = home.branches.find((option) => option.id === branchId);
  if (branch) return academyBranchLabel(home.organization, branch);
  if (home.currentBranch && home.currentBranch.id === branchId) {
    return academyBranchLabel(home.organization, home.currentBranch);
  }
  return home.organization?.name ?? "";
}

/** 드롭다운에서 고른 문구의 지점 id (없으면 null) */
export function academyBranchIdForLabel(home: HomeOrNone, label: string): number | null {
  const index = academyBranchLabels(home).indexOf(label);
  return home && index >= 0 ? home.branches[index].id : null;
}

/** 지점이 2개 이상일 때만 바꿀 수 있다 */
export function canSwitchAcademyBranch(home: HomeOrNone): boolean {
  return (home?.branches.length ?? 0) > 1;
}

function isKnownBranch(home: AcademyHome, branchId: number | null): boolean {
  return branchId !== null && (home.branches.some((b) => b.id === branchId) || home.currentBranch?.id === branchId);
}

export interface AcademyBranchSelectionOptions {
  /** 처음 고를 지점(앱에서 화면이 initState 에 넣는 branchId). 없으면 홈의 현재 지점. */
  initialBranchId?: number | null;
  /** false 면 홈 정보로 지점을 정하지 않는다(앱에서 syncBranch 를 부르지 않는 경우: 수정 모드 등). 기본 true */
  sync?: boolean;
}

export interface AcademyBranchSelection {
  homeQuery: UseQueryResult<AcademyHome>;
  /** 홈 정보. 아직 못 받았으면 null */
  home: AcademyHome | null;
  /** 이 화면이 고른 지점 id. 목록 조회·등록 요청에 넘긴다. */
  branchId: number | null;
  setBranchId: (branchId: number | null) => void;
  /** 지점이 정해졌거나(홈 로드 성공) 지점 없이 진행하기로 했는지(홈 로드 실패). false 인 동안은 로딩을 보여 준다. */
  branchReady: boolean;
  /** 드롭다운 항목 문구 */
  branchLabels: string[];
  /** 선택기에 보일 문구 */
  selectedBranchLabel: string;
  canSwitchBranch: boolean;
  /** 드롭다운에서 고른 문구의 지점 id */
  branchIdForLabel: (label: string) => number | null;
  /** 드롭다운에서 고른 문구로 지점을 바꾼다. 모르는 문구면 그대로 둔다. */
  selectBranchLabel: (label: string) => void;
}

/**
 * 학원 화면 공용 지점 선택 상태(앱 AcademyBranchSelection mixin). 앱과 같이 **화면마다 따로** 갖는다.
 * 처음 값은 initialBranchId 또는 홈의 현재 지점. 홈 로드가 실패하면 지점 없이 진행하고,
 * 나중에 홈을 받았을 때 지점이 비어 있거나 홈에 없는 지점이면 다시 고른다.
 */
export function useAcademyBranchSelection(options: AcademyBranchSelectionOptions = {}): AcademyBranchSelection {
  const { initialBranchId = null, sync = true } = options;
  const homeQuery = useAcademyHome();
  const home = homeQuery.data ?? null;
  const [chosenBranchId, setChosenBranchId] = useState<number | null>(initialBranchId);

  const shouldResolve = sync && home !== null && !isKnownBranch(home, chosenBranchId);
  const branchId = shouldResolve ? academyDefaultBranchId(home) : chosenBranchId;

  // 홈으로 정한 지점을 상태에 굳혀, 이후 홈의 현재 지점이 바뀌어도 이 화면의 선택은 유지한다.
  useEffect(() => {
    if (shouldResolve) setChosenBranchId(branchId);
  }, [shouldResolve, branchId]);

  // 앱의 _branchReady 처럼 한 번 준비되면 홈을 다시 불러오는 동안에도 유지한다.
  const branchReadyRef = useRef(false);
  if (sync && (home !== null || homeQuery.isError)) branchReadyRef.current = true;

  const branchIdForLabel = useCallback((label: string) => academyBranchIdForLabel(home, label), [home]);
  const selectBranchLabel = useCallback(
    (label: string) => {
      const id = academyBranchIdForLabel(home, label);
      if (id !== null) setChosenBranchId(id);
    },
    [home],
  );

  return {
    homeQuery,
    home,
    branchId,
    setBranchId: setChosenBranchId,
    branchReady: branchReadyRef.current,
    branchLabels: academyBranchLabels(home),
    selectedBranchLabel: academySelectedBranchLabel(home, branchId),
    canSwitchBranch: canSwitchAcademyBranch(home),
    branchIdForLabel,
    selectBranchLabel,
  };
}

export interface AcademyCurrentBranch {
  /** 서버에 저장된 현재 지점(홈에서 전환한 지점). 없으면 null */
  branchId: number | null;
  branch: AcademyBranch | null;
  organization: AcademyOrganization | null;
  /** "학원명 지점명" */
  label: string;
}

/** 서버에 저장된 현재 지점(홈 화면에서 고른 지점). 화면 간에 공유되는 값은 이것뿐이다. */
export function useAcademyBranch(): AcademyCurrentBranch {
  const home = useAcademyHome().data ?? null;
  if (home === null) return { branchId: null, branch: null, organization: null, label: "" };
  const branchId = academyDefaultBranchId(home);
  const branch =
    home.branches.find((option) => option.id === branchId) ??
    (home.currentBranch?.id === branchId ? home.currentBranch : null);
  return {
    branchId,
    branch,
    organization: home.organization,
    label: academySelectedBranchLabel(home, branchId),
  };
}

export interface AcademyPermissions {
  /** `CEO` / `MASTER` / `TEACHER` 등. 소속이 없으면 null */
  role: string | null;
  /** 원장 / 부원장 / 강사. 모르는 역할이면 null */
  roleLabel: string | null;
  isCeo: boolean;
  isMaster: boolean;
  /** 강사는 수강 신청 승인·지점 지역 설정을 할 수 없다(서버 403). */
  isTeacher: boolean;
  /** 역할별 메뉴 노출 여부 (`chat` 은 CEO/MASTER 만 true). 홈을 못 받았으면 모두 false */
  menus: AcademyHomeMenus;
  /** 소속 학원이 있는지(온보딩 완료) */
  hasOrganization: boolean;
  /** 서비스 관리자 승인 여부 */
  isVerified: boolean;
}

/** 홈 정보에서 권한을 읽는다. 홈이 없으면 권한 없음으로 본다. */
export function academyPermissions(home: HomeOrNone): AcademyPermissions {
  const role = home?.user.role ?? null;
  return {
    role,
    roleLabel: academyRoleLabel(role),
    isCeo: role === "CEO",
    isMaster: role === "MASTER",
    isTeacher: role === "TEACHER",
    menus: home?.menus ?? EMPTY_ACADEMY_HOME_MENUS,
    hasOrganization: Boolean(home?.organization),
    isVerified: home?.organization?.isVerified ?? false,
  };
}

/** 현재 로그인한 학원 스태프의 역할·메뉴 권한 */
export function useAcademyPermissions(): AcademyPermissions {
  return academyPermissions(useAcademyHome().data);
}
