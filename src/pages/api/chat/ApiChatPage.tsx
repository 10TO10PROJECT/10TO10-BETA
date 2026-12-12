// 채팅 탭 메인 (앱 features/chat/presentation/chat_page.dart)
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import BottomNavigation from "@/components/BottomNavigation";
import FilterChip from "@/components/app/FilterChip";
import { ChatAvatar, ChatUnreadBadge, TintedIcon } from "@/components/app/chat/ChatParts";
import { formatChatListTime } from "@/components/app/chat/chatFormat";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import alarmOffIcon from "@/assets/app/chat/alarm-no.png";
import folderIcon from "@/assets/app/chat/folder.png";
import pinIcon from "@/assets/app/chat/pin.png";
import chatTabIcon from "@/assets/app/tabbar/chat.png";
import {
  CHAT_ROOMS_ALL,
  CHAT_ROOMS_REGISTERED,
  chatRoomDisplayTitle,
  chatRoomsFolderQuery,
  getChatFolders,
  getChatRooms,
  leaveChatRoom,
  readInt,
  updateChatRoomSettings,
  type ChatRoomRouteState,
  type ParentChatFolder,
  type ParentChatRoom,
  type ParentChatRoomsQuery,
} from "@/lib/api/chat";
import { apiErrorMessage } from "@/lib/api/client";
import { logError } from "@/lib/errorLogger";
import ChatSwipeRow from "./ChatSwipeRow";
import { CenteredSpinner, ErrorRetryView } from "./parts";

const FILTER_PARAM = "filter";
const FOLDER_PARAM = "folderId";
const REGISTERED_FILTER = "REGISTERED";
const EMPTY_ICON_SIZE = 70;

/** 주소의 쿼리에서 목록 조회 키를 읽는다. 폴더 관리 화면이 `?folderId=` 로 돌려보낸다. */
function queryFromParams(params: URLSearchParams): ParentChatRoomsQuery {
  const folderId = readInt(params.get(FOLDER_PARAM));
  if (folderId !== null) return chatRoomsFolderQuery(folderId);
  return params.get(FILTER_PARAM) === REGISTERED_FILTER ? CHAT_ROOMS_REGISTERED : CHAT_ROOMS_ALL;
}

function paramsFromQuery(query: ParentChatRoomsQuery): Record<string, string> {
  if (query.folderId !== null) return { [FOLDER_PARAM]: String(query.folderId) };
  return query.filter === REGISTERED_FILTER ? { [FILTER_PARAM]: REGISTERED_FILTER } : {};
}

const sameQuery = (a: ParentChatRoomsQuery, b: ParentChatRoomsQuery): boolean =>
  a.filter === b.filter && a.folderId === b.folderId;

/** 고정한 방을 위로 올린다. 나머지 순서는 서버 순서 그대로다. */
const pinnedFirst = (rooms: readonly ParentChatRoom[]): ParentChatRoom[] => [
  ...rooms.filter((room) => room.isPinned),
  ...rooms.filter((room) => !room.isPinned),
];

const RoomRowContent = ({ room }: { room: ParentChatRoom }) => (
  <div className="flex items-start gap-3.5 px-5 py-3">
    <ChatAvatar name={room.organizationName} imageUrl={room.organizationLogoUrl || null} />
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center">
          <p className="min-w-0 truncate text-title-md font-medium text-app-text">{chatRoomDisplayTitle(room)}</p>
          {room.isMuted && <img src={alarmOffIcon} alt="알림 꺼짐" className="ml-1 h-4 w-4 shrink-0" />}
          {room.isPinned && <img src={pinIcon} alt="고정됨" className="ml-1 h-4 w-4 shrink-0" />}
        </div>
        <span className="shrink-0 text-body-sm text-app-gray-600">{formatChatListTime(room.lastMessageAt)}</span>
      </div>
      <div className="mt-0.5 flex items-center gap-2">
        <p className="min-w-0 flex-1 truncate text-body-sm font-medium text-app-gray-600">{room.lastMessage ?? ""}</p>
        {room.unreadCount > 0 && <ChatUnreadBadge count={room.unreadCount} />}
      </div>
    </div>
  </div>
);

