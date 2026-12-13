// 학원 계정으로 로그인했을 때의 채팅 탭 (앱 features/academy/presentation/chat/academy_chat_tab_page.dart).
// 내가 담당하는 채팅방만 보여 준다. 학원 홈에서 열리는 채팅 관리(ApiAcademyChatManagePage)와는 다른 화면이다.
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import FilterChip from "@/components/app/FilterChip";
import { AcademyParentAvatar, ChatUnreadBadge, TintedIcon } from "@/components/app/chat/ChatParts";
import { formatChatListTime } from "@/components/app/chat/chatFormat";
import alarmOffIcon from "@/assets/app/chat/alarm-no.png";
import pinIcon from "@/assets/app/chat/pin.png";
import chatTabIcon from "@/assets/app/tabbar/chat.png";
import {
  fetchAcademyChatRooms,
  fetchAcademyChatViewer,
  isAcademyChatRoomInBranch,
  type AcademyChatRoomSummary,
} from "@/lib/api/academyChat";
import { apiErrorMessage } from "@/lib/api/client";
import ChatSwipeRow from "@/pages/api/chat/ChatSwipeRow";
import {
  ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  AcademyAsync,
  AcademyBranchDropdownList,
  AcademyBranchSelector,
  AcademyErrorRetryView,
  AcademyFillScrollView,
  AcademyLoadingView,
  AcademyPageFrame,
  useAcademyBranchSelection,
  useAcademyOverlays,
} from "@/pages/api/academy/shared";
import { AcademyChatProfileAvatar, ChatUnreadDot } from "./parts";
import { academyChatRoomPath, academyChatRoomRouteState } from "./roomRoute";
import { academyChatKeys } from "./useAcademyChatRoom";
import { useAcademyChatRoomActions } from "./useAcademyChatRoomActions";

const AVATAR_SIZE = 48;
const EMPTY_ICON_SIZE = 56;
const VIEWER_QUERY_OPTIONS = { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } as const;

const FILTERS: readonly { label: string; unreadOnly: boolean }[] = [
  { label: "전체", unreadOnly: false },
  { label: "미응답", unreadOnly: true },
];

interface RoomContentProps {
  room: AcademyChatRoomSummary;
  isPinned: boolean;
  isMuted: boolean;
}

/** 안 읽은 개수가 오면 숫자로, 개수가 없는 응답이면 미응답 점으로 보여 준다. */
const RoomBadge = ({ room }: { room: AcademyChatRoomSummary }) => {
  if (room.unreadCount !== null) return room.unreadCount > 0 ? <ChatUnreadBadge count={room.unreadCount} /> : null;
  return room.hasUnread ? <ChatUnreadDot /> : null;
};

/** 목록 한 줄 내용 (앱 ChatRoomListTile: 아바타 · 제목 · 상태 아이콘 · 시각 · 미리보기 · 안읽음 표시) */
const RoomContent = ({ room, isPinned, isMuted }: RoomContentProps) => (
  <div className="flex items-center gap-3.5 px-5 py-3">
    <AcademyChatProfileAvatar
      imageUrl={room.parentProfileImageUrl}
      size={AVATAR_SIZE}
      fallback={<AcademyParentAvatar name={room.parentInitial} size={AVATAR_SIZE} />}
    />
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-1.5">
        <div className="flex min-w-0 flex-1 items-center">
          <p className="min-w-0 truncate text-title-md font-medium text-app-gray-900">{room.parentName}</p>
          {isMuted && <img src={alarmOffIcon} alt="알림 꺼짐" className="ml-1 h-4 w-4 shrink-0" />}
          {isPinned && <img src={pinIcon} alt="고정됨" className="ml-1 h-4 w-4 shrink-0" />}
        </div>
        <span className="shrink-0 text-body-sm text-app-gray-600">{formatChatListTime(room.lastMessageAt)}</span>
      </div>
      <div className="mt-0.5 flex items-center gap-2">
        <p className="min-w-0 flex-1 truncate text-body-sm font-medium text-app-gray-600">{room.lastMessage}</p>
        <RoomBadge room={room} />
      </div>
    </div>
  </div>
);

const EmptyRooms = () => (
  <div className="flex flex-1 flex-col items-center justify-center px-10 pb-[60px] text-center">
    <TintedIcon src={chatTabIcon} size={EMPTY_ICON_SIZE} className="bg-app-gray-300" />
    <p className="mt-4 text-title-md font-medium text-app-gray-900">아직 채팅방이 없어요</p>
    <p className="mt-1.5 text-body-md text-app-gray-500">학부모가 상담을 시작하면 채팅방이 표시됩니다</p>
  </div>
);

/** 고정한 방을 위로 올리되, 나머지 순서(최신 메시지 순)는 그대로 둔다. */
function pinnedFirst(
  rooms: readonly AcademyChatRoomSummary[],
  isPinned: (room: AcademyChatRoomSummary) => boolean,
): AcademyChatRoomSummary[] {
  return [...rooms.filter(isPinned), ...rooms.filter((room) => !isPinned(room))];
}

