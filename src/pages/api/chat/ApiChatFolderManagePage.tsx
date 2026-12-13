// 채팅방 폴더 관리 화면 (앱 chat_folder_manage_page.dart)
// 폴더 행을 누르면 채팅 목록으로 돌아가 그 폴더를 보여 준다(앱은 pop 결과로 폴더 id 를 돌려준다).
import { useCallback, useEffect, useState } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppHeader from "@/components/app/AppHeader";
import { getChatFolders, type ParentChatFolder } from "@/lib/api/chat";
import { apiErrorMessage } from "@/lib/api/client";
import { logError } from "@/lib/errorLogger";
import { CenteredSpinner, ChatSubPageFrame, EmptyMessageText, ErrorRetryView } from "./parts";

const CREATE_PATH = "/p/chats/folders/create";

interface FolderTileProps {
  folder: ParentChatFolder;
  onTap: () => void;
  onEdit: () => void;
}

const FolderTile = ({ folder, onTap, onEdit }: FolderTileProps) => (
  <div className="flex items-center py-3.5 pl-6 pr-1.5">
    <button type="button" onClick={onTap} className="flex min-w-0 flex-1 items-center gap-1.5 text-left">
      <span className="min-w-0 flex-1 truncate text-title-md font-medium text-app-gray-900">{folder.name}</span>
      <span className="text-title-md font-medium text-app-gray-700">{folder.displayRoomCount}</span>
    </button>
    <button type="button" aria-label={`${folder.name} 폴더 수정`} onClick={onEdit} className="p-1 text-app-gray-800">
      <ChevronRight className="h-5 w-5" />
    </button>
  </div>
);

const ApiChatFolderManagePage = () => {
  const navigate = useNavigate();
  const [folders, setFolders] = useState<ParentChatFolder[] | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);

  const load = useCallback(async (isCancelled: () => boolean = () => false) => {
    setLoadError(null);
    setFolders(null);
    try {
      const next = await getChatFolders();
      if (!isCancelled()) setFolders(next);
    } catch (error) {
      logError("chat.folders.load", error);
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

  const renderBody = () => {
    if (loadError !== null) {
      return (
        <ErrorRetryView message={apiErrorMessage(loadError, "폴더 목록을 불러오지 못했어요.")} onRetry={() => void load()} />
      );
    }
    if (folders === null) return <CenteredSpinner />;
    if (folders.length === 0) return <EmptyMessageText>폴더가 없습니다.</EmptyMessageText>;
    return (
      <ul className="divide-y divide-app-gray-100">
        {folders.map((folder) => (
          <li key={folder.id}>
            <FolderTile
              folder={folder}
              onTap={() => navigate(`/p/chats?folderId=${folder.id}`, { replace: true })}
              onEdit={() => navigate(`${CREATE_PATH}?folderId=${folder.id}`, { state: { folderName: folder.name } })}
            />
          </li>
        ))}
      </ul>
    );
  };

  return (
    <ChatSubPageFrame>
      <AppHeader
        title="채팅방 폴더 관리"
        trailing={
          <button
            type="button"
            aria-label="폴더 만들기"
            onClick={() => navigate(CREATE_PATH)}
            className="flex h-10 w-10 items-center justify-center text-app-gray-800"
          >
            <Plus className="h-6 w-6" />
          </button>
        }
      />
      <main className="flex flex-1 flex-col">{renderBody()}</main>
    </ChatSubPageFrame>
  );
};

export default ApiChatFolderManagePage;
