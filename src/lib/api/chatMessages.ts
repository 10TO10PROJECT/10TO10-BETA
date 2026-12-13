// 학부모 채팅 메시지 모델·API. 앱 `core/chat/chat_message.dart`, `chat_message_list.dart`,
// `chat_room_data_source.dart` 와 `parent_chat_repository.dart` 의 메시지 부분을 옮긴 것.
//   GET   /api/parent/chat/rooms/{id}/messages?limit=30&cursor=
//   POST  /api/parent/chat/rooms/{id}/messages  { type, content, fileUrl?, fileName?, fileSize? }
//   PATCH /api/parent/chat/rooms/{id}/read
// 서버 응답 키가 화면·버전마다 조금씩 달라 앱과 같이 별칭을 폭넓게 받는다.
import { z } from "zod";
import { apiRequest } from "./client";
import { readInt } from "./chat";

const ROOMS_PATH = "/api/parent/chat/rooms";
const DEFAULT_PAGE_LIMIT = 30;
const BYTES_PER_KB = 1024;
const BYTES_PER_MB = BYTES_PER_KB * BYTES_PER_KB;
const ONE_DECIMAL_KB_LIMIT = 10 * BYTES_PER_KB;

/** 사진 메시지의 content. 서버가 content 없는 메시지를 400 으로 거절하므로 넣어 보낸다. */
export const CHAT_IMAGE_MESSAGE_CONTENT = "사진";

export type ChatMessageType = "TEXT" | "IMAGE" | "FILE" | "SYSTEM";

export interface ChatMessage {
  /** 서버 id. 전송 응답을 기다리는 임시 메시지는 음수 */
  id: number;
  type: ChatMessageType;
  content: string | null;
  fileUrl: string | null;
  fileName: string | null;
  fileSize: number | null;
  createdAt: Date | null;
  isMine: boolean;
  senderName: string | null;
  senderId: number | null;
}

export interface ChatMessagesPage {
  messages: ChatMessage[];
  nextCursor: string | null;
  hasMore: boolean;
}

/** 업로드를 마친 사진 */
export interface ChatImageUpload {
  fileUrl: string;
  fileName: string;
  /** 바이트 단위 */
  fileSize: number;
}

const jsonSchema = z.record(z.unknown());
type Json = z.infer<typeof jsonSchema>;

const asJson = (value: unknown): Json | null => {
  if (Array.isArray(value)) return null;
  const parsed = jsonSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
};

const asString = (value: unknown): string | null => (typeof value === "string" ? value : null);

function messageTypeFromApi(value: unknown): ChatMessageType {
  const upper = String(value ?? "").toUpperCase();
  return upper === "IMAGE" || upper === "FILE" || upper === "SYSTEM" ? upper : "TEXT";
}

function parseDate(value: unknown): Date | null {
  if (value === null || value === undefined) return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}

/** 발신자 id: `senderId`, `sender.id` 중 처음 있는 것. 펼친 값(normalized)을 먼저 본다. */
function readSenderId(normalized: Json, json: Json): number | null {
  const read = (map: Json): number | null => readInt(map.senderId ?? asJson(map.sender)?.id);
  return read(normalized) ?? read(json);
}

/** 내 메시지 판정(학부모). 명시 값 → 발신자 유형 → `isSender` 순. */
function isMineForParent(normalized: Json, json: Json): boolean {
  if (typeof normalized.isMine === "boolean") return normalized.isMine;
  if (typeof json.isMine === "boolean") return json.isMine;
  if (typeof json.mine === "boolean") return json.mine;

  const senderType = String(json.senderType ?? asJson(json.sender)?.type ?? "").toUpperCase();
  if (senderType.includes("PARENT") || senderType === "ME") return true;

  return typeof json.isSender === "boolean" ? json.isSender : false;
}

function parseMessage(json: Json): ChatMessage {
  const nested = asJson(json.message);
  const normalized: Json = nested ? { ...json, ...nested } : json;
  const sender = asJson(json.sender ?? json.staff ?? json.user);
  // 앱과 같이 `senderName` 키가 있으면(null 이어도) 그 값을 쓴다.
  const senderName = "senderName" in normalized ? normalized.senderName : (sender?.name ?? sender?.nickname);
  const fileSize = normalized.fileSize ?? json.size ?? json.attachmentSize;

  return {
    id: readInt(normalized.id ?? json.messageId) ?? 0,
    type: messageTypeFromApi(normalized.type ?? "TEXT"),
    content: asString(normalized.content ?? json.text ?? json.body),
    fileUrl: asString(normalized.fileUrl ?? json.url ?? json.attachmentUrl),
    fileName: asString(normalized.fileName ?? json.name ?? json.attachmentName),
    fileSize: typeof fileSize === "number" ? Math.trunc(fileSize) : null,
    createdAt: parseDate(normalized.createdAt ?? json.sentAt ?? json.created_at ?? json.timestamp),
    isMine: isMineForParent(normalized, json),
    senderName: asString(senderName),
    senderId: readSenderId(normalized, json),
  };
}

