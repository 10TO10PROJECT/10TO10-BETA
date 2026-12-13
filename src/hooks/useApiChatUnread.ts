import { useQuery } from "@tanstack/react-query";
import { fetchAcademyChatRooms, fetchAcademyChatViewer } from "@/lib/api/academyChat";
import { getChatRooms } from "@/lib/api/chat";
import { isApiAuthEnabled } from "@/lib/api/config";
import { tokenStorage } from "@/lib/api/tokenStorage";

const UNREAD_REFRESH_MS = 30_000;

/**
 * 앱 백엔드 로그인 방식에서 안 읽은 채팅이 있는지. 하단 탭의 채팅 배지에 쓴다.
 * 기존 방식(Supabase)에서는 조회하지 않고 false 를 돌려준다.
 */
export function useApiChatUnread(): boolean {
  const { data } = useQuery({
    queryKey: ["api", "chat", "unread"],
    queryFn: async () => (await getChatRooms()).some((room) => room.unreadCount > 0),
    enabled: isApiAuthEnabled && tokenStorage.accessToken !== null,
    refetchInterval: UNREAD_REFRESH_MS,
    retry: false,
  });
  return data ?? false;
}

/**
 * 앱 백엔드 방식에서 학원 계정에게 미응답 채팅이 있는지. 학원 하단 탭의 채팅 배지에 쓴다.
 * 학원 화면에서만 렌더링되는 하단 탭이 부르므로, 학부모 계정에서는 호출되지 않는다.
 */
export function useApiAcademyChatUnread(): boolean {
  const { data } = useQuery({
    queryKey: ["api", "academy-chat", "unread"],
    // 채팅 탭과 같이 내가 담당하는 방만 본다.
    queryFn: async () => {
      const viewer = await fetchAcademyChatViewer();
      return (await fetchAcademyChatRooms({ staffId: viewer.userId, unreadOnly: true })).length > 0;
    },
    enabled: isApiAuthEnabled && tokenStorage.accessToken !== null,
    refetchInterval: UNREAD_REFRESH_MS,
    retry: false,
  });
  return data ?? false;
}
