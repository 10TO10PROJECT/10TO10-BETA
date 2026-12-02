import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useChatRooms } from "@/hooks/useChatRooms";
import { useChatFolders } from "@/hooks/useChatFolders";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import { Input } from "@/components/ui/input";
import { Check, Plus } from "lucide-react";
import { toast } from "sonner";
import AppHeader from "@/components/app/AppHeader";
import { ChatAvatar, OutlinedPillButton } from "@/components/app/chat/ChatParts";
import { chatRoomTitle, chatStaffLabel } from "@/components/app/chat/chatFormat";
import { cn } from "@/lib/utils";

interface CreateFolderLocationState {
  folderName?: string;
  selectedRoomIds?: string[];
}

const CreateFolderPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const prefix = useRoutePrefix();
  const { chatRooms, loading: chatLoading, userId } = useChatRooms();
  const { addFolder } = useChatFolders(userId);

  const locationState = location.state as CreateFolderLocationState | null;
  const [folderName, setFolderName] = useState(locationState?.folderName ?? "");
  const [selectedRoomIds, setSelectedRoomIds] = useState<string[]>(
    locationState?.selectedRoomIds ?? []
  );

  useEffect(() => {
    if (locationState?.folderName !== undefined) {
      setFolderName(locationState.folderName);
    }
    if (locationState?.selectedRoomIds) {
      setSelectedRoomIds(locationState.selectedRoomIds);
    }
  }, [locationState?.folderName, locationState?.selectedRoomIds]);

  const handleAddChatRooms = () => {
    navigate(`${prefix}/chats/folders/create/select`, {
      state: { folderName, selectedRoomIds },
    });
  };

  const handleRemoveRoom = (roomId: string) => {
    setSelectedRoomIds((prev) => prev.filter((id) => id !== roomId));
  };

  const handleDeselectAll = () => {
    setSelectedRoomIds([]);
  };

  const handleDone = () => {
    const trimmed = folderName.trim();
    if (!trimmed) {
      toast.error("폴더 이름을 입력해주세요.");
      return;
    }
    addFolder(trimmed, selectedRoomIds);
    toast.success("폴더가 생성되었습니다.");
    navigate(`${prefix}/chats/folders`, { replace: true });
  };

  const handleBack = () => {
    navigate(`${prefix}/chats/folders`);
  };

  const selectedRooms = chatRooms.filter((r) => selectedRoomIds.includes(r.id));

  useEffect(() => {
    if (!chatLoading && !userId) {
      navigate(`${prefix}/chats`, { replace: true });
    }
  }, [chatLoading, userId, navigate, prefix]);

  if (!userId && !chatLoading) return null;

  const hasName = folderName.trim().length > 0;

  return (
    <div className="min-h-screen bg-app-shell pb-10">
      <AppHeader
        title="폴더 만들기"
        onBack={handleBack}
        trailing={
          <button
            type="button"
            onClick={handleDone}
            aria-label="완료"
            className={cn(
              "flex h-10 w-10 items-center justify-center",
              hasName ? "text-app-green2" : "text-app-gray-300",
            )}
          >
            <Check className="h-6 w-6" strokeWidth={2} />
          </button>
        }
      />

      <main className="mx-auto max-w-lg px-5 py-6">
        {/* 폴더 이름 */}
        <label htmlFor="folder-name" className="block text-body-md font-medium text-app-gray-700">
          폴더 이름
        </label>
        <Input
          id="folder-name"
          placeholder="채팅방 폴더 이름을 입력해주세요"
          value={folderName}
          onChange={(e) => setFolderName(e.target.value)}
          className="mt-2.5 h-[49px] px-3.5 text-[16px] text-app-gray-900 md:text-[16px]"
        />

        {/* 등록한 채팅방 */}
        <div className="mt-12 flex h-7 items-center">
          <p className="min-w-0 flex-1 text-body-md font-medium text-app-gray-700">
            {selectedRoomIds.length === 0 ? "등록한 채팅방" : `등록한 채팅방 ${selectedRoomIds.length}`}
          </p>
          {selectedRoomIds.length > 0 && (
            <OutlinedPillButton label="전체 해제" onClick={handleDeselectAll} />
          )}
        </div>

        <button
          type="button"
          onClick={handleAddChatRooms}
          className="mt-[18px] flex w-full items-center gap-3 text-left"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-app-gray-100">
            <Plus className="h-6 w-6 text-app-gray-700" strokeWidth={1.75} />
          </span>
          <span className="text-title-md font-medium text-app-gray-600">채팅방 추가하기</span>
        </button>

        {selectedRooms.length > 0 && (
          <div className="mt-4">
            {selectedRooms.map((room) => (
              <div key={room.id} className="flex items-center gap-3 py-1">
                <ChatAvatar
                  name={room.academy.name}
                  imageUrl={room.academy.profile_image}
                  size={32}
                  fontSize={16}
                  bordered
                />
                <p className="min-w-0 flex-1 truncate text-body-md font-medium text-app-gray-800">
                  {chatRoomTitle(room.academy.name, chatStaffLabel(room))}
                </p>
                <OutlinedPillButton label="해제" onClick={() => handleRemoveRoom(room.id)} />
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default CreateFolderPage;
