// 앱 features/academy/presentation/home/academy_home_page.dart: 학원 계정 홈 탭.
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import { switchAcademyBranch, type AcademyBranch, type AcademyBranchOption, type AcademyHome } from "@/lib/api/academyHome";
import { apiErrorMessage } from "@/lib/api/client";
import textLogo from "@/assets/app/common/textlogo-black.png";
import bellIcon from "@/assets/app/common/bell.png";
import {
  AcademyAsync,
  AcademyBranchSelector,
  AcademyDropdownItem,
  AcademyLoadingView,
  AcademyPageFrame,
  academyKeys,
  useAcademyHome,
} from "../shared";
import { AcademyManagementSection } from "./AcademyManagementSection";

const NOTIFICATIONS_PATH = "/admin/notifications";
const HOME_ERROR_MESSAGE = "정보를 불러오지 못했어요.";
const SWITCH_ERROR_MESSAGE = "지점을 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.";

interface HomeHeaderProps {
  unreadCount: number;
  onOpenNotifications: () => void;
}

const HomeHeader = ({ unreadCount, onOpenNotifications }: HomeHeaderProps) => (
  <header className="flex items-center justify-between px-5 pb-5 pt-3">
    <img src={textLogo} alt="10TO10" className="h-[22px] w-auto object-contain" />
    <button type="button" aria-label="알림" onClick={onOpenNotifications} className="relative h-6 w-6">
      <img src={bellIcon} alt="" className="h-6 w-6" />
      {unreadCount > 0 && <span className="absolute right-0 top-0 h-1.5 w-1.5 rounded-full bg-app-error" />}
    </button>
  </header>
);

const HomeError = ({ error, onRetry }: { error: unknown; onRetry: () => void }) => (
  <div className="flex flex-col items-center px-5 py-20">
    <p className="text-center text-title-md text-app-gray-700">{apiErrorMessage(error, HOME_ERROR_MESSAGE)}</p>
    <button type="button" onClick={onRetry} className="mt-4 h-10 px-3 text-body-md font-medium text-app-green2">
      다시 시도
    </button>
  </div>
);

interface BranchDropdownProps {
  organizationName: string;
  branches: readonly AcademyBranchOption[];
  selectedId: number | null;
  onSelect: (branch: AcademyBranchOption) => void;
}

const BranchDropdown = ({ organizationName, branches, selectedId, onSelect }: BranchDropdownProps) => (
  <div
    role="listbox"
    className="absolute inset-x-5 top-[55px] z-20 overflow-hidden rounded-[14px] bg-white shadow-[0_6px_16px_rgba(0,0,0,0.08)]"
  >
    {branches.map((branch) => (
      <AcademyDropdownItem
        key={branch.id}
        label={`${organizationName} ${branch.name}`}
        isSelected={branch.id === selectedId}
        onTap={() => onSelect(branch)}
      />
    ))}
  </div>
);

/** 지점 전환 상태(낙관적 표시 포함)와 전환 요청 */
function useBranchSwitch(closeDropdown: () => void) {
  const queryClient = useQueryClient();
  /** 전환 요청 중 낙관적으로 표시할 지점. null 이면 서버 값을 따른다. */
  const [pendingBranchId, setPendingBranchId] = useState<number | null>(null);
  /**
   * 전환은 저장됐지만 재조회가 실패했을 때의 (갱신 전) 홈 데이터.
   * 화면 데이터가 이 값 그대로인 동안만 pendingBranchId 를 계속 표시한다.
   */
  const [staleHome, setStaleHome] = useState<AcademyHome | null>(null);
  /** 전환 요청 중에는 드롭다운을 잠가 중복 요청을 막는다. */
  const [isSwitching, setIsSwitching] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  /** 표시할 지점: 전환 중인 지점 → 서버의 현재 지점 → currentBranch 순. */
  const selectedBranch = (home: AcademyHome): AcademyBranch | null => {
    if (pendingBranchId !== null && (isSwitching || home === staleHome)) {
      const pending = home.branches.find((branch) => branch.id === pendingBranchId);
      if (pending) return pending;
    }
    return home.branches.find((branch) => branch.isCurrent) ?? home.currentBranch;
  };

  const switchBranch = async (branch: AcademyBranchOption) => {
    if (isSwitching) return;
    const previousHome = queryClient.getQueryData<AcademyHome>(academyKeys.home) ?? null;
    closeDropdown();
    setPendingBranchId(branch.id);
    setStaleHome(null);
    setIsSwitching(true);
    try {
      await switchAcademyBranch(branch.id);
    } catch (error) {
      // 전환 자체가 실패했을 때만 이전 지점으로 되돌리고 알린다.
      if (!mountedRef.current) return;
      toast(apiErrorMessage(error, SWITCH_ERROR_MESSAGE));
      setPendingBranchId(null);
      setIsSwitching(false);
      return;
    }
    if (!mountedRef.current) return;

    let refreshed = true;
    try {
      await queryClient.refetchQueries({ queryKey: academyKeys.home }, { throwOnError: true });
    } catch {
      // 서버에는 저장됐으므로 새 지점을 그대로 보여 주고, 다음 조회 성공 때 맞춘다.
      refreshed = false;
    }
    if (!mountedRef.current) return;
    setIsSwitching(false);
    if (refreshed) setPendingBranchId(null);
    else setStaleHome(previousHome);
  };

  return { isSwitching, selectedBranch, switchBranch };
}

const ApiAcademyHomePage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const homeQuery = useAcademyHome();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const { isSwitching, selectedBranch, switchBranch } = useBranchSwitch(() => setIsDropdownOpen(false));

  const openNotifications = () => {
    // 읽음 처리로 배지가 바뀌었을 수 있으니, 돌아왔을 때 홈을 다시 불러오도록 표시만 해 둔다.
    void queryClient.invalidateQueries({ queryKey: academyKeys.home, refetchType: "none" });
    navigate(NOTIFICATIONS_PATH);
  };

  const renderBody = (home: AcademyHome) => {
    const organizationName = home.organization?.name ?? "";
    const selected = selectedBranch(home);
    const canChooseBranch = home.branches.length > 1;
    return (
      <div className="relative px-5">
        <AcademyBranchSelector
          label={selected === null ? organizationName : `${organizationName} ${selected.name}`}
          canSwitch={canChooseBranch}
          isOpen={isDropdownOpen}
          onTap={() => {
            if (!canChooseBranch || isSwitching) return;
            setIsDropdownOpen((open) => !open);
          }}
        />
        <div className="mt-7">
          <AcademyManagementSection menus={home.menus} />
        </div>
        {isDropdownOpen && (
          <BranchDropdown
            organizationName={organizationName}
            branches={home.branches}
            selectedId={selected?.id ?? null}
            onSelect={(branch) => {
              if (branch.id === selected?.id) setIsDropdownOpen(false);
              else void switchBranch(branch);
            }}
          />
        )}
      </div>
    );
  };

  return (
    <AcademyPageFrame className="pb-28" onClick={() => setIsDropdownOpen(false)}>
      <HomeHeader unreadCount={homeQuery.data?.unreadNotificationCount ?? 0} onOpenNotifications={openNotifications} />
      <AcademyAsync
        query={homeQuery}
        loading={() => <AcademyLoadingView className="flex-none py-20" />}
        error={(error) => <HomeError error={error} onRetry={() => void homeQuery.refetch()} />}
      >
        {renderBody}
      </AcademyAsync>
      <AdminBottomNavigation />
    </AcademyPageFrame>
  );
};

export default ApiAcademyHomePage;
