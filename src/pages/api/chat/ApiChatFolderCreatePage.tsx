// 폴더 만들기 / 수정 화면 (앱 chat_folder_create_page.dart). `?folderId=` 가 있으면 수정이다.
import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import AppHeader from "@/components/app/AppHeader";
import { ChatAvatar, OutlinedPillButton } from "@/components/app/chat/ChatParts";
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
import {
  chatRoomsFolderQuery,
  createChatFolder,
  deleteChatFolder,
  getChatFolders,
  getChatRooms,
  readInt,
  updateChatFolder,
} from "@/lib/api/chat";
import { apiErrorMessage } from "@/lib/api/client";
import {
  clearFolderDraft,
  readFolderDraft,
  toSelectableRoom,
  writeFolderDraft,
  type FolderDraft,
  type SelectableChatRoom,
} from "./folderDraft";
import { ChatSubPageFrame, HeaderCheckButton, SmallSpinner } from "./parts";

const SELECT_PATH = "/p/chats/folders/create/select";
const SELECTED_AVATAR_SIZE = 32;
const SELECTED_AVATAR_FONT_SIZE = 16;

const routeStateSchema = z.object({ folderName: z.string() });

interface LoadedFolder {
  name: string | null;
  rooms: SelectableChatRoom[];
}

/** 수정할 폴더의 채팅방(과, 이름을 넘겨받지 못했으면 이름)을 불러온다. */
async function loadFolder(folderId: number, needsName: boolean): Promise<LoadedFolder> {
  const [rooms, folders] = await Promise.all([
    getChatRooms(chatRoomsFolderQuery(folderId)),
    needsName ? getChatFolders() : Promise.resolve([]),
  ]);
  return {
    name: folders.find((folder) => folder.id === folderId)?.name ?? null,
    rooms: rooms.map(toSelectableRoom),
  };
}

const SelectedRoomRow = ({ room, onRemove }: { room: SelectableChatRoom; onRemove: () => void }) => (
  <div className="flex items-center py-1">
    <ChatAvatar
      name={room.organizationName}
      imageUrl={room.logoUrl || null}
      size={SELECTED_AVATAR_SIZE}
      fontSize={SELECTED_AVATAR_FONT_SIZE}
      bordered
    />
    <p className="ml-3 mr-2 min-w-0 flex-1 truncate text-body-md font-medium text-app-gray-800">{room.title}</p>
    <OutlinedPillButton label="해제" onClick={onRemove} />
  </div>
);