/** 메시지 목록 응답 해석 (목록·커서 키 별칭 허용) */
function parseMessagesPage(data: unknown): ChatMessagesPage {
  const json = jsonSchema.parse(data);
  const pagination = asJson(json.pagination);
  const rawList = json.messages ?? json.items ?? json.data ?? json.list;
  const messages = Array.isArray(rawList) ? rawList.map((item) => parseMessage(jsonSchema.parse(item))) : [];

  const cursor = json.nextCursor ?? json.cursor ?? json.next ?? pagination?.nextCursor ?? null;
  const rawHasMore = json.hasMore ?? json.hasNext ?? pagination?.hasMore;
  const cursorMeansMore = typeof cursor === "string" ? cursor.length > 0 : cursor !== null;

  return {
    messages,
    nextCursor: cursor === null ? null : String(cursor),
    hasMore: typeof rawHasMore === "boolean" ? rawHasMore : cursorMeansMore,
  };
}

/** 전송 응답 등에서 메시지 하나를 꺼낸다. 메시지가 아니면 null. */
function tryParseMessage(data: unknown): ChatMessage | null {
  const json = asJson(data);
  if (!json) return null;
  const nested = asJson(json.message);
  if (nested) return parseMessage(nested);
  return "id" in json || "content" in json || "type" in json ? parseMessage(json) : null;
}

/** 말풍선에 보일 문구. 문구가 없으면 종류에 맞는 대체 문구 */
export function chatMessageDisplayText(message: ChatMessage): string {
  const text = message.content?.trim();
  if (text) return text;
  if (message.type === "IMAGE") return "사진";
  if (message.type === "FILE") return message.fileName?.trim() || "파일";
  return message.type === "SYSTEM" ? "안내" : "";
}

export function chatFileSizeLabel(size: number | null): string {
  if (size === null || size <= 0) return "";
  if (size < BYTES_PER_KB) return `${size} B`;
  if (size < BYTES_PER_MB) return `${(size / BYTES_PER_KB).toFixed(size < ONE_DECIMAL_KB_LIMIT ? 1 : 0)} KB`;
  return `${(size / BYTES_PER_MB).toFixed(1)} MB`;
}

/** 메시지 정렬 기준. 시간 오름차순(시간 없는 메시지는 앞), 같으면 id 오름차순. */
export function compareChatMessages(a: ChatMessage, b: ChatMessage): number {
  const aAt = a.createdAt?.getTime() ?? null;
  const bAt = b.createdAt?.getTime() ?? null;
  if (aAt !== null && bAt !== null) {
    if (aAt !== bAt) return aAt - bAt;
  } else if (aAt !== null) {
    return 1;
  } else if (bAt !== null) {
    return -1;
  }
  return a.id - b.id;
}

/** id 로 중복을 없애고(같은 id 는 next 값 우선) 정렬한다. */
export function mergeChatMessages(current: readonly ChatMessage[], next: readonly ChatMessage[]): ChatMessage[] {
  const byId = new Map<number, ChatMessage>();
  for (const message of current) byId.set(message.id, message);
  for (const message of next) byId.set(message.id, message);
  return [...byId.values()].sort(compareChatMessages);
}

/** cursor 가 없으면 최신 페이지, 있으면 그보다 이전 페이지. */
export async function getChatMessages(roomId: number, cursor?: string | null): Promise<ChatMessagesPage> {
  const data = await apiRequest(`${ROOMS_PATH}/${roomId}/messages`, {
    query: { limit: DEFAULT_PAGE_LIMIT, cursor },
  });
  return parseMessagesPage(data);
}

/** TEXT 메시지 전송. 응답을 메시지로 해석하지 못하면 null. */
export async function sendChatTextMessage(roomId: number, content: string): Promise<ChatMessage | null> {
  const data = await apiRequest(`${ROOMS_PATH}/${roomId}/messages`, {
    method: "POST",
    body: { type: "TEXT", content },
  });
  return tryParseMessage(data);
}

/** IMAGE 메시지 전송. 응답을 메시지로 해석하지 못하면 null. */
export async function sendChatImageMessage(roomId: number, image: ChatImageUpload): Promise<ChatMessage | null> {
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
  return tryParseMessage(data);
}

export async function markChatRoomRead(roomId: number): Promise<void> {
  await apiRequest(`${ROOMS_PATH}/${roomId}/read`, { method: "PATCH" });
}
