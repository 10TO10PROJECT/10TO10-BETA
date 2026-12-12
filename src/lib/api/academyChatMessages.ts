// 학원 채팅 메시지 해석. 앱 `core/chat/chat_message.dart` 의 방어적 파싱을 보는 사람(ChatViewer)까지 옮긴 것.
// 학부모용 `chatMessages.ts` 는 학부모 판정만 하므로, 학원(STAFF) 판정이 필요한 이쪽은 따로 둔다.
// 메시지·페이지 모양(ChatMessage, ChatMessagesPage)은 학부모 채팅과 같은 것을 쓴다.
import { z } from "zod";
import { readInt } from "./chat";
import type { ChatMessage, ChatMessageType, ChatMessagesPage } from "./chatMessages";

/** 메시지를 보는 사람. 내 메시지 판정 기준이다. */
export interface ChatViewer {
  /** 내 발신자 유형. 학원 앱은 `STAFF` */
  senderType: string;
  /** 내 user id. 서버가 발신자 id 를 주면 이것으로 판정한다. */
  userId: number | null;
}

/** 학원 viewer 에서 내 메시지로 보는 발신자 유형 (부분 일치) */
const STAFF_SENDER_TYPES = ["STAFF", "ACADEMY", "TEACHER", "CEO", "MASTER", "ADMIN"] as const;

const jsonSchema = z.record(z.unknown());
type Json = z.infer<typeof jsonSchema>;

const asJson = (value: unknown): Json | null => {
  if (Array.isArray(value)) return null;
  const parsed = jsonSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
};

const asString = (value: unknown): string | null => (typeof value === "string" ? value : null);

const isParentViewer = (viewer: ChatViewer): boolean => viewer.senderType.toUpperCase() === "PARENT";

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

function readSenderType(json: Json, viewer: ChatViewer): string {
  const sender = asJson(json.sender);
  // 학부모는 기존 규칙(`sender.type` 만)을 그대로 둔다.
  const role = isParentViewer(viewer) ? null : sender?.role;
  return String(json.senderType ?? sender?.type ?? role ?? "").toUpperCase();
}

/** 내 메시지 판정. 명시 값 → 발신자 id → 발신자 유형 → `isSender` 순. */
function isMine(normalized: Json, json: Json, viewer: ChatViewer): boolean {
  if (typeof normalized.isMine === "boolean") return normalized.isMine;
  if (typeof json.isMine === "boolean") return json.isMine;
  if (typeof json.mine === "boolean") return json.mine;

  const senderId = readSenderId(normalized, json);
  if (viewer.userId !== null && senderId !== null) return senderId === viewer.userId;

  const senderType = readSenderType(json, viewer);
  if (isParentViewer(viewer)) {
    if (senderType.includes("PARENT") || senderType === "ME") return true;
  } else if (senderType.length > 0) {
    // 학원 스태프 계열만 내 것. 학부모·학생·시스템·알 수 없는 유형은 아니다.
    return STAFF_SENDER_TYPES.some((type) => senderType.includes(type));
  }

  return typeof json.isSender === "boolean" ? json.isSender : false;
}

function parseMessage(json: Json, viewer: ChatViewer): ChatMessage {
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
    isMine: isMine(normalized, json, viewer),
    senderName: asString(senderName),
    senderId: readSenderId(normalized, json),
  };
}

/** 메시지 목록 응답 해석 (목록·커서 키 별칭 허용) */
function parseMessagesPage(json: Json, viewer: ChatViewer): ChatMessagesPage {
  const pagination = asJson(json.pagination);
  const rawList = json.messages ?? json.items ?? json.data ?? json.list;
  const messages = Array.isArray(rawList) ? rawList.map((item) => parseMessage(jsonSchema.parse(item), viewer)) : [];

  const cursor = json.nextCursor ?? json.cursor ?? json.next ?? pagination?.nextCursor ?? null;
  const rawHasMore = json.hasMore ?? json.hasNext ?? pagination?.hasMore;
  const cursorMeansMore = typeof cursor === "string" ? cursor.length > 0 : cursor !== null;

  return {
    messages,
    nextCursor: cursor === null ? null : String(cursor),
    hasMore: typeof rawHasMore === "boolean" ? rawHasMore : cursorMeansMore,
  };
}

const EMPTY_PAGE: ChatMessagesPage = { messages: [], nextCursor: null, hasMore: false };

/** 메시지 목록 응답 본문을 한 페이지로 읽는다. 객체면 그대로, 배열이면 메시지 목록으로, 그 밖에는 빈 페이지. */
export function parseChatMessagesResponse(data: unknown, viewer: ChatViewer): ChatMessagesPage {
  if (Array.isArray(data)) return parseMessagesPage({ messages: data }, viewer);
  const json = asJson(data);
  return json ? parseMessagesPage(json, viewer) : EMPTY_PAGE;
}

/** 전송 응답·실시간 이벤트에서 메시지 하나를 꺼낸다. 메시지가 아니면 null. */
export function tryParseChatMessage(data: unknown, viewer: ChatViewer): ChatMessage | null {
  const json = asJson(data);
  if (!json) return null;
  const nested = asJson(json.message);
  if (nested) return parseMessage(nested, viewer);
  return "id" in json || "content" in json || "type" in json ? parseMessage(json, viewer) : null;
}
