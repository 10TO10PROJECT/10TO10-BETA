import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useChatMessages } from "@/hooks/useChatMessages";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import AppTag from "@/components/app/AppTag";
import { AcademyInitialAvatar, ChatLoading } from "@/components/app/chat/ChatParts";
import {
  ChatIncomingMessage,
  ChatInputBar,
  ChatOutgoingMessage,
  ChatSystemNotice,
} from "@/components/app/chat/ChatMessageParts";
import { formatChatBubbleTime } from "@/components/app/chat/chatFormat";

const AdminChatRoomPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const fromChatManagement = (location.state as { from?: string } | null)?.from === 'chat-management';
  const { messages, roomInfo, loading, userId, sendMessage, acceptChatRequest, isStaffForThisRoom } = useChatMessages(id);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageInputRef = useRef<HTMLInputElement>(null);

  const isPending = roomInfo?.status === 'pending';
  const showAcceptButton = isPending && isStaffForThisRoom;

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

  const handleAccept = async () => {
    if (accepting) return;
    setAccepting(true);
    const result = await acceptChatRequest();
    if (result.success) {
      toast.success("채팅 상담을 수락했습니다. 이제 메시지를 주고받을 수 있습니다.");
    } else if (result.error) {
      toast.error(result.error);
    }
    setAccepting(false);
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

  const parentName = roomInfo.parent_profile?.user_name || '학부모';

  return (
    <div className="min-h-screen bg-app-shell">
      <div className="mx-auto flex min-h-screen max-w-lg flex-col bg-app-gray-50">
        {/* 헤더 */}
        <header className="sticky top-0 z-40 flex h-16 items-center border-b border-app-gray-100 bg-white px-3">
          <button
            type="button"
            aria-label="뒤로"
            onClick={() => navigate(fromChatManagement ? "/admin/chat-management" : "/admin/chats")}
            className="flex h-9 w-9 shrink-0 items-center justify-center text-app-text"
          >
            <ChevronLeft className="h-6 w-6" strokeWidth={1.75} />
          </button>
          <h1 className="ml-2 min-w-0 flex-1 truncate text-[18px] font-medium leading-[26px] text-app-gray-900">
            {parentName}
          </h1>
          <AppTag tone="gray" className="ml-2 shrink-0 text-[11px] leading-4">관리자</AppTag>
        </header>

        {/* 메시지 영역 */}
        <main className="flex flex-1 flex-col px-4 py-4">
          {messages.length === 0 ? (
            <div className="flex flex-1 items-center justify-center">
              <p className="text-body-md text-app-text-sub">아직 메시지가 없습니다</p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {messages.map((message) => {
                const isChatRequest = message.message_type === 'chat_request';
                const isChatAccepted = message.message_type === 'chat_accepted';
                if (isChatRequest) {
                  return (
                    <div key={message.id} className="flex w-full flex-col items-center space-y-3">
                      <ChatSystemNotice variant="academy">{message.content}</ChatSystemNotice>
                      {showAcceptButton && (
                        <Button
                          onClick={handleAccept}
                          disabled={accepting}
                          className="rounded-full px-6"
                        >
                          {accepting ? "처리 중..." : "수락"}
                        </Button>
                      )}
                    </div>
                  );
                }
                if (isChatAccepted) {
                  return (
                    <ChatSystemNotice key={message.id} variant="academy">
                      {message.content}
                    </ChatSystemNotice>
                  );
                }
                const isParentMessage = message.sender_id === roomInfo.parent_id;

                // 학부모 메시지: 왼쪽, 프로필 + 닉네임 표시
                if (isParentMessage) {
                  return (
                    <ChatIncomingMessage
                      key={message.id}
                      variant="academy"
                      avatar={<AcademyInitialAvatar name={parentName} size={40} fontSize={15} />}
                      senderName={parentName}
                      content={message.content}
                      time={formatChatBubbleTime(message.created_at)}
                    />
                  );
                }

                // 학원 멤버(원장/강사 등) 메시지: 오른쪽, 프로필/닉네임 없이 말풍선만
                return (
                  <ChatOutgoingMessage
                    key={message.id}
                    variant="academy"
                    content={message.content}
                    time={formatChatBubbleTime(message.created_at)}
                  />
                );
              })}
            </div>
          )}
          <div ref={messagesEndRef} />
        </main>

        {/* 입력 바 - 수락 대기 중(강사)일 때는 수락 후 입력 가능 */}
        <ChatInputBar
          variant="academy"
          inputRef={messageInputRef}
          placeholder={showAcceptButton ? "위에서 수락한 후 메시지를 보낼 수 있습니다" : "메시지 입력"}
          value={newMessage}
          onChange={setNewMessage}
          onKeyPress={handleKeyPress}
          onSend={handleSendMessage}
          inputDisabled={sending || showAcceptButton}
          sendDisabled={!newMessage.trim() || sending || showAcceptButton}
          sending={sending}
        />
      </div>
    </div>
  );
};

export default AdminChatRoomPage;
