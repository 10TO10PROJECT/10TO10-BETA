import type { RefObject } from "react";
import { Loader2 } from "lucide-react";
import AppBottomBar from "@/components/app/AppBottomBar";
import MaskIcon from "@/components/app/community/MaskIcon";
import sendIcon from "@/assets/app/chat/send.png";

interface CommentInputBarProps {
  inputRef: RefObject<HTMLInputElement>;
  value: string;
  onChange: (value: string) => void;
  isSubmitting: boolean;
  placeholder: string;
  onSubmit: () => void;
  onBlur: () => void;
}

/** 게시글 상세 하단 댓글 입력 바: 둥근 입력칸 · 보내기 버튼. 보내는 중에는 입력칸을 막는다. */
const CommentInputBar = ({
  inputRef,
  value,
  onChange,
  isSubmitting,
  placeholder,
  onSubmit,
  onBlur,
}: CommentInputBarProps) => (
  <AppBottomBar className="px-4 pb-[calc(env(safe-area-inset-bottom)+0.625rem)] pt-2.5">
    <form
      className="flex items-center gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <input
        ref={inputRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        disabled={isSubmitting}
        placeholder={placeholder}
        enterKeyHint="send"
        className="h-8 min-w-0 flex-1 rounded-[20px] bg-app-gray-100 px-2.5 text-body-md text-app-gray-900 outline-none placeholder:text-app-gray-500"
      />
      {/* 전송 버튼을 눌러도 입력칸 포커스(답글 대상)가 풀리지 않게 mousedown 의 기본 동작을 막는다. */}
      <button
        type="submit"
        aria-label="보내기"
        disabled={isSubmitting}
        onMouseDown={(event) => event.preventDefault()}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-app-gray-100"
      >
        {isSubmitting ? (
          <Loader2 className="h-4 w-4 animate-spin text-app-green2" />
        ) : (
          <MaskIcon src={sendIcon} size={24} className="bg-app-gray-700" />
        )}
      </button>
    </form>
  </AppBottomBar>
);

export default CommentInputBar;
