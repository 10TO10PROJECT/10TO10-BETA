// 학원 채팅 관리 화면 (앱 features/academy/presentation/chat/academy_chat_page.dart,
// Figma: T1 · ACA-CM2 · 채팅 관리 메인). 담당 스태프·미응답으로 걸러 학원의 모든 채팅방을 본다.
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { AcademyInitialAvatar, ChatUnreadBadge } from "@/components/app/chat/ChatParts";
import { formatChatListTime } from "@/components/app/chat/chatFormat";
import commentIcon from "@/assets/app/community/comment.png";
import {
  fetchAcademyChatRooms,
  fetchAcademyChatStaff,
  isAcademyChatRoomInBranch,
  type AcademyChatRoomSummary,
} from "@/lib/api/academyChat";
import { apiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import {
  ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  AcademyAsync,
  AcademyBranchDropdownList,
  AcademyBranchSelector,
  AcademyDashedBorder,
  AcademyErrorRetryView,
  AcademyFillScrollView,
  AcademyLoadingView,
  AcademyPageFrame,
  AcademyPalette,
  AcademyTintedIcon,
  AcademyTitleBar,
  AcademyUnreadSegmentFilter,
  useAcademyBranchSelection,
} from "@/pages/api/academy/shared";
import { AcademyChatProfileAvatar, ChatUnreadDot } from "./parts";
import { academyChatRoomPath, academyChatRoomRouteState } from "./roomRoute";
import { academyChatKeys } from "./useAcademyChatRoom";

const ROOM_AVATAR_SIZE = 44;
const ROOM_AVATAR_FONT_SIZE = 15;
const CHIP_AVATAR_SIZE = 24;
const CHIP_AVATAR_FONT_SIZE = 11;
const UNREAD_DOT_SIZE = 10;
const EMPTY_ICON_SIZE = 24;

const firstCharacter = (text: string): string => Array.from(text)[0] ?? "";

interface ManagerChipProps {
  label: string;
  /** 아바타 이니셜 — 없으면 텍스트만 표시한다('전체 보기'). */
  initial?: string;
  isSelected: boolean;
  onTap: () => void;
}

/** 담당자 필터 칩 (아바타 + 이름) */
const ManagerChip = ({ label, initial, isSelected, onTap }: ManagerChipProps) => (
  <button
    type="button"
    aria-pressed={isSelected}
    onClick={onTap}
    className={cn(
      "box-border flex h-[34px] shrink-0 items-center rounded-full border text-[12px] font-medium leading-none",
      initial === undefined ? "px-3" : "pl-1 pr-3",
      isSelected ? "border-app-main bg-app-main text-white" : "border-app-gray-300 bg-white text-app-gray-600",
    )}
  >
    {initial !== undefined && (
      <span className="mr-1.5">
        <AcademyInitialAvatar name={initial} size={CHIP_AVATAR_SIZE} fontSize={CHIP_AVATAR_FONT_SIZE} />
      </span>
    )}
    {label}
  </button>
);

/** 지점 / 담당자 태그 */
const Tag = ({ label, className }: { label: string; className: string }) => (
  <span className={cn("flex h-[18px] items-center rounded px-1.5 text-[10px] font-bold leading-none", className)}>
    {label}
  </span>
);

const RoomAvatar = ({ room }: { room: AcademyChatRoomSummary }) => (
  <div className="relative h-[46px] w-[46px] shrink-0">
    <AcademyChatProfileAvatar
      imageUrl={room.parentProfileImageUrl}
      size={ROOM_AVATAR_SIZE}
      fallback={<AcademyInitialAvatar name={room.parentInitial} size={ROOM_AVATAR_SIZE} fontSize={ROOM_AVATAR_FONT_SIZE} />}
    />
    {/* 안 읽은 개수가 없는 응답이면 미응답 여부를 점으로만 보여 준다. */}
    {room.unreadCount === null && room.hasUnread && (
      <ChatUnreadDot
        size={UNREAD_DOT_SIZE}
        color={AcademyPalette.unread}
        border="2px solid #FFFFFF"
        className="absolute left-9 top-0"
      />
    )}
  </div>
);

interface ChatRoomTileProps {
  room: AcademyChatRoomSummary;
  onTap: () => void;
}

/** 채팅방 한 줄. 안읽은 방은 이름/미리보기를 진하게, 읽은 방은 전체를 흐리게 표시한다. */
const ChatRoomTile = ({ room, onTap }: ChatRoomTileProps) => {
  const { hasUnread } = room;
  const hasBranch = room.branchName.length > 0;
  const hasStaff = room.staffName.length > 0;
  const unreadCount = room.unreadCount ?? 0;
  const strongOrMuted = hasUnread ? "font-bold text-app-text" : "text-app-gray-500";

  return (
    <button
      type="button"
      onClick={onTap}
      className="flex w-full items-center gap-3 border-b border-app-gray-100 py-3.5 text-left"
    >
      <RoomAvatar room={room} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className={cn("min-w-0 flex-1 truncate text-[14px] leading-normal", strongOrMuted, !hasUnread && "font-medium")}>
            {room.parentName}
          </p>
          <span className={cn("shrink-0 text-[11px] leading-normal", hasUnread ? "font-bold text-app-error" : "text-app-gray-500")}>
            {formatChatListTime(room.lastMessageAt)}
          </span>
        </div>
        <div className="mt-[3px] flex items-center gap-2">
          <p className={cn("min-w-0 flex-1 truncate text-[12.5px] leading-normal", strongOrMuted)}>{room.lastMessage}</p>
          {unreadCount > 0 && <ChatUnreadBadge count={unreadCount} />}
        </div>
        {(hasBranch || hasStaff) && (
          <div className="mt-1.5 flex gap-[5px]">
            {hasBranch && <Tag label={room.branchName} className="bg-app-purple-bg text-app-purple" />}
            {hasStaff && <Tag label={room.staffName} className="bg-app-gray-100 text-app-gray-600" />}
          </div>
        )}
      </div>
    </button>
  );
};

/** 목록이 비었을 때의 안내 블록 (Figma: T3 · ACA-CM2 · 미응답 없음) */
const EmptyRooms = ({ unreadOnly }: { unreadOnly: boolean }) => {
  const title = unreadOnly ? "미응답 채팅이 없습니다" : "채팅이 없습니다";
  const description = unreadOnly ? "모든 문의에 응답을 완료했어요" : "아직 도착한 문의가 없어요";
  return (
    <div className="px-4 pt-5">
      <AcademyDashedBorder color={AcademyPalette.dragHandle} radius={14}>
        <div className="flex flex-col items-center rounded-[14px] bg-app-gray-50 px-4 py-9">
          <div className="box-border flex h-14 w-14 items-center justify-center rounded-[14px] border border-app-gray-100 bg-white">
            <AcademyTintedIcon asset={commentIcon} size={EMPTY_ICON_SIZE} color={AcademyPalette.textMuted} />
          </div>
          <p className="mt-2 text-[13.5px] font-bold leading-normal text-app-text">{title}</p>
          <p className="mt-2 text-center text-[12px] leading-normal text-app-gray-600">{description}</p>
        </div>
      </AcademyDashedBorder>
    </div>
  );
};

const ApiAcademyChatManagePage = () => {
  const navigate = useNavigate();
  const branch = useAcademyBranchSelection();
  /** 담당 스태프 필터 — null 이면 '전체 보기' */
  const [staffId, setStaffId] = useState<number | null>(null);
  /** 미응답 방만 보기 */
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // 스태프 목록을 못 불러왔거나 불러오는 중이면 '전체 보기'만 보여 준다.
  const staffQuery = useQuery({
    queryKey: academyChatKeys.staff,
    queryFn: fetchAcademyChatStaff,
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });
  const staff = staffQuery.data ?? [];
  const roomsQuery = useQuery({
    queryKey: [...academyChatKeys.rooms, staffId, unreadOnly],
    queryFn: () => fetchAcademyChatRooms({ staffId, unreadOnly }),
    enabled: branch.branchReady,
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });

  const selectStaff = (next: number | null) => {
    setStaffId(next);
    setIsDropdownOpen(false);
  };

  const openRoom = (room: AcademyChatRoomSummary) => {
    setIsDropdownOpen(false);
    // 참여하지 않은 방이면 채팅방 본문에 서버 오류 메시지가 보인다.
    // 돌아오면 이 화면이 다시 만들어지며 목록을 새로 불러온다(읽음·마지막 메시지 반영).
    navigate(academyChatRoomPath(room.id), { state: academyChatRoomRouteState(room) });
  };

  const renderRoomList = (allRooms: AcademyChatRoomSummary[]) => {
    const rooms = allRooms.filter((room) => isAcademyChatRoomInBranch(room, branch.branchId));
    if (rooms.length === 0) return <EmptyRooms unreadOnly={unreadOnly} />;
    return (
      <div className="px-4">
        {rooms.map((room) => (
          <ChatRoomTile key={room.id} room={room} onTap={() => openRoom(room)} />
        ))}
      </div>
    );
  };

  const renderBody = () => (
    <div className="relative flex flex-1 flex-col pb-6">
      <div className="px-4 pt-3.5">
        <AcademyBranchSelector
          label={branch.selectedBranchLabel}
          canSwitch={branch.canSwitchBranch}
          isOpen={isDropdownOpen}
          onTap={() => setIsDropdownOpen(branch.canSwitchBranch && !isDropdownOpen)}
        />
      </div>
      {/* 시안에서도 칩이 화면 밖으로 넘치므로 가로 스크롤로 처리한다. */}
      <div className="border-b border-app-gray-100 py-2">
        <div className="flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
          <ManagerChip label="전체 보기" isSelected={staffId === null} onTap={() => selectStaff(null)} />
          {staff.map((member) => (
            <ManagerChip
              key={member.id}
              label={member.name}
              initial={member.name.length === 0 ? undefined : firstCharacter(member.name)}
              isSelected={staffId === member.id}
              onTap={() => selectStaff(member.id)}
            />
          ))}
        </div>
      </div>
      <AcademyUnreadSegmentFilter
        unreadLabel="미응답"
        unreadOnly={unreadOnly}
        onChanged={(next) => {
          setUnreadOnly(next);
          setIsDropdownOpen(false);
        }}
        className="px-4 pb-2.5 pt-2"
      />
      <AcademyAsync
        query={roomsQuery}
        error={(error) => (
          <AcademyFillScrollView>
            <AcademyErrorRetryView
              message={apiErrorMessage(error, "채팅방 목록을 불러오지 못했어요.")}
              onRetry={() => void roomsQuery.refetch()}
            />
          </AcademyFillScrollView>
        )}
      >
        {renderRoomList}
      </AcademyAsync>
      {isDropdownOpen && branch.canSwitchBranch && (
        <div className="absolute inset-x-4 top-[69px] z-20">
          <AcademyBranchDropdownList
            branches={branch.branchLabels}
            selected={branch.selectedBranchLabel}
            onSelect={(label) => {
              branch.selectBranchLabel(label);
              setIsDropdownOpen(false);
            }}
          />
        </div>
      )}
    </div>
  );

  return (
    <AcademyPageFrame onClick={() => setIsDropdownOpen(false)}>
      <AcademyTitleBar title="채팅 관리" titleGap={4} />
      {branch.branchReady ? renderBody() : <AcademyLoadingView />}
    </AcademyPageFrame>
  );
};

export default ApiAcademyChatManagePage;
