import type { KeyboardEvent, ReactNode, RefObject } from "react";
import { cn } from "@/lib/utils";
import sendIcon from "@/assets/app/chat/send.png";
import { TintedIcon } from "./ChatParts";

/** parent = 학부모·학생 채팅방, academy = 학원 채팅방 (앱의 두 ChatBubbleStyle) */
export type ChatVariant = "parent" | "academy";

interface BubbleStyle {
  outgoing: string;
  incoming: string;
  text: string;
  time: string;
  name: string;
  system: string;
  /** 내 말풍선 / 상대 말풍선 최대 폭 */
  outgoingMax: string;
  incomingMax: string;
}

const BUBBLE_STYLES: Record<ChatVariant, BubbleStyle> = {
  parent: {
    outgoing: "rounded-xl rounded-tr-[4px] border border-app-gray-200 bg-app-mint px-3.5 py-2.5",
    incoming: "rounded-xl rounded-tl-[4px] border border-app-gray-200 bg-white px-3.5 py-2.5",
    text: "text-[14px] leading-[1.4] text-app-gray-900",
    time: "text-[10px] font-medium leading-[14px] text-app-gray-700",
    name: "text-[12px] font-medium leading-[18px] text-app-gray-900",
    system: "bg-app-gray-200 text-[10px] font-medium leading-[1.4] text-app-gray-700",
    outgoingMax: "max-w-[65%]",
    incomingMax: "",
  },
  academy: {
    outgoing: "rounded-2xl bg-app-mint px-[13px] py-2.5",
    incoming: "rounded-2xl border border-app-gray-100 bg-white px-[13px] py-2.5",
    text: "text-[15px] font-medium leading-[1.45] text-app-gray-900",
    time: "text-[12px] text-app-gray-500",
    name: "truncate text-[13px] text-app-gray-800",
    system: "bg-app-gray-100 text-[12px] font-medium leading-[1.5] text-app-gray-700",
    outgoingMax: "max-w-[240px]",
    incomingMax: "max-w-[240px]",
  },
};

interface SystemNoticeProps {
  variant: ChatVariant;
  children: ReactNode;
}

/** 가운데 정렬 시스템 안내 칩 */
export const ChatSystemNotice = ({ variant, children }: SystemNoticeProps) => (
  <div className="flex w-full justify-center">
    <div
      className={cn(
        "max-w-[85%] whitespace-pre-wrap rounded-[20px] px-3.5 py-1.5 text-center",
        BUBBLE_STYLES[variant].system,
      )}
    >
      {children}
    </div>
  </div>
);

interface OutgoingProps {
  variant: ChatVariant;
  content: string;
  time: string;
}

/** 내 말풍선: 시각이 말풍선 왼쪽 아래에 붙는다 */
export const ChatOutgoingMessage = ({ variant, content, time }: OutgoingProps) => {
  const style = BUBBLE_STYLES[variant];
  return (
    <div className="flex w-full items-end justify-end gap-1.5">
      {time && <span className={cn("shrink-0", style.time)}>{time}</span>}
      <div className={cn("min-w-0", style.outgoing, style.outgoingMax)}>
        <p className={cn("whitespace-pre-wrap break-words", style.text)}>{content}</p>
      </div>
    </div>
  );
};

interface IncomingProps extends OutgoingProps {
  avatar: ReactNode;
  senderName: string;
}

/** 상대 말풍선: 아바타 · 이름 · 말풍선, 시각은 말풍선 오른쪽 아래 */
export const ChatIncomingMessage = ({ variant, content, time, avatar, senderName }: IncomingProps) => {
  const style = BUBBLE_STYLES[variant];
  return (
    <div className="flex w-full items-start gap-2">
      {avatar}
      <div className="min-w-0 flex-1">
        <p className={style.name}>{senderName}</p>
        <div className="mt-1 flex items-end gap-1.5">
          <div className={cn("min-w-0", style.incoming, style.incomingMax)}>
            <p className={cn("whitespace-pre-wrap break-words", style.text)}>{content}</p>
          </div>
          {time && <span className={cn("shrink-0", style.time)}>{time}</span>}
        </div>
      </div>
    </div>
  );
};

interface ChatInputBarProps {
  variant: ChatVariant;
  inputRef: RefObject<HTMLInputElement>;
  value: string;
  onChange: (value: string) => void;
  onKeyPress: (event: KeyboardEvent) => void;
  onSend: () => void;
  placeholder: string;
  inputDisabled: boolean;
  sendDisabled: boolean;
  sending: boolean;
}

const Spinner = () => (
  <span className="h-[18px] w-[18px] animate-spin rounded-full border-2 border-app-gray-200 border-t-app-green2" />
);

/** 하단 입력 바. 앱의 첨부(+)·사진 버튼은 웹에 기능이 없어 두지 않는다. */
export const ChatInputBar = ({
  variant,
  inputRef,
  value,
  onChange,
  onKeyPress,
  onSend,
  placeholder,
  inputDisabled,
  sendDisabled,
  sending,
}: ChatInputBarProps) => {
  const isAcademy = variant === "academy";
  return (
    <div
      className={cn(
        "sticky bottom-0 z-30 bg-white",
        isAcademy
          ? "border-t border-app-gray-100 px-3 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]"
          : "px-4 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]",
      )}
    >
      <div className={cn("flex items-center", isAcademy ? "gap-2" : "gap-2.5")}>
        <input
          ref={inputRef}
          type="text"
          enterKeyHint="send"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyPress={onKeyPress}
          disabled={inputDisabled}
          className={cn(
            "min-w-0 flex-1 border-0 outline-none disabled:cursor-not-allowed disabled:opacity-60",
            isAcademy
              ? "h-11 rounded-[22px] bg-app-gray-100 px-4 text-[15px] text-app-text placeholder:text-app-gray-500"
              : "h-8 rounded-[20px] bg-app-gray-50 px-3 text-[14px] text-app-gray-900 placeholder:text-app-gray-400",
          )}
        />
        <button
          type="button"
          aria-label="전송"
          onMouseDown={(e) => e.preventDefault()}
          onClick={onSend}
          disabled={sendDisabled}
          className={cn(
            "flex shrink-0 items-center justify-center rounded-full bg-app-gray-100 disabled:cursor-not-allowed",
            isAcademy ? "h-11 w-11" : "h-8 w-8",
          )}
        >
          {sending ? (
            <Spinner />
          ) : isAcademy ? (
            <TintedIcon
              src={sendIcon}
              size={28}
              className={sendDisabled ? "bg-app-gray-400" : "bg-app-gray-700"}
            />
          ) : (
            <img src={sendIcon} alt="" className="h-6 w-6" />
          )}
        </button>
      </div>
    </div>
  );
};
