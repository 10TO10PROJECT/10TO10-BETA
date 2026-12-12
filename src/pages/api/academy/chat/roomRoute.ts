// 채팅방 화면으로 넘어갈 때의 경로와 넘기는 값 (앱 openAcademyChatRoom 의 인자).
import { z } from "zod";
import { academyChatRoomHeaderSubtitle, type AcademyChatRoomSummary } from "@/lib/api/academyChat";

export const ACADEMY_CHAT_TAB_PATH = "/admin/chats";

export const academyChatRoomPath = (roomId: number): string => `${ACADEMY_CHAT_TAB_PATH}/${roomId}`;

/**
 * `navigate(path, { state })` 로 넘기는 헤더 정보. 없으면(알림·새로고침·직접 진입)
 * 채팅방 화면이 단건 조회로 채운다.
 */
export const academyChatRoomRouteStateSchema = z.object({
  /** 헤더에 보여 줄 학부모 이름 */
  parentName: z.string().catch(""),
  /** 헤더 부제 (`지점명 · 담당 스태프명`). 없으면 숨긴다. */
  subtitle: z.string().nullish().catch(null),
});

export type AcademyChatRoomRouteState = z.infer<typeof academyChatRoomRouteStateSchema>;

export const academyChatRoomRouteState = (room: AcademyChatRoomSummary): AcademyChatRoomRouteState => ({
  parentName: room.parentName,
  subtitle: academyChatRoomHeaderSubtitle(room),
});
