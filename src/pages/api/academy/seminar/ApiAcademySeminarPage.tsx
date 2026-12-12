// 앱 seminar/academy_seminar_page.dart: 설명회 관리 화면 (Figma: 01 · ACA-SM · 설명회 목록)
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import seminarCodeIcon from "@/assets/app/academy/seminar_code.png";
import seminarCouponIcon from "@/assets/app/academy/seminar_coupon.png";
import seminarDeleteIcon from "@/assets/app/academy/seminar_delete.png";
import seminarEditIcon from "@/assets/app/academy/seminar_edit.png";
import seminarFinishIcon from "@/assets/app/academy/seminar_finish.png";
import seminarParticipantIcon from "@/assets/app/academy/seminar_participant.png";
import {
  academySeminarKeys,
  closeAcademySeminar,
  deleteAcademySeminar,
  fetchAcademySeminars,
  isAcademySeminarClosed,
  type AcademySeminar,
} from "@/lib/api/academySeminar";
import {
  ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  AcademyBranchSelectorSection,
  AcademyHeaderIconButton,
  AcademyInlineAsync,
  AcademyLoadingView,
  AcademyPageFrame,
  AcademyPageHeader,
  AcademyPalette,
  acaText,
  useAcademyBranchSelection,
  useAcademyOverlays,
  useRunListAction,
  type AcademyActionItem,
} from "@/pages/api/academy/shared";
import { groupSeminarsByMonth, visibleSeminarItems, type SeminarStatus } from "./listModel";
import { SeminarFilterBar, SeminarTimeline } from "./listParts";

const SEMINARS_PATH = "/admin/seminars";
/** 구분선 1px 은 48px 바 아래에 따로 붙는다. */
const HEADER_HEIGHT_PX = 49;
const PROCESSING_MESSAGE = "처리 중이에요. 잠시 후 다시 시도해 주세요.";

interface SeminarRequest {
  request: () => Promise<void>;
  success: string;
}