const ApiChatFolderCreatePage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const folderId = readInt(searchParams.get("folderId"));
  const isEdit = folderId !== null;
  const routeState = routeStateSchema.safeParse(location.state);
  const passedName = routeState.success ? routeState.data.folderName : null;

  // 채팅방 선택 화면에서 돌아왔거나 새로고침했으면 작성 중이던 값을 이어 쓴다.
  const [initialDraft] = useState<FolderDraft | null>(() => {
    const draft = readFolderDraft();
    return draft && draft.folderId === folderId ? draft : null;
  });
  const [name, setName] = useState(initialDraft?.name ?? passedName ?? "");
  const [selectedRooms, setSelectedRooms] = useState<SelectableChatRoom[]>(initialDraft?.rooms ?? []);
  const [loadingRooms, setLoadingRooms] = useState(isEdit && initialDraft === null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  /** 채팅방 선택 화면으로 갈 때만 작성 중 값을 남긴다. */
  const keepDraft = useRef(false);

  const canSubmit = name.trim().length > 0 && !submitting && !loadingRooms;

  useEffect(() => {
    if (folderId === null || initialDraft !== null) return;
    let cancelled = false;
    loadFolder(folderId, passedName === null)
      .then((loaded) => {
        if (cancelled) return;
        setSelectedRooms(loaded.rooms);
        if (loaded.name !== null) setName((current) => current || (loaded.name ?? ""));
      })
      .catch((error: unknown) => {
        if (!cancelled) toast.error(apiErrorMessage(error, "폴더 채팅방을 불러오지 못했어요."));
      })
      .finally(() => {
        if (!cancelled) setLoadingRooms(false);
      });
    return () => {
      cancelled = true;
    };
  }, [folderId, initialDraft, passedName]);

  useEffect(() => {
    if (!loadingRooms) writeFolderDraft({ folderId, name, rooms: selectedRooms });
  }, [folderId, name, selectedRooms, loadingRooms]);

  useEffect(
    () => () => {
      if (!keepDraft.current) clearFolderDraft();
    },
    [],
  );

  const openRoomSelect = () => {
    keepDraft.current = true;
    writeFolderDraft({ folderId, name, rooms: selectedRooms });
    navigate(SELECT_PATH);
  };

  const submit = async () => {
    const trimmed = name.trim();
    if (trimmed.length === 0 || submitting) return;
    const roomIds = selectedRooms.map((room) => room.id);
    setSubmitting(true);
    try {
      if (folderId !== null) await updateChatFolder(folderId, trimmed, roomIds);
      else await createChatFolder(trimmed, roomIds);
      navigate(-1);
    } catch (error) {
      toast.error(apiErrorMessage(error, "폴더를 저장하지 못했어요. 다시 시도해주세요."));
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    setConfirmingDelete(false);
    if (folderId === null || submitting) return;
    setSubmitting(true);
    try {
      await deleteChatFolder(folderId);
      navigate(-1);
    } catch (error) {
      toast.error(apiErrorMessage(error, "폴더를 삭제하지 못했어요. 다시 시도해주세요."));
      setSubmitting(false);
    }
  };

  return (
    <ChatSubPageFrame>
      <AppHeader
        title={isEdit ? "폴더 수정" : "폴더 만들기"}
        trailing={<HeaderCheckButton enabled={canSubmit} loading={submitting} onClick={() => void submit()} />}
      />

      <main className="flex-1 px-5 py-6">
        <label htmlFor="chat-folder-name" className="text-body-md font-medium text-app-gray-700">
          폴더 이름
        </label>
        <input
          id="chat-folder-name"
          type="text"
          enterKeyHint="done"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="채팅방 폴더 이름을 입력해주세요"
          className="mt-2.5 w-full rounded-lg border border-app-gray-100 bg-white p-3.5 text-title-md text-app-gray-900 caret-app-main outline-none placeholder:text-app-gray-300 focus:border-app-main"
        />

        <div className="mt-12 flex h-7 items-center">
          <p className="flex-1 text-body-md font-medium text-app-gray-700">
            {selectedRooms.length === 0 ? "등록한 채팅방" : `등록한 채팅방 ${selectedRooms.length}`}
          </p>
          {selectedRooms.length > 0 && <OutlinedPillButton label="전체 해제" onClick={() => setSelectedRooms([])} />}
        </div>

        {loadingRooms && (
          <div className="mt-[18px] flex justify-center">
            <SmallSpinner />
          </div>
        )}

        <button
          type="button"
          disabled={loadingRooms}
          onClick={openRoomSelect}
          className={loadingRooms ? "mt-4 flex items-center" : "mt-[18px] flex items-center"}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-app-gray-100 text-app-gray-700">
            <Plus className="h-6 w-6" />
          </span>
          <span className="ml-3 text-title-md font-medium text-app-gray-600">채팅방 추가하기</span>
        </button>

        {selectedRooms.length > 0 && (
          <div className="mt-4">
            {selectedRooms.map((room) => (
              <SelectedRoomRow
                key={room.id}
                room={room}
                onRemove={() => setSelectedRooms((current) => current.filter((item) => item.id !== room.id))}
              />
            ))}
          </div>
        )}
      </main>

      {isEdit && (
        <div className="sticky bottom-0 bg-white px-5 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => setConfirmingDelete(true)}
            className="h-12 w-full rounded-lg border border-[#FFC0B8] bg-[#FFEFEF] text-title-md font-semibold text-app-error"
          >
            삭제하기
          </button>
        </div>
      )}

      <AlertDialog open={confirmingDelete} onOpenChange={setConfirmingDelete}>
        <AlertDialogContent className="gap-[30px]">
          <AlertDialogHeader className="space-y-0">
            <AlertDialogTitle className="text-app-gray-900">폴더 삭제하기</AlertDialogTitle>
            <AlertDialogDescription>삭제된 폴더는 복구되지 않아요.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-lg">취소</AlertDialogCancel>
            <AlertDialogAction className="rounded-lg bg-app-error-bg text-app-error" onClick={() => void confirmDelete()}>
              삭제하기
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ChatSubPageFrame>
  );
};

export default ApiChatFolderCreatePage;
