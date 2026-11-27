import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useChatRoomsForSelect } from "@/hooks/useChatRooms";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import { Input } from "@/components/ui/input";
import { Check, X } from "lucide-react";
import AppHeader from "@/components/app/AppHeader";
import { ChatAvatar, SelectionCheckBox } from "@/components/app/chat/ChatParts";
import { chatRoomTitle, chatStaffLabel } from "@/components/app/chat/chatFormat";
import searchIcon from "@/assets/app/signup/search.png";
import { cn } from "@/lib/utils";

interface ChatRoomSelectLocationState {
  folderName?: string;
  selectedRoomIds?: string[];
}

const ChatRoomSelectPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const prefix = useRoutePrefix();
  const { chatRooms, loading, userId } = useChatRoomsForSelect();

  const locationState = location.state as ChatRoomSelectLocationState | null;
  const [selectedIds, setSelectedIds] = useState<string[]>(
    locationState?.selectedRoomIds ?? []
  );
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (locationState?.selectedRoomIds) {
      setSelectedIds(locationState.selectedRoomIds);
    }
  }, [locationState?.selectedRoomIds]);

  const toggleRoom = (roomId: string) => {
    setSelectedIds((prev) =>
      prev.includes(roomId) ? prev.filter((id) => id !== roomId) : [...prev, roomId]
    );
  };

  const removeRoom = (roomId: string) => {
    setSelectedIds((prev) => prev.filter((id) => id !== roomId));
  };

  const handleDone = () => {
    navigate(`${prefix}/chats/folders/create`, {
      state: {
        folderName: locationState?.folderName ?? "",
        selectedRoomIds: selectedIds,
      },
    });
  };

  const handleBack = () => {
    navigate(`${prefix}/chats/folders/create`, {
      state: {
        folderName: locationState?.folderName ?? "",
        selectedRoomIds: selectedIds,
      },
    });
  };

  const filteredRooms = chatRooms.filter((room) => {
    const name = `[${room.academy.name}] ${room.staff_profile?.user_name ?? ""} ${room.staff_role_label ?? ""}`.toLowerCase();
    const query = searchQuery.toLowerCase().trim();
    return !query || name.includes(query);
  });

  const selectedRooms = chatRooms.filter((r) => selectedIds.includes(r.id));

  useEffect(() => {
    if (!loading && !userId) {
      navigate(`${prefix}/chats`, { replace: true });
    }
  }, [loading, userId, navigate, prefix]);

  if (!userId && !loading) return null;

  const hasSelection = selectedIds.length > 0;

  return (
    <div className="min-h-screen bg-app-shell pb-10">
      <AppHeader
        title="채팅방 선택"
        onBack={handleBack}
        trailing={
          <button
            type="button"
            onClick={handleDone}
            aria-label="완료"
            className={cn(
              "flex h-10 min-w-10 items-center justify-center gap-0.5 px-2 text-[14px] font-semibold",
              hasSelection ? "text-app-green2" : "text-app-gray-300",
            )}
          >
            {hasSelection && <span>{selectedIds.length}</span>}
            <Check className="h-6 w-6" strokeWidth={2} />
          </button>
        }
      />

      <main className="mx-auto max-w-lg">
        {/* 선택된 채팅방 (가로 스크롤) */}
        {selectedRooms.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto px-6 pb-3 pt-4 scrollbar-hide">
            {selectedRooms.map((room) => (
              <div key={room.id} className="flex w-14 shrink-0 flex-col items-center">
                <div className="relative">
                  <ChatAvatar
                    name={room.academy.name}
                    imageUrl={room.academy.profile_image}
                    size={46}
                    fontSize={24}
                    bordered
                  />
                  <button
                    type="button"
                    onClick={() => removeRoom(room.id)}
                    aria-label="선택 해제"
                    className="absolute -right-0.5 -top-0.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-app-gray-500"
                  >
                    <X className="h-3 w-3 text-white" strokeWidth={2.5} />
                  </button>
                </div>
                <span className="mt-1 w-full truncate text-center text-[12px] font-medium leading-[1.2] text-app-gray-600">
                  {chatRoomTitle(room.academy.name, chatStaffLabel(room))}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* 검색 */}
        <div className={cn("relative px-5 pb-2", selectedRooms.length > 0 ? "pt-1" : "pt-3")}>
          <img
            src={searchIcon}
            alt=""
            className={cn(
              "pointer-events-none absolute left-[34px] h-6 w-6",
              selectedRooms.length > 0 ? "top-4" : "top-6",
            )}
          />
          <Input
            placeholder="채팅방 이름, 참여자로 검색하세요"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-12 pl-12 pr-3 text-[16px] text-app-gray-900 md:text-[16px]"
          />
        </div>

        {/* 채팅방 목록 */}
        <div className="pt-2">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex animate-pulse items-center gap-3.5 px-5 py-3.5">
                <div className="h-12 w-12 shrink-0 rounded-full bg-app-gray-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-3/4 rounded bg-app-gray-100" />
                  <div className="h-3 w-1/2 rounded bg-app-gray-100" />
                </div>
                <div className="h-[22px] w-[22px] shrink-0 rounded-md bg-app-gray-100" />
              </div>
            ))
          ) : (
            filteredRooms.map((room) => {
              const isSelected = selectedIds.includes(room.id);
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => toggleRoom(room.id)}
                  className="flex w-full items-center px-5 py-3.5 text-left"
                >
                  <ChatAvatar
                    name={room.academy.name}
                    imageUrl={room.academy.profile_image}
                    size={48}
                    fontSize={24}
                    bordered
                  />
                  <div className="ml-3.5 mr-3 min-w-0 flex-1">
                    <p className="truncate text-title-md font-semibold text-app-gray-900">
                      {chatRoomTitle(room.academy.name, chatStaffLabel(room))}
                    </p>
                    <p className="mt-0.5 truncate text-body-sm text-app-gray-500">
                      {room.lastMessage || "새로운 상담"}
                    </p>
                  </div>
                  <SelectionCheckBox selected={isSelected} />
                </button>
              );
            })
          )}
        </div>

        {!loading && filteredRooms.length === 0 && (
          <div className="flex min-h-[40vh] items-center justify-center px-10 text-center">
            <p className="text-body-md text-app-text-sub">
              {searchQuery ? "검색 결과가 없습니다." : "채팅방이 없습니다."}
            </p>
          </div>
        )}
      </main>
    </div>
  );
};

export default ChatRoomSelectPage;
