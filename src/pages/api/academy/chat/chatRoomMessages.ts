// 채팅방 컨트롤러가 쓰는 메시지 목록 계산(순수 함수). 앱 `core/chat/chat_room_controller.dart` 의
// poll · _receive 안의 판정 부분을 옮긴 것.
import { mergeChatMessages, type ChatMessage, type ChatMessagesPage } from "@/lib/api/chatMessages";

/** 임시 메시지와 서버가 돌려준 내 메시지가 같은지 보는 값. 사진은 문구 없이 오므로 파일 주소로 비교한다. */
export const echoKey = (message: ChatMessage): string =>
  message.type === "IMAGE" ? `IMAGE|${message.fileUrl ?? ""}` : `${message.type}|${message.content?.trim() ?? ""}`;

export function sameMessages(a: readonly ChatMessage[], b: readonly ChatMessage[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((message, index) => message.id === b[index].id && message.content === b[index].content);
}

/** 확정을 기다리는 임시 메시지들 */
export interface PendingTemps {
  /** 전송 응답을 기다리는 임시 메시지 id */
  sendingTempId: number | null;
  /** 전송은 됐지만 응답을 해석하지 못한 임시 메시지 id → 등록 순번 */
  unconfirmedTemps: ReadonlyMap<number, number>;
}

/**
 * 서버에 같은 내용이 보여 지워도 되는 임시 메시지 id.
 * 이 갱신이 시작되기 전(startSeq 이하)에 확정된 전송이거나, 같은 내용의 새 내 메시지가 왔으면 지운다.
 */
export function droppedTempIds(
  before: readonly ChatMessage[],
  page: ChatMessagesPage,
  pending: PendingTemps,
  startSeq: number,
): Set<number> {
  // 이미 아는 메시지는 제외해야 예전에 보낸 같은 문구와 헷갈리지 않는다.
  const existingIds = new Set(before.map((message) => message.id));
  const mineKeys = new Set(
    page.messages.filter((message) => message.isMine && !existingIds.has(message.id)).map(echoKey),
  );
  const dropped = new Set<number>();
  for (const message of before) {
    const seq = pending.unconfirmedTemps.get(message.id);
    const echoed = mineKeys.has(echoKey(message));
    const unconfirmedDone = seq !== undefined && (seq <= startSeq || echoed);
    if (unconfirmedDone || (message.id === pending.sendingTempId && echoed)) dropped.add(message.id);
  }
  return dropped;
}

export interface PolledMerge {
  messages: ChatMessage[];
  /** 최신 페이지가 아는 메시지와 이어지지 않아 목록을 최신 페이지로 새로 시작했는지 */
  hasGap: boolean;
}

/** 지울 임시 메시지를 뺀 목록에 최신 페이지를 합친다. 사이가 비면 임시 메시지만 남기고 새로 시작한다. */
export function mergePolledPage(
  before: readonly ChatMessage[],
  page: ChatMessagesPage,
  dropped: ReadonlySet<number>,
): PolledMerge {
  const kept = before.filter((message) => !dropped.has(message.id));
  const knownIds = new Set(kept.filter((message) => message.id > 0).map((message) => message.id));
  const hasGap =
    knownIds.size > 0 && page.messages.length > 0 && !page.messages.some((message) => knownIds.has(message.id));
  const base = hasGap ? kept.filter((message) => message.id < 0) : kept;
  return { messages: mergeChatMessages(base, page.messages), hasGap };
}

export interface ReceivedMerge {
  messages: ChatMessage[];
  /** 받은 메시지가 대신한 임시 메시지 id. 없으면 null */
  replacedTempId: number | null;
}

/**
 * 실시간으로 받은 메시지 하나를 붙인다. 전송 응답보다 먼저 온 내 메시지는 같은 내용의
 * 임시 메시지 하나를 대신한다(지금 보내는 중인 메시지를 먼저 본다).
 */
export function mergeReceivedMessage(
  current: readonly ChatMessage[],
  message: ChatMessage,
  pending: PendingTemps,
): ReceivedMerge {
  const isNew = !current.some((item) => item.id === message.id);
  if (!message.isMine || !isNew) return { messages: mergeChatMessages(current, [message]), replacedTempId: null };

  const key = echoKey(message);
  const same = (item: ChatMessage): boolean => echoKey(item) === key;
  const temp =
    current.find((item) => item.id === pending.sendingTempId && same(item)) ??
    current.find((item) => pending.unconfirmedTemps.has(item.id) && same(item));
  if (!temp) return { messages: mergeChatMessages(current, [message]), replacedTempId: null };

  const withoutTemp = current.filter((item) => item.id !== temp.id);
  return { messages: mergeChatMessages(withoutTemp, [message]), replacedTempId: temp.id };
}
