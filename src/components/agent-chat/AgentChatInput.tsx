import { useState } from "react";
import sendIcon from "@/assets/app/chat/send.png";
import { cn } from "@/lib/utils";

interface AgentChatInputProps {
  placeholder: string;
  disabled: boolean;
  onSend: (text: string) => void;
  autoFocus?: boolean;
}

export function AgentChatInput({
  placeholder,
  disabled,
  onSend,
  autoFocus = false,
}: AgentChatInputProps) {
  const [value, setValue] = useState("");

  const handleSend = () => {
    if (!value.trim() || disabled) return;
    onSend(value.trim());
    setValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const canSend = value.trim().length > 0 && !disabled;

  return (
    <div className="sticky bottom-0 z-30 shrink-0 bg-white px-4 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
      <div className="flex items-center gap-2.5">
        <input
          type="text"
          enterKeyHint="send"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          autoFocus={autoFocus}
          className="h-8 min-w-0 flex-1 rounded-[20px] border-0 bg-app-gray-50 px-3 text-[14px] text-app-gray-900 outline-none placeholder:text-app-gray-400 disabled:cursor-not-allowed disabled:opacity-60"
        />
        <button
          type="button"
          aria-label="전송"
          onClick={handleSend}
          disabled={!canSend}
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-app-gray-100 disabled:cursor-not-allowed",
            !canSend && "opacity-50",
          )}
        >
          <img src={sendIcon} alt="" className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}