const EmptyRooms = () => (
  <div className="flex flex-1 flex-col items-center justify-center pb-[20%]">
    <TintedIcon src={chatTabIcon} size={EMPTY_ICON_SIZE} className="bg-app-gray-300" />
    <p className="mt-3 text-title-md text-app-gray-900">채팅을 시작해보세요!</p>
  </div>
);

const ApiChatPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const roomsQuery = useMemo(() => queryFromParams(searchParams), [searchParams]);
  const [folders, setFolders] = useState<ParentChatFolder[] | null>(null);
  const [rooms, setRooms] = useState<ParentChatRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [openSwipeRoomId, setOpenSwipeRoomId] = useState<number | null>(null);
  const [leaveTarget, setLeaveTarget] = useState<ParentChatRoom | null>(null);
  const requestSeq = useRef(0);

  const selectRoomsQuery = useCallback(
    (query: ParentChatRoomsQuery) => {
      setOpenSwipeRoomId(null);
      setSearchParams(paramsFromQuery(query), { replace: true });
    },
    [setSearchParams],
  );

  const loadRooms = useCallback(async (query: ParentChatRoomsQuery) => {
    requestSeq.current += 1;
    const seq = requestSeq.current;
    setLoading(true);
    setLoadError(null);
    try {
      const next = await getChatRooms(query);
      if (seq === requestSeq.current) setRooms(next);
    } catch (error) {
      logError("chat.rooms.load", error);
      if (seq === requestSeq.current) setLoadError(error ?? new Error("load failed"));
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, []);

  // 조회 키가 바뀌면 목록을 비우고 다시 받는다.
  useEffect(() => {
    setRooms([]);
    void loadRooms(roomsQuery);
    return () => {
      requestSeq.current += 1;
    };
  }, [roomsQuery, loadRooms]);

  useEffect(() => {
    let cancelled = false;
    getChatFolders()
      .then((next) => {
        if (!cancelled) setFolders(next);
      })
      .catch((error: unknown) => logError("chat.folders.load", error));
    return () => {
      cancelled = true;
    };
  }, []);

  // 보고 있던 폴더가 없어졌으면 전체로 돌아간다. 폴더 목록을 받은 뒤에만 판단한다.
  useEffect(() => {
    if (folders === null || roomsQuery.folderId === null) return;
    if (!folders.some((folder) => folder.id === roomsQuery.folderId)) selectRoomsQuery(CHAT_ROOMS_ALL);
  }, [folders, roomsQuery, selectRoomsQuery]);

  const patchRoom = (roomId: number, patch: Partial<ParentChatRoom>) =>
    setRooms((current) => current.map((room) => (room.id === roomId ? { ...room, ...patch } : room)));

  const toggleAlarm = async (room: ParentChatRoom) => {
    const nextMuted = !room.isMuted;
    setOpenSwipeRoomId(null);
    patchRoom(room.id, { isMuted: nextMuted });
    try {
      await updateChatRoomSettings(room.id, { isMuted: nextMuted });
    } catch (error) {
      patchRoom(room.id, { isMuted: room.isMuted });
      toast.error(apiErrorMessage(error, "알림 설정을 바꾸지 못했어요."));
    }
  };

  const togglePin = async (room: ParentChatRoom) => {
    const nextPinned = !room.isPinned;
    setOpenSwipeRoomId(null);
    patchRoom(room.id, { isPinned: nextPinned });
    try {
      await updateChatRoomSettings(room.id, { isPinned: nextPinned });
    } catch (error) {
      patchRoom(room.id, { isPinned: room.isPinned });
      toast.error(apiErrorMessage(error, "고정 설정을 바꾸지 못했어요."));
    }
  };

  const confirmLeave = async () => {
    const room = leaveTarget;
    if (!room) return;
    setLeaveTarget(null);
    const previousRooms = rooms;
    setRooms((current) => current.filter((item) => item.id !== room.id));
    try {
      await leaveChatRoom(room.id);
      void loadRooms(roomsQuery);
    } catch (error) {
      setRooms(previousRooms);
      toast.error(apiErrorMessage(error, "채팅방에서 나가지 못했어요."));
    }
  };

  const openRoom = (room: ParentChatRoom) => {
    setOpenSwipeRoomId(null);
    const state: ChatRoomRouteState = {
      academyName: room.organizationName,
      instructorName: room.staffName ?? "",
      organizationLogoUrl: room.organizationLogoUrl,
    };
    navigate(`/p/chats/${room.id}`, { state });
  };

  const chips: { key: string; label: string; query: ParentChatRoomsQuery }[] = [
    { key: "all", label: "전체", query: CHAT_ROOMS_ALL },
    { key: "registered", label: "등록된 학원", query: CHAT_ROOMS_REGISTERED },
    ...(folders ?? []).map((folder) => ({
      key: `folder-${folder.id}`,
      label: folder.name,
      query: chatRoomsFolderQuery(folder.id),
    })),
  ];

  const visibleRooms = pinnedFirst(rooms);

  const renderBody = () => {
    if (visibleRooms.length === 0 && loading) return <CenteredSpinner />;
    if (visibleRooms.length === 0 && loadError !== null) {
      return (
        <ErrorRetryView
          message={apiErrorMessage(loadError, "채팅 목록을 불러오지 못했어요.")}
          onRetry={() => void loadRooms(roomsQuery)}
        />
      );
    }
    if (visibleRooms.length === 0) return <EmptyRooms />;
    return (
      <ul className="flex flex-col gap-1">
        {visibleRooms.map((room) => (
          <li key={room.id}>
            <ChatSwipeRow
              isOpen={openSwipeRoomId === room.id}
              isAlarmOn={!room.isMuted}
              isPinned={room.isPinned}
              onOpen={() => setOpenSwipeRoomId(room.id)}
              onClose={() => setOpenSwipeRoomId((current) => (current === room.id ? null : current))}
              onTap={() => openRoom(room)}
              onToggleAlarm={() => void toggleAlarm(room)}
              onTogglePin={() => void togglePin(room)}
              onLeave={() => {
                setOpenSwipeRoomId(null);
                setLeaveTarget(room);
              }}
            >
              <RoomRowContent room={room} />
            </ChatSwipeRow>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="min-h-screen bg-app-shell">
      <div className="mx-auto flex min-h-screen max-w-lg flex-col bg-white pb-28">
        <header className="flex items-center justify-between px-5 py-2.5">
          <h1 className="text-headline font-semibold text-app-text">채팅</h1>
          <button
            type="button"
            aria-label="채팅방 폴더 관리"
            onClick={() => {
              setOpenSwipeRoomId(null);
              navigate("/p/chats/folders");
            }}
          >
            <img src={folderIcon} alt="" className="h-6 w-6" />
          </button>
        </header>

        <div className="flex gap-1.5 overflow-x-auto px-5 pb-2 pt-3 [scrollbar-width:none]">
          {chips.map((chip) => (
            <FilterChip
              key={chip.key}
              selected={sameQuery(roomsQuery, chip.query)}
              onClick={() => selectRoomsQuery(chip.query)}
              className="h-6"
            >
              {chip.label}
            </FilterChip>
          ))}
        </div>

        <main className="flex flex-1 flex-col">{renderBody()}</main>
      </div>

      <AlertDialog open={leaveTarget !== null} onOpenChange={(open) => !open && setLeaveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>채팅방 나가기</AlertDialogTitle>
            <AlertDialogDescription>이 채팅방에서 나가시겠어요?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction className="bg-app-error-bg text-app-error" onClick={() => void confirmLeave()}>
              나가기
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <BottomNavigation />
    </div>
  );
};

export default ApiChatPage;
