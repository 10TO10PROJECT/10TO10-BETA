// 학원 채팅 API·모델. 앱 `features/academy/data/academy_chat_api.dart`, `academy_chat_repository.dart`,
// `models/academy_chat.dart` 를 옮긴 것.
//   GET   /api/academy/chat/staff
//   GET   /api/academy/chat/rooms?staffId=&unreadOnly=true
//   GET   /api/academy/chat/rooms/{id}
//   PATCH /api/academy/chat/rooms/{id}/settings  { isPinned?, isMuted? }
//   POST  /api/academy/chat/rooms/{id}/leave
//   GET   /api/academy/chat/rooms/{id}/messages?limit=30&cursor=
//   POST  /api/academy/chat/rooms/{id}/messages  { type, content, fileUrl?, fileName?, fileSize? }
//   PATCH /api/academy/chat/rooms/{id}/read
// 실시간 수신은 `academyChatSocket.ts`, 메시지 해석은 `academyChatMessages.ts` 에 있다.
import { z } from "zod";
import { fetchMe } from "./auth";
import { apiRequest } from "./client";
import {
  CHAT_IMAGE_MESSAGE_CONTENT,
  type ChatImageUpload,
  type ChatMessage,
  type ChatMessagesPage,
} from "./chatMessages";
import { parseChatMessagesResponse, tryParseChatMessage, type ChatViewer } from "./academyChatMessages";

const STAFF_PATH = "/api/academy/chat/staff";
const ROOMS_PATH = "/api/academy/chat/rooms";
const DEFAULT_PAGE_LIMIT = 30;

/** 학원 계정의 발신자 유형 */
export const ACADEMY_CHAT_SENDER_TYPE = "STAFF";

const staffSchema = z.object({
  id: z.number(),
  name: z.string().nullish(),
  role: z.string().nullish(),
});

const staffResponseSchema = z.object({ staff: z.array(staffSchema).nullish() });

/** 채팅 필터용 스태프 */
export interface AcademyChatStaff {
  id: number;
  name: string;
  role: string;
}

const refSchema = z.object({ id: z.number().nullish(), name: z.string().nullish() }).passthrough();

const roomSchema = z
  .object({
    id: z.number(),
    parentName: z.string().nullish(),
    parentInitial: z.string().nullish(),
    lastMessage: z.string().nullish(),
    lastMessageAt: z.unknown(),
    hasUnread: z.boolean().nullish(),
    staff: refSchema.nullish(),
    branch: refSchema.nullish(),
    unreadCount: z.number().nullish(),
    parentProfileImageUrl: z.string().nullish(),
    isPinned: z.boolean().nullish(),
    isMuted: z.boolean().nullish(),
  })
  .passthrough();

const roomsResponseSchema = z.object({ rooms: z.array(roomSchema).nullish() });

/** 채팅방 목록 한 줄. 채팅방 단건 조회 응답도 이 모델로 읽는다(단건에는 지점이 없다). */
export interface AcademyChatRoomSummary {
  id: number;
  parentName: string;
  parentInitial: string;
  lastMessage: string;
  lastMessageAt: Date | null;
  /** 학부모가 마지막으로 보낸(미응답) 방 */
  hasUnread: boolean;
  staffId: number | null;
  staffName: string;
  branchId: number | null;
  branchName: string;
  /** 안 읽은 메시지 개수. 응답에 없으면 null(hasUnread 점으로 대신 보여 준다). */
  unreadCount: number | null;
  parentProfileImageUrl: string | null;
  /** 고정·알림 끔. 방 목록 응답에는 아직 없어 없으면 null(모름)로 둔다. */
  isPinned: boolean | null;
  isMuted: boolean | null;
}

/** 방 목록 조회 조건 */
export interface AcademyChatRoomsQuery {
  staffId: number | null;
  unreadOnly: boolean;
}

function parseDate(value: unknown): Date | null {
  if (value === null || value === undefined) return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}

const firstCharacter = (text: string): string => Array.from(text)[0] ?? "";

function toRoom(raw: z.infer<typeof roomSchema>): AcademyChatRoomSummary {
  const parentName = raw.parentName ?? "";
  const parentInitial = raw.parentInitial ?? "";
  return {
    id: Math.trunc(raw.id),
    parentName,
    parentInitial: parentInitial.length > 0 ? parentInitial : firstCharacter(parentName),
    lastMessage: raw.lastMessage ?? "",
    lastMessageAt: parseDate(raw.lastMessageAt),
    hasUnread: raw.hasUnread ?? false,
    staffId: raw.staff?.id == null ? null : Math.trunc(raw.staff.id),
    staffName: raw.staff?.name ?? "",
    branchId: raw.branch?.id == null ? null : Math.trunc(raw.branch.id),
    branchName: raw.branch?.name ?? "",
    unreadCount: raw.unreadCount == null ? null : Math.trunc(raw.unreadCount),
    parentProfileImageUrl: raw.parentProfileImageUrl ?? null,
    isPinned: raw.isPinned ?? null,
    isMuted: raw.isMuted ?? null,
  };
}

