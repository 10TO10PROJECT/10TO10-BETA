import { useQuery } from "@tanstack/react-query";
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
