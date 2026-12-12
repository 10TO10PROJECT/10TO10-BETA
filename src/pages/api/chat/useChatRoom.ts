// 채팅방 화면과 ChatRoomController 를 잇는다. 방에 들어올 때와 상대 메시지가 새로 올 때 읽음 처리한다
// (앱 chat_room_page.dart 의 initState · _markReadIfNewIncoming).
import { useEffect, useRef, useState } from "react";
import {
  getChatMessages,
  markChatRoomRead,
  sendChatImageMessage,
  sendChatTextMessage,
  type ChatMessage,
} from "@/lib/api/chatMessages";
import { logError } from "@/lib/errorLogger";
import { ChatRoomController, INITIAL_CHAT_ROOM_STATE, type ChatRoomState } from "./chatRoomController";

interface UseChatRoomResult {
  controller: ChatRoomController | null;
  state: ChatRoomState;
}

async function markRead(roomId: number): Promise<void> {
  try {
    await markChatRoomRead(roomId);
  } catch (error) {
    // 읽음 실패는 메시지 조회를 막지 않는다.
    logError("chat.room.markRead", error);
  }
}

function newestIncomingId(messages: readonly ChatMessage[]): number | null {
  return messages.reduce<number | null>(
    (newest, message) =>
      !message.isMine && message.id > 0 && (newest === null || message.id > newest) ? message.id : newest,
    null,
  );
}

/** roomId 가 null(잘못된 주소)이면 아무것도 하지 않는다. */
export function useChatRoom(roomId: number | null): UseChatRoomResult {
  const [controller, setController] = useState<ChatRoomController | null>(null);
  const [state, setState] = useState<ChatRoomState>(INITIAL_CHAT_ROOM_STATE);
  /** 읽음 처리한 상대 메시지 중 가장 최신 id. 첫 조회 결과로 정한다. */
  const lastReadIncomingId = useRef<number | null>(null);

  useEffect(() => {
    if (roomId === null) return;
    const next = new ChatRoomController({
      fetchMessages: (cursor) => getChatMessages(roomId, cursor),
      sendText: (text) => sendChatTextMessage(roomId, text),
      sendImage: (image) => sendChatImageMessage(roomId, image),
    });
    lastReadIncomingId.current = null;
    setController(next);
    setState(next.state);
    const unsubscribe = next.subscribe(() => setState(next.state));
    void next.loadInitial();
    void markRead(roomId);
    // 화면을 떠나면 주기적 갱신 타이머를 멈춘다.
    return () => {
      unsubscribe();
      next.dispose();
    };
  }, [roomId]);

  // 방에 있는 동안 갱신으로 상대 메시지가 새로 오면 다시 읽음 처리한다.
  useEffect(() => {
    if (roomId === null) return;
    const newest = newestIncomingId(state.messages);
    if (newest === null) return;
    const last = lastReadIncomingId.current;
    lastReadIncomingId.current = newest;
    if (last !== null && newest > last) void markRead(roomId);
  }, [roomId, state.messages]);

  return { controller, state };
}
