// 학원 채팅방 화면과 컨트롤러를 잇는다 (앱 academy_chat_room_page.dart 의 _chat 생성·dispose,
// academy_chat_room_data_source.dart).
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  fetchAcademyChatViewer,
  getAcademyChatMessages,
  sendAcademyChatImage,
  sendAcademyChatText,
} from "@/lib/api/academyChat";
import type { ChatViewer } from "@/lib/api/academyChatMessages";
import { createAcademyChatRealtime } from "@/lib/api/academyChatSocket";
import {
  INITIAL_CHAT_ROOM_STATE,
  type ChatRoomDataSource,
  type ChatRoomState,
} from "@/pages/api/chat/chatRoomController";
import { academyKeys } from "@/pages/api/academy/shared";
import { AcademyChatRoomController } from "./academyChatRoomController";

/** 학원 채팅 쿼리 키 */
export const academyChatKeys = {
  /** 내 정보(메시지 판정용). 앱 academyChatViewerProvider 처럼 한 번 받으면 유지한다. */
  viewer: [...academyKeys.all, "chat", "viewer"] as const,
  staff: [...academyKeys.all, "chat", "staff"] as const,
  /** 조건별 방 목록의 공통 접두사. 무효화할 때 쓴다. */
  rooms: [...academyKeys.all, "chat", "rooms"] as const,
};

/**
 * 학원 채팅방 하나를 데이터 소스로 감싼다. 메시지 해석에 필요한 내 정보(viewer)는
 * 처음 부를 때 resolveViewer 로 받아 두고, 받지 못했으면 다음 호출에서 다시 받는다.
 */
function createAcademyChatRoomDataSource(roomId: number, resolveViewer: () => Promise<ChatViewer>): ChatRoomDataSource {
  let viewer: ChatViewer | null = null;
  const ensureViewer = async (): Promise<ChatViewer> => {
    viewer ??= await resolveViewer();
    return viewer;
  };
  return {
    fetchMessages: async (cursor) => getAcademyChatMessages(roomId, await ensureViewer(), cursor),
    sendText: async (text) => sendAcademyChatText(roomId, text, await ensureViewer()),
    sendImage: async (image) => sendAcademyChatImage(roomId, image, await ensureViewer()),
  };
}

interface UseAcademyChatRoomResult {
  controller: AcademyChatRoomController | null;
  state: ChatRoomState;
}

/** roomId 가 null(잘못된 주소)이면 아무것도 하지 않는다. */
export function useAcademyChatRoom(roomId: number | null): UseAcademyChatRoomResult {
  const queryClient = useQueryClient();
  const [controller, setController] = useState<AcademyChatRoomController | null>(null);
  const [state, setState] = useState<ChatRoomState>(INITIAL_CHAT_ROOM_STATE);

  useEffect(() => {
    if (roomId === null) return;
    // 내 정보 조회가 실패했던 경우 캐시된 오류 대신 다시 받는다.
    const resolveViewer = async (): Promise<ChatViewer> => {
      const viewer = await fetchAcademyChatViewer();
      queryClient.setQueryData(academyChatKeys.viewer, viewer);
      return viewer;
    };
    const next = new AcademyChatRoomController(
      createAcademyChatRoomDataSource(roomId, resolveViewer),
      createAcademyChatRealtime(roomId),
    );
    setController(next);
    setState(next.state);
    const unsubscribe = next.subscribe(() => setState(next.state));
    void next.loadInitial();
    // 화면을 떠나면 주기적 갱신 타이머를 멈추고 소켓 연결을 끊는다.
    return () => {
      unsubscribe();
      next.dispose();
    };
  }, [roomId, queryClient]);

  return { controller, state };
}
