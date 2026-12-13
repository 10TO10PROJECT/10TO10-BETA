// 학부모 채팅 목록·폴더 API. 앱 `features/chat/data/parent_chat_api.dart`,
// `parent_chat_repository.dart`, `models/parent_chat.dart` 를 옮긴 것.
//   GET    /api/parent/chat/folders
//   POST   /api/parent/chat/folders            { name, roomIds }
//   PATCH  /api/parent/chat/folders/{id}       { name, roomIds }
//   DELETE /api/parent/chat/folders/{id}
//   GET    /api/parent/chat/rooms?filter=ALL|REGISTERED  또는  ?folderId=
//   PATCH  /api/parent/chat/rooms/{id}/settings { isPinned?, isMuted? }
//   POST   /api/parent/chat/rooms/{id}/leave
// 메시지 쪽은 `chatMessages.ts` 에 있다.
import { z } from "zod";
import { apiRequest } from "./client";

const FOLDERS_PATH = "/api/parent/chat/folders";
const ROOMS_PATH = "/api/parent/chat/rooms";

export interface ParentChatFolder {
  id: number;
  name: string;
  roomIds: number[];
  /** 화면에 보일 방 개수. 서버 값(roomCount·count)이 없으면 roomIds 개수 */
  displayRoomCount: number;
}

export interface ParentChatRoom {
  id: number;
  organizationName: string;
  organizationLogoUrl: string | null;
  staffName: string | null;
  lastMessage: string | null;
  lastMessageAt: Date | null;
  unreadCount: number;
  isPinned: boolean;
  isMuted: boolean;
}

/**
 * 채팅방 목록 조회 키.
 * 전체 `{ filter: "ALL" }`, 등록된 학원 `{ filter: "REGISTERED" }`, 폴더 `{ folderId }`.
 */
export type ParentChatRoomsQuery =
  | { filter: "ALL" | "REGISTERED"; folderId: null }
  | { filter: null; folderId: number };

export const CHAT_ROOMS_ALL: ParentChatRoomsQuery = { filter: "ALL", folderId: null };
export const CHAT_ROOMS_REGISTERED: ParentChatRoomsQuery = { filter: "REGISTERED", folderId: null };
export const chatRoomsFolderQuery = (folderId: number): ParentChatRoomsQuery => ({ filter: null, folderId });

/**
 * `/p/chats/:id` 로 이동할 때 `navigate(path, { state })` 로 넘기는 값(앱 ChatRoomPage 의 생성자 인자).
 * 없으면(새로고침·직접 진입) 채팅방 화면이 목록에서 다시 찾는다.
 */
export interface ChatRoomRouteState {
  academyName: string;
  instructorName: string;
  organizationLogoUrl?: string | null;
}

