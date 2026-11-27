import { useNavigate } from "react-router-dom";
import Logo from "@/components/Logo";
import { useChatRooms } from "@/hooks/useChatRooms";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import {
  AcademyParentAvatar,
  ChatLoading,
  ChatRoomRow,
  TintedIcon,
} from "@/components/app/chat/ChatParts";
import { formatChatListTime } from "@/components/app/chat/chatFormat";
import chatTabIcon from "@/assets/app/tabbar/chat.png";

const AdminChatListPage = () => {
  const navigate = useNavigate();
  const { chatRooms, loading } = useChatRooms(true, true);

  if (loading) {
    return <ChatLoading />;
  }

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      {/* 헤더 */}
      <header className="sticky top-0 z-40">
        <div className="mx-auto flex min-h-14 max-w-lg items-center bg-white py-2.5 pl-5 pr-4">
          <h1 className="flex-1 text-headline font-semibold text-app-text">채팅</h1>
          <Logo size="sm" showText={false} />
        </div>
      </header>

      <main className="mx-auto max-w-lg">
        {chatRooms.length === 0 ? (
          <div className="flex flex-col items-center px-10 pt-[22vh] text-center">
            <TintedIcon src={chatTabIcon} size={56} className="bg-app-gray-300" />
            <h3 className="mt-4 text-title-md font-medium text-app-gray-900">아직 채팅방이 없어요</h3>
            <p className="mt-1.5 text-body-md text-app-gray-500">
              학부모가 상담을 시작하면 채팅방이 표시됩니다
            </p>
          </div>
        ) : (
          <div className="space-y-1 pt-2">
            {chatRooms.map((room) => {
              const parentName = room.parent_profile?.user_name || '학부모';
              return (
                <ChatRoomRow
                  key={room.id}
                  onClick={() => navigate(`/admin/chats/${room.id}`)}
                  avatar={<AcademyParentAvatar name={parentName} />}
                  title={parentName}
                  titleClassName="text-app-gray-900"
                  time={formatChatListTime(room.lastMessageAt)}
                  preview={room.lastMessage || "새로운 상담"}
                  unreadCount={room.unreadCount}
                />
              );
            })}
          </div>
        )}
      </main>

      <AdminBottomNavigation />
    </div>
  );
};

export default AdminChatListPage;
