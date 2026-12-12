// 폴더 만들기·수정 화면과 채팅방 선택 화면이 주고받는 작성 중 값.
// 앱은 화면을 push 하고 pop 결과로 선택 목록을 돌려받지만, 웹은 화면이 경로로 나뉘고
// 새로고침해도 유지되어야 하므로 sessionStorage 에 둔다.
import { z } from "zod";
import { chatRoomDisplayTitle, type ParentChatRoom } from "@/lib/api/chat";
import { logError } from "@/lib/errorLogger";

const STORAGE_KEY = "tt-chat-folder-draft";

const selectableRoomSchema = z.object({
  id: z.number(),
  title: z.string(),
  subtitle: z.string(),
  /** 아바타 색·이니셜을 정하는 학원명 */
  organizationName: z.string(),
  logoUrl: z.string().nullable(),
});

const draftSchema = z.object({
  /** 수정 중인 폴더 id. 새 폴더면 null */
  folderId: z.number().nullable(),
  name: z.string(),
  rooms: z.array(selectableRoomSchema),
});

/** 채팅방 선택용 표시 모델 (앱 SelectableChatRoom) */
export type SelectableChatRoom = z.infer<typeof selectableRoomSchema>;
export type FolderDraft = z.infer<typeof draftSchema>;

export const toSelectableRoom = (room: ParentChatRoom): SelectableChatRoom => ({
  id: room.id,
  title: chatRoomDisplayTitle(room),
  subtitle: room.lastMessage ?? "",
  organizationName: room.organizationName,
  logoUrl: room.organizationLogoUrl,
});

export function readFolderDraft(): FolderDraft | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = draftSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch (error) {
    logError("chat.folderDraft.read", error);
    return null;
  }
}

export function writeFolderDraft(draft: FolderDraft): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch (error) {
    logError("chat.folderDraft.write", error);
  }
}

export function clearFolderDraft(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    logError("chat.folderDraft.clear", error);
  }
}