const ApiAcademyChatTabPage = () => {
  const navigate = useNavigate();
  const branch = useAcademyBranchSelection();
  const { overlays, showAcademyDeleteConfirm } = useAcademyOverlays();
  /** 미응답 방만 보기 */
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  /** 스와이프가 열린 방. 한 번에 하나만 연다. */
  const [openSwipeRoomId, setOpenSwipeRoomId] = useState<number | null>(null);

  // 내 id 없이는 방 목록을 조회하지 않는다.
  const viewerQuery = useQuery({
    queryKey: academyChatKeys.viewer,
    queryFn: fetchAcademyChatViewer,
    ...VIEWER_QUERY_OPTIONS,
  });
  const staffId = viewerQuery.data?.userId ?? null;
  const roomsQuery = useQuery({
    queryKey: [...academyChatKeys.rooms, staffId, unreadOnly],
    queryFn: () => fetchAcademyChatRooms({ staffId, unreadOnly }),
    enabled: viewerQuery.data !== undefined && branch.branchReady,
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });

  const closeSwipe = () => setOpenSwipeRoomId(null);
  const actions = useAcademyChatRoomActions({
    roomsQuery,
    queryId: `${staffId ?? ""}:${unreadOnly}`,
    confirmLeave: () =>
      showAcademyDeleteConfirm({ title: "채팅방 나가기", message: "이 채팅방에서 나가시겠어요?", confirmLabel: "나가기" }),
    closeSwipe,
  });

  const selectUnreadOnly = (next: boolean) => {
    setUnreadOnly(next);
    setIsDropdownOpen(false);
    closeSwipe();
  };

  const openRoom = (room: AcademyChatRoomSummary) => {
    setIsDropdownOpen(false);
    closeSwipe();
    // 돌아오면 이 화면이 다시 만들어지며 목록을 새로 불러온다(읽음·마지막 메시지 반영).
    navigate(academyChatRoomPath(room.id), { state: academyChatRoomRouteState(room) });
  };

  const renderRoomList = (allRooms: AcademyChatRoomSummary[]) => {
    const rooms = allRooms.filter(
      (room) => isAcademyChatRoomInBranch(room, branch.branchId) && !actions.hiddenRoomIds.has(room.id),
    );
    if (rooms.length === 0) {
      return (
        <AcademyFillScrollView>
          <EmptyRooms />
        </AcademyFillScrollView>
      );
    }
    return (
      <ul className="flex flex-col gap-1 pb-4">
        {pinnedFirst(rooms, actions.isPinned).map((room) => (
          <li key={room.id}>
            <ChatSwipeRow
              isOpen={openSwipeRoomId === room.id}
              isAlarmOn={!actions.isMuted(room)}
              isPinned={actions.isPinned(room)}
              onOpen={() => {
                setOpenSwipeRoomId(room.id);
                setIsDropdownOpen(false);
              }}
              onClose={() => setOpenSwipeRoomId((current) => (current === room.id ? null : current))}
              onTap={() => openRoom(room)}
              onToggleAlarm={() => void actions.toggleMute(room)}
              onTogglePin={() => void actions.togglePin(room)}
              onLeave={() => void actions.leaveRoom(room)}
            >
              <RoomContent room={room} isPinned={actions.isPinned(room)} isMuted={actions.isMuted(room)} />
            </ChatSwipeRow>
          </li>
        ))}
      </ul>
    );
  };

  const renderBody = () => (
    <div className="relative flex flex-1 flex-col">
      <div className="px-5 pt-2">
        <AcademyBranchSelector
          label={branch.selectedBranchLabel}
          canSwitch={branch.canSwitchBranch}
          isOpen={isDropdownOpen}
          onTap={() => {
            setIsDropdownOpen(branch.canSwitchBranch && !isDropdownOpen);
            closeSwipe();
          }}
        />
      </div>
      <div className="flex gap-1.5 overflow-x-auto px-5 pb-3 pt-6 [scrollbar-width:none]">
        {FILTERS.map((filter) => (
          <FilterChip
            key={filter.label}
            selected={unreadOnly === filter.unreadOnly}
            onClick={() => selectUnreadOnly(filter.unreadOnly)}
            className="h-[26px]"
          >
            {filter.label}
          </FilterChip>
        ))}
      </div>
      <AcademyAsync
        query={roomsQuery}
        error={(error) => (
          <AcademyErrorRetryView
            message={apiErrorMessage(error, "채팅방 목록을 불러오지 못했어요.")}
            onRetry={() => void roomsQuery.refetch()}
          />
        )}
      >
        {renderRoomList}
      </AcademyAsync>
      {isDropdownOpen && branch.canSwitchBranch && (
        <div className="absolute inset-x-5 top-[63px] z-20">
          <AcademyBranchDropdownList
            branches={branch.branchLabels}
            selected={branch.selectedBranchLabel}
            onSelect={(label) => {
              branch.selectBranchLabel(label);
              setIsDropdownOpen(false);
              closeSwipe();
            }}
          />
        </div>
      )}
    </div>
  );

  const renderContent = () => {
    if (viewerQuery.data === undefined) {
      if (viewerQuery.isError && !viewerQuery.isFetching) {
        return (
          <AcademyErrorRetryView
            message={apiErrorMessage(viewerQuery.error, "내 정보를 불러오지 못했어요.")}
            onRetry={() => void viewerQuery.refetch()}
          />
        );
      }
      return <AcademyLoadingView />;
    }
    return branch.branchReady ? renderBody() : <AcademyLoadingView />;
  };

  return (
    <AcademyPageFrame className="pb-28" onClick={() => setIsDropdownOpen(false)}>
      <header className="flex min-h-[56px] items-center py-2.5 pl-5 pr-4">
        <h1 className="text-headline font-semibold text-app-text">채팅</h1>
      </header>
      {renderContent()}
      {overlays}
      <AdminBottomNavigation />
    </AcademyPageFrame>
  );
};

export default ApiAcademyChatTabPage;
