// 채팅방 메시지 한 개: 시스템 안내 · 내 말풍선 · 아바타가 붙은 상대 말풍선 (앱 ChatMessageItem, 학부모 모양).
// 공용 ChatMessageParts 의 말풍선은 글만 그리므로, 사진·파일 미리보기가 필요한 이 화면은 따로 그린다.
import { useState } from "react";
import { FileText, Image as ImageIcon } from "lucide-react";
import { ChatSystemNotice } from "@/components/app/chat/ChatMessageParts";
import { firstChar, formatChatListTime } from "@/components/app/chat/chatFormat";
import { chatFileSizeLabel, chatMessageDisplayText, type ChatMessage } from "@/lib/api/chatMessages";
import { cn } from "@/lib/utils";

interface ChatMessageItemProps {
  message: ChatMessage;
  /** 서버가 발신자 이름을 주지 않을 때 보일 이름 */
  fallbackSenderName: string;
  logoUrl: string | null;
}

const TIME_CLASS = "shrink-0 text-[10px] font-medium leading-[14px] text-app-gray-700";

const ImagePlaceholder = ({ label }: { label: string }) => (
  <div className="flex h-[120px] w-[160px] flex-col items-center justify-center bg-app-gray-100">
    <ImageIcon className="h-8 w-8 text-app-gray-400" />
    <span className="mt-1.5 text-[10px] font-medium leading-[14px] text-app-gray-600">{label}</span>
  </div>
);

const ImageContent = ({ message }: { message: ChatMessage }) => {
  const [failed, setFailed] = useState(false);
  const url = message.fileUrl?.trim();
  if (!url || failed) return <ImagePlaceholder label={chatMessageDisplayText(message)} />;
  return (
    <img
      src={url}
      alt="사진"
      className="h-[180px] w-[180px] rounded-lg object-cover"
      onError={() => setFailed(true)}
    />
  );
};

const FileContent = ({ message }: { message: ChatMessage }) => {
  const sizeLabel = chatFileSizeLabel(message.fileSize);
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-app-gray-100">
        <FileText className="h-5 w-5 text-app-gray-700" />
      </span>
      <div className="min-w-0">
        <p className="line-clamp-2 break-all text-body-md font-semibold text-app-gray-900">
          {chatMessageDisplayText(message)}
        </p>
        {sizeLabel && (
          <p className="mt-0.5 text-[10px] font-medium leading-[14px] text-app-gray-600">{sizeLabel}</p>
        )}
      </div>
    </div>
  );
};

const Bubble = ({ message }: { message: ChatMessage }) => (
  <div
    className={cn(
      "min-w-0 rounded-xl border border-app-gray-200",
      message.isMine ? "max-w-[65%] rounded-tr-[4px] bg-app-mint" : "rounded-tl-[4px] bg-white",
      message.type === "IMAGE" ? "p-1" : "px-3.5 py-2.5",
    )}
  >
    {message.type === "IMAGE" && <ImageContent message={message} />}
    {message.type === "FILE" && <FileContent message={message} />}
    {message.type !== "IMAGE" && message.type !== "FILE" && (
      <p className="whitespace-pre-wrap break-words text-[14px] leading-[1.4] text-app-gray-900">
        {chatMessageDisplayText(message)}
      </p>
    )}
  </div>
);

const SenderAvatar = ({ senderName, logoUrl }: { senderName: string; logoUrl: string | null }) => (
  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-app-gray-200 text-body-md font-semibold text-app-gray-700">
    {logoUrl ? <img src={logoUrl} alt="" className="h-full w-full object-cover" /> : firstChar(senderName)}
  </div>
);

const ChatMessageItem = ({ message, fallbackSenderName, logoUrl }: ChatMessageItemProps) => {
  if (message.type === "SYSTEM") {
    return <ChatSystemNotice variant="parent">{chatMessageDisplayText(message)}</ChatSystemNotice>;
  }

  const time = formatChatListTime(message.createdAt);
  if (message.isMine) {
    return (
      <div className="flex w-full items-end justify-end gap-1.5">
        {time && <span className={TIME_CLASS}>{time}</span>}
        <Bubble message={message} />
      </div>
    );
  }

  const senderName = message.senderName?.trim() || fallbackSenderName;
  return (
    <div className="flex w-full items-start gap-2">
      <SenderAvatar senderName={senderName} logoUrl={logoUrl} />
      <div className="min-w-0 flex-1">
        <p className="text-body-sm font-medium text-app-gray-900">{senderName}</p>
        <div className="mt-1 flex items-end gap-1.5">
          <Bubble message={message} />
          {time && <span className={TIME_CLASS}>{time}</span>}
        </div>
      </div>
    </div>
  );
};

export default ChatMessageItem;
