import { useState } from "react";
import Logo from "@/components/Logo";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { useChatRooms } from "@/hooks/useChatRooms";
import { useChatFolders } from "@/hooks/useChatFolders";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import BottomNavigation from "@/components/BottomNavigation";
import { Button } from "@/components/ui/button";
import FilterChip from "@/components/app/FilterChip";
import { ChatAvatar, ChatLoading, ChatRoomRow, TintedIcon } from "@/components/app/chat/ChatParts";
import { chatRoomTitle, chatStaffLabel, formatChatListTime } from "@/components/app/chat/chatFormat";
import folderIcon from "@/assets/app/chat/folder.png";
import chatTabIcon from "@/assets/app/tabbar/chat.png";

// 글자 크기를 임의 값으로 다시 주는 이유: FilterChip 내부 cn() 이 text-body-md 를 지운다.
const CHIP_CLASS = "h-6 text-[14px] leading-[1.2]";

const ChatListPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const prefix = useRoutePrefix();
  const { chatRooms, loading, userId } = useChatRooms();
  const { folders, getFolderById } = useChatFolders(userId);
  const folderId = searchParams.get("folder");
  const locationState = location.state as {
    filterFolderName?: string;
    fromFolderManagement?: boolean;
  } | null;

  const isFromFolderManagement = !!locationState?.fromFolderManagement;
  const folder = folderId ? getFolderById(folderId) : null;

  const [selectedChip, setSelectedChip] = useState<string>("all");

  const filteredRooms = (() => {
    if (folderId && folder) {
      return chatRooms.filter((r) => folder.chatRoomIds.includes(r.id));
    }
    if (selectedChip === "all") {
      return chatRooms;
    }
    const selectedFolder = folders.find((f) => f.id === selectedChip);
    if (selectedFolder) {
      return chatRooms.filter((r) => selectedFolder.chatRoomIds.includes(r.id));
    }
    return chatRooms;
  })();

  const filterFolderName =
    locationState?.filterFolderName ?? folder?.name ?? null;
  const showChips = !folderId && !isFromFolderManagement;

  if (loading) {
    return <ChatLoading />;
  }

  if (!userId) {
    return (
      <div className="min-h-screen bg-app-shell pb-28">
        <header className="sticky top-0 z-40">
          <div className="mx-auto flex min-h-14 max-w-lg items-center bg-white px-5 py-2.5">
            <h1 className="flex-1 text-headline font-semibold text-app-text">채팅</h1>
            <Logo size="sm" showText={false} />
          </div>
        </header>
        <main className="mx-auto flex max-w-lg flex-col items-center px-10 pt-[18vh] text-center">
          <TintedIcon src={chatTabIcon} size={70} className="bg-app-gray-300" />
          <h3 className="mt-3 text-title-md text-app-gray-900">로그인이 필요합니다</h3>
          <p className="mt-1.5 text-body-md text-app-gray-500">
            채팅 상담을 이용하려면 로그인해주세요
          </p>
          <Button
            className="mt-6"
            onClick={() => {
              const redirect = location.pathname + location.search;
              navigate(`/auth?redirect=${encodeURIComponent(redirect)}`);
            }}
          >
            로그인하러 가기
          </Button>
        </main>
        <BottomNavigation />
      </div>
    );
  }

  const isFolderView = !!folderId || selectedChip !== "all";

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      {/* 헤더: 제목 + 폴더 버튼 */}
      <header className="sticky top-0 z-40">
        <div className="mx-auto flex min-h-14 max-w-lg items-center bg-white px-5 py-2.5">
          {folderId && (
            <button
              type="button"
              onClick={() =>
                navigate(
                  locationState?.fromFolderManagement
                    ? `${prefix}/chats/folders`
                    : `${prefix}/chats`
                )
              }
              className="-ml-3 flex h-9 w-9 shrink-0 items-center justify-center text-app-gray-700"
              aria-label="뒤로"
            >
              <ChevronLeft className="h-7 w-7" strokeWidth={1.75} />
            </button>
          )}
          <h1 className="min-w-0 flex-1 truncate text-headline font-semibold text-app-text">
            {filterFolderName ?? "채팅"}
          </h1>
          {!locationState?.fromFolderManagement && (
            <button
              type="button"
              onClick={() => navigate(`${prefix}/chats/folders`)}
              className="-mr-1.5 flex h-9 w-9 shrink-0 items-center justify-center"
              aria-label="폴더"
            >
              <img src={folderIcon} alt="" className="h-6 w-6" />
            </button>
          )}
          <div className="ml-2 shrink-0">
            <Logo size="sm" showText={false} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg">
        {/* 필터 칩 - 채팅탭 초기화면에서만 표시 */}
        {showChips && (
          <div className="flex gap-1.5 overflow-x-auto px-5 pb-2 pt-3 scrollbar-hide">
            <FilterChip
              selected={selectedChip === "all"}
              onClick={() => setSelectedChip("all")}
              className={CHIP_CLASS}
            >
              전체
            </FilterChip>
            {folders.map((f) => (
              <FilterChip
                key={f.id}
                selected={selectedChip === f.id}
                onClick={() => setSelectedChip(f.id)}
                className={CHIP_CLASS}
              >
                {f.name}
              </FilterChip>
            ))}
          </div>
        )}

        {filteredRooms.length === 0 ? (
          <div className="flex flex-col items-center px-10 pt-[18vh] text-center">
            <TintedIcon src={chatTabIcon} size={70} className="bg-app-gray-300" />
            <h3 className="mt-3 text-title-md text-app-gray-900">
              {isFolderView ? "이 폴더에 채팅방이 없습니다" : "채팅을 시작해보세요!"}
            </h3>
            <p className="mt-1.5 text-body-md text-app-gray-500">
              {isFolderView
                ? "채팅방을 이 폴더에 추가해보세요"
                : "학원 상세 페이지에서 채팅 상담을 시작해보세요"}
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {filteredRooms.map((room) => (
              <ChatRoomRow
                key={room.id}
                alignTop
                onClick={() => navigate(`${prefix}/chats/${room.id}`)}
                avatar={
                  <ChatAvatar name={room.academy.name} imageUrl={room.academy.profile_image} />
                }
                title={chatRoomTitle(room.academy.name, chatStaffLabel(room))}
                time={formatChatListTime(room.lastMessageAt)}
                preview={room.lastMessage || "새로운 상담"}
                unreadCount={room.unreadCount}
              />
            ))}
          </div>
        )}
      </main>

      <BottomNavigation />
    </div>
  );
};

export default ChatListPage;
