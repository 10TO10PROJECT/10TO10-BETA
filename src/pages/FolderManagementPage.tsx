import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useChatRooms } from "@/hooks/useChatRooms";
import { useChatFolders } from "@/hooks/useChatFolders";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import { ChevronRight, Plus } from "lucide-react";
import AppHeader from "@/components/app/AppHeader";

const FolderManagementPage = () => {
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const { loading: chatLoading, userId } = useChatRooms();
  const { folders } = useChatFolders(userId);

  const handleAddFolder = () => {
    navigate(`${prefix}/chats/folders/create`);
  };

  const handleFolderClick = (folderId: string, folderName: string) => {
    navigate(`${prefix}/chats?folder=${folderId}`, {
      state: { filterFolderName: folderName, fromFolderManagement: true },
    });
  };

  useEffect(() => {
    if (!chatLoading && !userId) {
      navigate(`${prefix}/chats`, { replace: true });
    }
  }, [chatLoading, userId, navigate, prefix]);

  if (!userId && !chatLoading) {
    return null;
  }

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <AppHeader
        title="채팅방 폴더 관리"
        onBack={() => navigate(`${prefix}/chats`)}
        trailing={
          <button
            type="button"
            onClick={handleAddFolder}
            aria-label="폴더 추가"
            className="flex h-10 w-10 items-center justify-center text-app-gray-800"
          >
            <Plus className="h-6 w-6" strokeWidth={1.75} />
          </button>
        }
      />

      {/* 폴더 목록 */}
      <main className="mx-auto max-w-lg">
        {folders.length === 0 ? (
          <div className="flex min-h-[60vh] items-center justify-center px-10 text-center">
            <p className="text-body-md text-app-text-sub">폴더가 없습니다.</p>
          </div>
        ) : (
          <div className="divide-y divide-app-gray-100">
            {folders.map((folder) => (
              <button
                key={folder.id}
                type="button"
                onClick={() => handleFolderClick(folder.id, folder.name)}
                className="flex w-full items-center py-3.5 pl-6 pr-1.5 text-left"
              >
                <span className="min-w-0 flex-1 truncate text-title-md font-medium text-app-gray-900">
                  {folder.name}
                </span>
                <span className="ml-1.5 shrink-0 text-title-md font-medium text-app-gray-700">
                  {folder.chatRoomIds.length}
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-app-gray-800" />
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default FolderManagementPage;