/** 숫자 또는 숫자 문자열을 정수로 읽는다 (앱 readInt). */
export function readInt(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? Math.trunc(value) : null;
  if (typeof value !== "string") return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

const looseObject = z.record(z.unknown());
type Json = z.infer<typeof looseObject>;

const asObject = (value: unknown): Json | null => {
  const parsed = looseObject.safeParse(value);
  return parsed.success && !Array.isArray(value) ? parsed.data : null;
};

const asString = (value: unknown): string | null => (typeof value === "string" ? value : null);

const folderSchema = z
  .object({
    id: z.number(),
    name: z.string(),
    roomIds: z.unknown().optional(),
    roomCount: z.unknown().optional(),
    count: z.unknown().optional(),
  })
  .passthrough();

const foldersResponseSchema = z.object({ folders: z.array(folderSchema) }).passthrough();

function toFolder(raw: z.infer<typeof folderSchema>): ParentChatFolder {
  const roomIds = Array.isArray(raw.roomIds)
    ? raw.roomIds.map((value) => readInt(value) ?? 0).filter((id) => id > 0)
    : [];
  const roomCount = readInt(raw.roomCount ?? raw.count);
  return { id: raw.id, name: raw.name, roomIds, displayRoomCount: roomCount ?? roomIds.length };
}

const roomSchema = z
  .object({
    id: z.number(),
    lastMessage: z.string().nullish(),
    lastMessageAt: z.string().nullish(),
    unreadCount: z.number().nullish(),
    isPinned: z.boolean().nullish(),
    isMuted: z.boolean().nullish(),
  })
  .passthrough();

const roomsResponseSchema = z.object({ rooms: z.array(roomSchema) }).passthrough();

type ApiRoom = z.infer<typeof roomSchema>;

function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** 담당 직원 이름. 서버는 `subtitle` 로 보내지만 다른 키도 받는다 (앱 _normalizeRoomJson). */
function roomStaffName(raw: ApiRoom): string | null {
  if ("staffName" in raw) return asString(raw.staffName);
  const staff = asObject(raw.staff ?? raw.teacher);
  if (staff) return asString(staff.name ?? staff.staffName);
  return asString(raw.teacherName ?? raw.instructorName ?? raw.subtitle);
}

function roomUnreadCount(raw: ApiRoom): number {
  if (raw.unreadCount != null) return Math.trunc(raw.unreadCount);
  return raw.hasUnread === true ? 1 : 0;
}

function toRoom(raw: ApiRoom): ParentChatRoom {
  const organization = asObject(raw.organization);
  const organizationName =
    raw.organizationName ?? organization?.name ?? organization?.organizationName ?? raw.academyName ?? "";
  const organizationLogoUrl =
    raw.organizationLogoUrl ?? organization?.logoUrl ?? organization?.organizationLogoUrl ?? raw.logoUrl;
  return {
    id: raw.id,
    organizationName: typeof organizationName === "string" ? organizationName : String(organizationName),
    organizationLogoUrl: asString(organizationLogoUrl),
    staffName: roomStaffName(raw),
    lastMessage: raw.lastMessage ?? null,
    lastMessageAt: parseDate(raw.lastMessageAt),
    unreadCount: roomUnreadCount(raw),
    isPinned: raw.isPinned ?? false,
    isMuted: raw.isMuted ?? false,
  };
}

/** 목록 제목: `[학원명] 담당자`, 담당자가 없으면 학원명만 */
export function chatRoomDisplayTitle(room: Pick<ParentChatRoom, "organizationName" | "staffName">): string {
  const staff = room.staffName?.trim();
  return staff ? `[${room.organizationName}] ${staff}` : room.organizationName;
}

export async function getChatFolders(): Promise<ParentChatFolder[]> {
  const data = foldersResponseSchema.parse(await apiRequest(FOLDERS_PATH));
  return data.folders.map(toFolder);
}

/** folderId 가 있으면 그 폴더만, 없으면 filter(`ALL` | `REGISTERED`)로 조회한다. */
export async function getChatRooms(query: ParentChatRoomsQuery = CHAT_ROOMS_ALL): Promise<ParentChatRoom[]> {
  const requestQuery = query.folderId !== null ? { folderId: query.folderId } : { filter: query.filter ?? "ALL" };
  const data = roomsResponseSchema.parse(await apiRequest(ROOMS_PATH, { query: requestQuery }));
  return data.rooms.map(toRoom);
}

export async function createChatFolder(name: string, roomIds: number[]): Promise<void> {
  await apiRequest(FOLDERS_PATH, { method: "POST", body: { name, roomIds } });
}

export async function updateChatFolder(id: number, name: string, roomIds: number[]): Promise<void> {
  await apiRequest(`${FOLDERS_PATH}/${id}`, { method: "PATCH", body: { name, roomIds } });
}

export async function deleteChatFolder(id: number): Promise<void> {
  await apiRequest(`${FOLDERS_PATH}/${id}`, { method: "DELETE" });
}

/** 고정·알림 끔 설정. 전달한 필드만 본문에 넣는다. */
export async function updateChatRoomSettings(
  roomId: number,
  settings: { isPinned?: boolean; isMuted?: boolean },
): Promise<void> {
  const body = {
    ...(settings.isPinned !== undefined ? { isPinned: settings.isPinned } : {}),
    ...(settings.isMuted !== undefined ? { isMuted: settings.isMuted } : {}),
  };
  await apiRequest(`${ROOMS_PATH}/${roomId}/settings`, { method: "PATCH", body });
}

export async function leaveChatRoom(roomId: number): Promise<void> {
  await apiRequest(`${ROOMS_PATH}/${roomId}/leave`, { method: "POST" });
}
