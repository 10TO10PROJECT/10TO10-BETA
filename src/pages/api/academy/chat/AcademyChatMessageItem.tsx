// 학원 채팅방 메시지 한 개: 시스템 안내 · 내 말풍선 · 아바타가 붙은 상대 말풍선.
// 앱 core/ui/chat/chat_message_item.dart 에 academy_chat_room_page.dart 의 _bubbleStyle 을 입힌 모양
// (Figma: 5 · ACA-CT · 채팅방). 사진은 미리보기로, 파일은 이름·크기로 보여 준다.
import { useState } from "react";
import { FileText, Image as ImageIcon } from "lucide-react";
import { AcademyInitialAvatar } from "@/components/app/chat/ChatParts";
import { formatChatListTime } from "@/components/app/chat/chatFormat";
import { chatFileSizeLabel, chatMessageDisplayText, type ChatMessage } from "@/lib/api/chatMessages";
import { cn } from "@/lib/utils";

interface AcademyChatMessageItemProps {
  message: ChatMessage;
  /** 서버가 발신자 이름을 주지 않을 때 보일 이름 */
  fallbackSenderName: string;
}

const AVATAR_SIZE = 40;
const AVATAR_FONT_SIZE = 15;

const TIME_CLASS = "shrink-0 text-[12px] leading-normal text-app-gray-500";
const CAPTION_CLASS = "text-[10px] font-medium leading-[14px] text-app-gray-600";

const ImagePlaceholder = ({ label }: { label: string }) => (
  <div className="flex h-[120px] w-[160px] flex-col items-center justify-center bg-app-gray-100">
    <ImageIcon className="h-8 w-8 text-app-gray-400" />
    <span className={cn("mt-1.5", CAPTION_CLASS)}>{label}</span>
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
      className="h-[180px] w-[180px] max-w-full rounded-lg object-cover"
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
        {sizeLabel && <p className={cn("mt-0.5", CAPTION_CLASS)}>{sizeLabel}</p>}
      </div>
    </div>
  );
};

/** 말풍선 최대 폭 240px(시안 값). 화면이 좁으면 더 줄어든다. */
const Bubble = ({ message }: { message: ChatMessage }) => (
  <div
    className={cn(
      "min-w-0 max-w-[240px] rounded-2xl",
      message.isMine ? "bg-app-mint" : "border border-app-gray-100 bg-white",
      message.type === "IMAGE" ? "p-1" : "px-[13px] py-2.5",
    )}
  >
    {message.type === "IMAGE" && <ImageContent message={message} />}
    {message.type === "FILE" && <FileContent message={message} />}
    {message.type !== "IMAGE" && message.type !== "FILE" && (
      <p className="whitespace-pre-wrap break-words text-[15px] font-medium leading-[1.45] text-app-gray-900">
        {chatMessageDisplayText(message)}
      </p>
    )}
  </div>
);

const AcademyChatMessageItem = ({ message, fallbackSenderName }: AcademyChatMessageItemProps) => {
  if (message.type === "SYSTEM") {
    return (
      <div className="flex w-full justify-center">
        <p className="whitespace-pre-wrap rounded-full bg-app-gray-100 px-3.5 py-1.5 text-center text-[12px] font-medium leading-[1.5] text-app-gray-700">
          {chatMessageDisplayText(message)}
        </p>
      </div>
    );
  }

  // 학원 모양은 시각이 비어 있어도 자리(간격)를 유지한다(앱 hideEmptyTime: false).
  const time = <span className={TIME_CLASS}>{formatChatListTime(message.createdAt)}</span>;
  if (message.isMine) {
    return (
      <div className="flex w-full items-end justify-end gap-1.5">
        {time}
        <Bubble message={message} />
      </div>
    );
  }

  const senderName = message.senderName?.trim() || fallbackSenderName;
  return (
    <div className="flex w-full items-start gap-2">
      <AcademyInitialAvatar name={senderName} size={AVATAR_SIZE} fontSize={AVATAR_FONT_SIZE} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] leading-normal text-app-gray-800">{senderName}</p>
        <div className="mt-1 flex items-end gap-1.5">
          <Bubble message={message} />
          {time}
        </div>
      </div>
    </div>
  );
};

export default AcademyChatMessageItem;
