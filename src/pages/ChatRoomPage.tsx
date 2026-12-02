import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useChatMessages } from "@/hooks/useChatMessages";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import { ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import { ChatLoading } from "@/components/app/chat/ChatParts";
import {
  ChatIncomingMessage,
  ChatInputBar,
  ChatOutgoingMessage,
  ChatSystemNotice,
} from "@/components/app/chat/ChatMessageParts";
import { firstChar, formatChatBubbleTime } from "@/components/app/chat/chatFormat";

const ChatRoomPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const { messages, roomInfo, loading, userId, isAdmin, sendMessage } = useChatMessages(id);
  const isPending = roomInfo?.status === 'pending';
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || sending) return;

    setSending(true);
    const result = await sendMessage(newMessage);
    if (result.success) {
      setNewMessage("");
      requestAnimationFrame(() => {
        messageInputRef.current?.focus();
      });
    } else if (result.error) {
      toast.error(result.error);
    }
    setSending(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleBack = () => {
    if (isAdmin) {
      navigate("/admin/chats");
    } else {
      navigate(`${prefix}/chats`);
    }
  };

  if (loading) {
    return <ChatLoading />;
  }

  if (!roomInfo) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <p className="text-body-md text-app-text-sub">채팅방을 찾을 수 없습니다</p>
      </div>
    );
  }

  const academyName = roomInfo.academy.name;
  const academyAvatar = (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-app-gray-200 text-body-md font-semibold text-app-gray-700">
      {roomInfo.academy.profile_image ? (
        <img
          src={roomInfo.academy.profile_image}
          alt={academyName}
          className="h-full w-full object-cover"
        />
      ) : (
        firstChar(academyName)
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-app-shell">
      <div className="mx-auto flex min-h-screen max-w-lg flex-col bg-app-gray-100">
        {/* 헤더 */}
        <header className="sticky top-0 z-40 flex items-center border-b border-app-gray-200 bg-app-gray-100 pb-2.5 pl-2 pr-5 pt-2">
          <button
            type="button"
            onClick={handleBack}
            aria-label="뒤로"
            className="flex h-11 w-11 shrink-0 items-center justify-center text-app-gray-700"
          >
            <ChevronLeft className="h-7 w-7" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            className="ml-0.5 min-w-0 flex-1 text-left"
            onClick={() => navigate(`${prefix}/academy/${roomInfo.academy.id}`)}
          >
            <h1 className="truncate text-title-lg font-semibold text-app-gray-900">{academyName}</h1>
            {(roomInfo.staff_profile?.user_name || roomInfo.staff_role_label) && (
              <p className="mt-0.5 truncate text-body-sm font-medium text-app-gray-600">
                {roomInfo.staff_profile?.user_name && roomInfo.staff_role_label
                  ? `${roomInfo.staff_profile.user_name} ${roomInfo.staff_role_label}님`
                  : roomInfo.staff_profile?.user_name
                    ? `${roomInfo.staff_profile.user_name}님`
                    : `${roomInfo.staff_role_label}님`}
              </p>
            )}
          </button>
        </header>

        {/* 메시지 영역 */}
        <main className="flex flex-1 flex-col px-4 py-4">
          {isPending && (
            <div className="mb-4 rounded-xl bg-app-yellow-bg px-4 py-3 text-center">
              <p className="text-body-md font-medium text-app-gray-900">강사가 수락할 때까지 기다려주세요.</p>
              <p className="mt-0.5 text-body-sm text-app-gray-600">수락 후 메시지를 보낼 수 있습니다.</p>
            </div>
          )}
          {messages.length === 0 && !isPending ? (
            <div className="flex flex-1 items-center justify-center">
              <p className="text-title-md text-app-gray-600">대화를 시작해보세요!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => {
                const isMe = message.sender_id === userId;
                const isChatRequest = message.message_type === 'chat_request';
                const isChatAccepted = message.message_type === 'chat_accepted';
                if (isChatRequest || isChatAccepted) {
                  return (
                    <ChatSystemNotice key={message.id} variant="parent">
                      {message.content}
                    </ChatSystemNotice>
                  );
                }
                if (isMe) {
                  return (
                    <ChatOutgoingMessage
                      key={message.id}
                      variant="parent"
                      content={message.content}
                      time={formatChatBubbleTime(message.created_at)}
                    />
                  );
                }
                return (
                  <ChatIncomingMessage
                    key={message.id}
                    variant="parent"
                    avatar={academyAvatar}
                    senderName={academyName}
                    content={message.content}
                    time={formatChatBubbleTime(message.created_at)}
                  />
                );
              })}
            </div>
          )}
          <div ref={messagesEndRef} />
        </main>

        {/* 입력 바 - 강사 수락 대기 중에는 비활성화 */}
        <ChatInputBar
          variant="parent"
          inputRef={messageInputRef}
          placeholder={isPending ? "강사가 수락할 때까지 대기 중..." : "메시지 입력"}
          value={newMessage}
          onChange={setNewMessage}
          onKeyPress={handleKeyPress}
          onSend={handleSendMessage}
          inputDisabled={sending || isPending}
          sendDisabled={!newMessage.trim() || sending || isPending}
          sending={sending}
        />
      </div>
    </div>
  );
};

export default ChatRoomPage;