/** 선택한 지점의 방인지. 지점이 없는 방과 지점을 정하지 못한 경우는 항상 보인다. */
export function isAcademyChatRoomInBranch(room: AcademyChatRoomSummary, selectedBranchId: number | null): boolean {
  return room.branchId === null || selectedBranchId === null || room.branchId === selectedBranchId;
}

/** 채팅방 헤더 부제 (`지점명 · 담당 스태프명`). 둘 다 없으면 null. */
export function academyChatRoomHeaderSubtitle(room: AcademyChatRoomSummary): string | null {
  const parts = [room.branchName, room.staffName.length > 0 ? `담당 ${room.staffName}` : ""];
  const subtitle = parts.filter((part) => part.length > 0).join(" · ");
  return subtitle.length > 0 ? subtitle : null;
}

/** [학원] 스태프 목록 (채팅 필터용) */
export async function fetchAcademyChatStaff(): Promise<AcademyChatStaff[]> {
  const data = staffResponseSchema.parse(await apiRequest(STAFF_PATH));
  return (data.staff ?? []).map((member) => ({
    id: Math.trunc(member.id),
    name: member.name ?? "",
    role: member.role ?? "",
  }));
}

/** [학원] 채팅방 목록 (최신 메시지 순). unreadOnly 는 켰을 때만 보낸다. */
export async function fetchAcademyChatRooms(query: AcademyChatRoomsQuery): Promise<AcademyChatRoomSummary[]> {
  const data = roomsResponseSchema.parse(
    await apiRequest(ROOMS_PATH, { query: { staffId: query.staffId, unreadOnly: query.unreadOnly ? "true" : null } }),
  );
  return (data.rooms ?? []).map(toRoom);
}

/** [학원] 채팅방 단건. 응답에 지점(branch)이 없어 지점 관련 값은 비어 있다. */
export async function fetchAcademyChatRoom(roomId: number): Promise<AcademyChatRoomSummary> {
  return toRoom(roomSchema.parse(await apiRequest(`${ROOMS_PATH}/${roomId}`)));
}

/** 고정·알림 끔 설정. 전달한 값만 본문에 넣는다. */
export async function updateAcademyChatRoomSettings(
  roomId: number,
  settings: { isPinned?: boolean; isMuted?: boolean },
): Promise<void> {
  const body = {
    ...(settings.isPinned !== undefined ? { isPinned: settings.isPinned } : {}),
    ...(settings.isMuted !== undefined ? { isMuted: settings.isMuted } : {}),
  };
  await apiRequest(`${ROOMS_PATH}/${roomId}/settings`, { method: "PATCH", body });
}

export async function leaveAcademyChatRoom(roomId: number): Promise<void> {
  await apiRequest(`${ROOMS_PATH}/${roomId}/leave`, { method: "POST" });
}

/** 메시지 목록. cursor 가 없으면 최신 메시지(서버가 읽음 처리)를 돌려준다. */
export async function getAcademyChatMessages(
  roomId: number,
  viewer: ChatViewer,
  cursor?: string | null,
): Promise<ChatMessagesPage> {
  const data = await apiRequest(`${ROOMS_PATH}/${roomId}/messages`, { query: { limit: DEFAULT_PAGE_LIMIT, cursor } });
  return parseChatMessagesResponse(data, viewer);
}

/** 텍스트 메시지 전송. 응답이 메시지 형태가 아니면 null. */
export async function sendAcademyChatText(roomId: number, text: string, viewer: ChatViewer): Promise<ChatMessage | null> {
  const data = await apiRequest(`${ROOMS_PATH}/${roomId}/messages`, {
    method: "POST",
    body: { type: "TEXT", content: text },
  });
  return tryParseChatMessage(data, viewer);
}

/** 사진 메시지 전송. 응답이 메시지 형태가 아니면 null. */
export async function sendAcademyChatImage(
  roomId: number,
  image: ChatImageUpload,
  viewer: ChatViewer,
): Promise<ChatMessage | null> {
  const data = await apiRequest(`${ROOMS_PATH}/${roomId}/messages`, {
    method: "POST",
    body: {
      type: "IMAGE",
      content: CHAT_IMAGE_MESSAGE_CONTENT,
      fileUrl: image.fileUrl,
      fileName: image.fileName,
      fileSize: image.fileSize,
    },
  });
  return tryParseChatMessage(data, viewer);
}

/** [학원] 채팅방 읽음 처리 */
export async function markAcademyChatRoomRead(roomId: number): Promise<void> {
  await apiRequest(`${ROOMS_PATH}/${roomId}/read`, { method: "PATCH" });
}

/** 학원 앱에서 메시지를 보는 사람(내 user id). 앱 academyChatViewerProvider */
export async function fetchAcademyChatViewer(): Promise<ChatViewer> {
  const me = await fetchMe();
  return { senderType: ACADEMY_CHAT_SENDER_TYPE, userId: me.id };
}
