import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useChatRooms } from "@/hooks/useChatRooms";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import { Button } from "@/components/ui/button";
import { MessageCircle, Lock } from "lucide-react";
import type { ReactNode } from "react";
import AppHeader from "@/components/app/AppHeader";
import {
  AcademyInitialAvatar,
  ChatLoading,
  ChatUnreadBadge,
  TintedIcon,
} from "@/components/app/chat/ChatParts";
import { chatStaffLabel, formatChatListTime } from "@/components/app/chat/chatFormat";
import commentIcon from "@/assets/app/community/comment.png";

interface EmptyNoticeProps {
  icon: ReactNode;
  title: string;
  description: string;
  action: ReactNode;
}

/** 앱 채팅 관리의 빈 목록 안내 블록(점선 테두리 상자) */
const EmptyNotice = ({ icon, title, description, action }: EmptyNoticeProps) => (
  <div className="px-4 pt-5">
    <div className="flex flex-col items-center rounded-[14px] border border-dashed border-app-gray-300 bg-app-gray-50 px-4 py-9 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-[14px] border border-app-gray-100 bg-white">
        {icon}
      </div>
      <p className="mt-2 text-[13.5px] font-bold leading-5 text-app-text">{title}</p>
      <p className="mt-2 text-[12px] leading-[18px] text-app-text-sub">{description}</p>
      <div className="mt-4">{action}</div>
    </div>
  </div>
);

const ChatManagementPage = () => {
  const navigate = useNavigate();
  const { chatRooms, loading, userId } = useChatRooms(true, false);
  const [isOwner, setIsOwner] = useState<boolean | null>(null);

  useEffect(() => {
    const checkOwner = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        setIsOwner(false);
        return;
      }
      const { data } = await supabase
        .from("academies")
        .select("id")
        .eq("owner_id", session.user.id)
        .limit(1);
      setIsOwner(data != null && data.length > 0);
    };
    checkOwner();
  }, []);

  // 원장만: 본인 제외 다른 멤버 담당 채팅만 표시 (staff_user_id != null && staff_user_id !== 본인)
  const otherMembersRooms =
    userId && isOwner
      ? chatRooms.filter(
          (room) =>
            room.staff_user_id != null && room.staff_user_id !== userId
        )
      : [];

  if (isOwner === null || (isOwner && loading)) {
    return <ChatLoading />;
  }

  const myChatsButton = (
    <Button variant="outline" onClick={() => navigate("/admin/chats")}>
      <MessageCircle className="w-4 h-4 mr-2" />
      내 채팅 목록 보기
    </Button>
  );

  if (!isOwner) {
    return (
      <div className="min-h-screen bg-app-shell pb-28">
        <AppHeader title="채팅 관리" onBack={() => navigate("/admin/home")} showLogo />
        <main className="mx-auto max-w-lg">
          <EmptyNotice
            icon={<Lock className="h-6 w-6 text-app-gray-500" />}
            title="원장만 이용할 수 있습니다"
            description="학원 멤버들의 채팅 목록은 원장 계정에서만 확인할 수 있습니다."
            action={myChatsButton}
          />
        </main>
        <AdminBottomNavigation />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <AppHeader title="채팅 관리" onBack={() => navigate("/admin/home")} showLogo />

      <main className="mx-auto max-w-lg">
        <p className="border-b border-app-gray-100 px-4 py-3 text-[12px] leading-[18px] text-app-text-sub">
          본인을 제외한 학원 멤버(부원장·강사 등) 담당 채팅 목록입니다.
        </p>

        {otherMembersRooms.length === 0 ? (
          <EmptyNotice
            icon={<TintedIcon src={commentIcon} size={24} className="bg-app-gray-500" />}
            title="다른 멤버 담당 채팅이 없습니다"
            description="학원 멤버에게 할당된 상담이 없습니다."
            action={myChatsButton}
          />
        ) : (
          <div className="px-4">
            {otherMembersRooms.map((room) => {
              const hasUnread = room.unreadCount > 0;
              const parentName = room.parent_profile?.user_name || "학부모";
              const staffLabel = chatStaffLabel(room) || "담당자";
              return (
                <button
                  key={room.id}
                  type="button"
                  className="flex w-full items-center gap-3 border-b border-app-gray-100 py-3.5 text-left"
                  onClick={() => navigate(`/admin/chats/${room.id}`, { state: { from: 'chat-management' } })}
                >
                  <AcademyInitialAvatar name={parentName} size={44} fontSize={15} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3
                        className={
                          hasUnread
                            ? "min-w-0 flex-1 truncate text-[14px] font-bold leading-5 text-app-text"
                            : "min-w-0 flex-1 truncate text-[14px] font-medium leading-5 text-app-gray-500"
                        }
                      >
                        {parentName}
                      </h3>
                      <span
                        className={
                          hasUnread
                            ? "shrink-0 text-[11px] font-bold leading-4 text-app-error"
                            : "shrink-0 text-[11px] leading-4 text-app-gray-500"
                        }
                      >
                        {formatChatListTime(room.lastMessageAt)}
                      </span>
                    </div>
                    <div className="mt-[3px] flex items-center gap-2">
                      <p
                        className={
                          hasUnread
                            ? "min-w-0 flex-1 truncate text-[12.5px] font-bold leading-[18px] text-app-text"
                            : "min-w-0 flex-1 truncate text-[12.5px] leading-[18px] text-app-gray-500"
                        }
                      >
                        {room.lastMessage || "새로운 상담"}
                      </p>
                      {hasUnread && <ChatUnreadBadge count={room.unreadCount} />}
                    </div>
                    <div className="mt-1.5 flex">
                      <span className="inline-flex h-[18px] items-center rounded bg-app-gray-100 px-1.5 text-[10px] font-bold text-app-text-sub">
                        {staffLabel}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>

      <AdminBottomNavigation />
    </div>
  );
};

export default ChatManagementPage;
