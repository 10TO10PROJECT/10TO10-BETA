// 폴더에 넣을 채팅방 선택 화면 (앱 chat_room_select_page.dart).
// 확인하면 고른 목록을 작성 중 값(folderDraft)에 적고 폴더 만들기 화면으로 돌아간다.
import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppHeader from "@/components/app/AppHeader";
import { ChatAvatar, SelectionCheckBox } from "@/components/app/chat/ChatParts";
import searchIcon from "@/assets/app/signup/search.png";
import { CHAT_ROOMS_ALL, getChatRooms } from "@/lib/api/chat";
import { apiErrorMessage } from "@/lib/api/client";
import { logError } from "@/lib/errorLogger";
import { readFolderDraft, toSelectableRoom, writeFolderDraft, type SelectableChatRoom } from "./folderDraft";
import { CenteredSpinner, ChatSubPageFrame, EmptyMessageText, ErrorRetryView, HeaderCheckButton } from "./parts";

const AVATAR_SIZE = 48;
const AVATAR_FONT_SIZE = 24;

const RoomAvatar = ({ room }: { room: SelectableChatRoom }) => (
  <ChatAvatar
    name={room.organizationName}
    imageUrl={room.logoUrl || null}
    size={AVATAR_SIZE}
    fontSize={AVATAR_FONT_SIZE}
    bordered
  />
);

const SelectedRoomChip = ({ room, onRemove }: { room: SelectableChatRoom; onRemove: () => void }) => (
  <div className="flex w-14 shrink-0 flex-col items-center">
    <div className="relative">
      <RoomAvatar room={room} />
      <button
        type="button"
        aria-label={`${room.title} 선택 해제`}
        onClick={onRemove}
        className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-app-gray-500 text-white"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
    <p className="mt-1 w-full truncate text-center text-[12px] font-medium leading-[1.2] text-app-gray-600">
      {room.title}
    </p>
  </div>
);

interface SelectableRoomTileProps {
  room: SelectableChatRoom;
  selected: boolean;
  onTap: () => void;
}

const SelectableRoomTile = ({ room, selected, onTap }: SelectableRoomTileProps) => (
  <button type="button" aria-pressed={selected} onClick={onTap} className="flex w-full items-center px-5 py-3.5 text-left">
    <RoomAvatar room={room} />
    <div className="ml-3.5 mr-3 min-w-0 flex-1">
      <p className="truncate text-title-md font-semibold text-app-gray-900">{room.title}</p>
      <p className="mt-0.5 truncate text-body-sm text-app-gray-500">{room.subtitle}</p>
    </div>
    <SelectionCheckBox selected={selected} />
  </button>
);

function filterRooms(rooms: SelectableChatRoom[], query: string): SelectableChatRoom[] {
  if (query.length === 0) return rooms;
  const lowered = query.toLowerCase();
  return rooms.filter(
    (room) => room.title.toLowerCase().includes(lowered) || room.subtitle.toLowerCase().includes(lowered),
  );
}

const ApiChatRoomSelectPage = () => {
  const navigate = useNavigate();
  const [allRooms, setAllRooms] = useState<SelectableChatRoom[] | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [selected, setSelected] = useState<SelectableChatRoom[]>(() => readFolderDraft()?.rooms ?? []);
  const [search, setSearch] = useState("");

  const canConfirm = selected.length > 0;

  const load = useCallback(async (isCancelled: () => boolean = () => false) => {
    setLoadError(null);
    setAllRooms(null);
    try {
      const rooms = await getChatRooms(CHAT_ROOMS_ALL);
      if (!isCancelled()) setAllRooms(rooms.map(toSelectableRoom));
    } catch (error) {
      logError("chat.roomSelect.load", error);
      if (!isCancelled()) setLoadError(error ?? new Error("load failed"));
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void load(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [load]);

  const toggle = (room: SelectableChatRoom) =>
    setSelected((current) =>
      current.some((item) => item.id === room.id) ? current.filter((item) => item.id !== room.id) : [...current, room],
    );

  const remove = (id: number) => setSelected((current) => current.filter((item) => item.id !== id));

  const confirm = () => {
    if (!canConfirm || allRooms === null) return;
    const draft = readFolderDraft() ?? { folderId: null, name: "", rooms: [] };
    writeFolderDraft({ ...draft, rooms: selected });
    navigate(-1);
  };

  const renderBody = () => {
    if (loadError !== null) {
      return (
        <ErrorRetryView message={apiErrorMessage(loadError, "채팅방 목록을 불러오지 못했어요.")} onRetry={() => void load()} />
      );
    }
    if (allRooms === null) return <CenteredSpinner />;
    const rooms = filterRooms(allRooms, search.trim());
    return (
      <>
        {selected.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto px-6 pb-3 pt-4 [scrollbar-width:none]">
            {selected.map((room) => (
              <SelectedRoomChip key={room.id} room={room} onRemove={() => remove(room.id)} />
            ))}
          </div>
        )}
        <div className={selected.length > 0 ? "px-5 pb-2 pt-1" : "px-5 pb-2 pt-3"}>
          <div className="flex items-center rounded-lg border border-app-gray-100 bg-white focus-within:border-app-main">
            <img src={searchIcon} alt="" className="ml-3.5 mr-2.5 h-6 w-6" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="채팅방 이름, 참여자로 검색하세요"
              className="min-w-0 flex-1 bg-transparent py-3 pl-1 pr-3 text-title-md text-app-gray-900 caret-app-main outline-none placeholder:text-app-gray-300"
            />
          </div>
        </div>
        {rooms.length === 0 ? (
          <EmptyMessageText>{allRooms.length === 0 ? "채팅방이 없습니다." : "검색 결과가 없습니다."}</EmptyMessageText>
        ) : (
          <ul className="pb-10 pt-2">
            {rooms.map((room) => (
              <li key={room.id}>
                <SelectableRoomTile
                  room={room}
                  selected={selected.some((item) => item.id === room.id)}
                  onTap={() => toggle(room)}
                />
              </li>
            ))}
          </ul>
        )}
      </>
    );
  };

  return (
    <ChatSubPageFrame>
      <AppHeader title="채팅방 선택" trailing={<HeaderCheckButton enabled={canConfirm} onClick={confirm} />} />
      <main className="flex flex-1 flex-col">{renderBody()}</main>
    </ChatSubPageFrame>
  );
};

export default ApiChatRoomSelectPage;