const ApiAcademySeminarPage = () => {
  const navigate = useNavigate();
  const branch = useAcademyBranchSelection();
  const { overlays, showAcademyActionSheet, showAcademyDeleteConfirm } = useAcademyOverlays();
  const runListAction = useRunListAction();
  /** 상태 필터 — null 이면 '전체' */
  const [filter, setFilter] = useState<SeminarStatus | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  /** 진행 종료·삭제 요청 중 */
  const [isProcessing, setIsProcessing] = useState(false);
  const processingRef = useRef(false);
  const branchIdRef = useRef(branch.branchId);
  branchIdRef.current = branch.branchId;
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const listQuery = useQuery({
    queryKey: academySeminarKeys.list(branch.branchId),
    queryFn: () => fetchAcademySeminars(branch.branchId),
    enabled: branch.branchReady,
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });

  const run = async ({ request, success }: SeminarRequest) => {
    if (processingRef.current) return;
    const selectedBranchId = branch.branchId;
    processingRef.current = true;
    setIsProcessing(true);
    // 새 목록이 올 때까지 다른 요청을 막는다. 그사이 지점을 바꿨으면 기다리지 않는다.
    await runListAction({
      listQueryKey: academySeminarKeys.list(selectedBranchId),
      request,
      successMessage: success,
      shouldWaitRefresh: () => selectedBranchId === branchIdRef.current,
    });
    processingRef.current = false;
    if (mountedRef.current) setIsProcessing(false);
  };

  const closeSeminar = async (seminar: AcademySeminar) => {
    const confirmed = await showAcademyDeleteConfirm({
      title: "설명회를 종료할까요?",
      message: "종료하면 더 이상 신청을 받지 않아요.",
      confirmLabel: "종료",
    });
    if (!confirmed || !mountedRef.current) return;
    await run({ request: () => closeAcademySeminar(seminar.id), success: "설명회를 종료했어요" });
  };

  const deleteSeminar = async (seminar: AcademySeminar) => {
    const confirmed = await showAcademyDeleteConfirm({
      title: "설명회를 삭제할까요?",
      message: "삭제한 설명회는 되돌릴 수 없어요.",
    });
    if (!confirmed || !mountedRef.current) return;
    await run({ request: () => deleteAcademySeminar(seminar.id), success: "설명회를 삭제했어요" });
  };

  const actionItems = (seminar: AcademySeminar): AcademyActionItem[] => {
    const base = `${SEMINARS_PATH}/${seminar.id}`;
    // 앱이 화면 인자로 넘기던 값. 받는 화면은 새로고침하면 id 로 다시 조회한다.
    const { title, checkInCode } = seminar;
    return [
      { asset: seminarEditIcon, label: "수정하기", onTap: () => navigate(`${base}/edit`, { state: { seminar } }) },
      {
        asset: seminarParticipantIcon,
        label: "신청자 관리",
        onTap: () => navigate(`${base}/applicants`, { state: { title } }),
      },
      {
        asset: seminarCodeIcon,
        label: "체크인 코드",
        onTap: () => navigate(`${base}/checkin`, { state: { code: checkInCode, seminarTitle: title } }),
      },
      {
        asset: seminarCouponIcon,
        label: "참석자 혜택",
        onTap: () => navigate(`${base}/benefits`, { state: { seminarTitle: title } }),
      },
      ...(isAcademySeminarClosed(seminar)
        ? []
        : [{ asset: seminarFinishIcon, label: "진행 종료", onTap: () => void closeSeminar(seminar) }]),
      { asset: seminarDeleteIcon, label: "삭제하기", isDestructive: true, onTap: () => void deleteSeminar(seminar) },
    ];
  };

  const showActionSheet = (seminar: AcademySeminar) => {
    if (isProcessing) {
      toast(PROCESSING_MESSAGE);
      return;
    }
    showAcademyActionSheet({ title: seminar.title, items: actionItems(seminar) });
  };

  const openCreateForm = () => {
    const query = branch.branchId === null ? "" : `?branchId=${branch.branchId}`;
    navigate(`${SEMINARS_PATH}/new${query}`);
  };

  const renderList = (seminars: AcademySeminar[]) => {
    const now = new Date();
    const groups = groupSeminarsByMonth(visibleSeminarItems(seminars, filter, now), now);
    if (groups.length === 0) {
      return (
        <p className="pt-10 text-center" style={acaText(14, 500, AcademyPalette.textMuted)}>
          설명회가 없습니다
        </p>
      );
    }
    return <SeminarTimeline groups={groups} onTap={showActionSheet} />;
  };

  return (
    <AcademyPageFrame onClick={() => setIsDropdownOpen(false)}>
      <AcademyPageHeader
        title="설명회"
        height={HEADER_HEIGHT_PX}
        trailing={<AcademyHeaderIconButton label="설명회 등록" icon={<Plus size={24} />} onTap={openCreateForm} />}
      />
      {!branch.branchReady ? (
        <AcademyLoadingView />
      ) : (
        <div className="px-5 pb-6 pt-4">
          <AcademyBranchSelectorSection
            selected={branch.selectedBranchLabel}
            branches={branch.branchLabels}
            canSwitch={branch.canSwitchBranch}
            isOpen={isDropdownOpen}
            onToggle={() => setIsDropdownOpen(branch.canSwitchBranch && !isDropdownOpen)}
            onSelect={(label) => {
              branch.selectBranchLabel(label);
              setIsDropdownOpen(false);
            }}
          >
            <div className="mt-4">
              <SeminarFilterBar filter={filter} onSelect={setFilter} />
            </div>
            <div className="mt-5">
              <AcademyInlineAsync query={listQuery} errorMessage="설명회 목록을 불러오지 못했어요.">
                {renderList}
              </AcademyInlineAsync>
            </div>
          </AcademyBranchSelectorSection>
        </div>
      )}
      {overlays}
    </AcademyPageFrame>
  );
};

export default ApiAcademySeminarPage;
