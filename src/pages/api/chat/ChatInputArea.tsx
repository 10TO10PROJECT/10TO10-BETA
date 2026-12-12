// 채팅방 하단 입력 바와 첨부 메뉴 (앱 chat_room_page.dart 의 _buildInputBar · _buildAttachMenu).
// 앨범·카메라는 파일 선택 input 으로 대신한다. 파일·상담 예약은 앱과 같이 준비 중 안내만 한다.
import { useRef, type ChangeEvent, type KeyboardEvent } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import sendIcon from "@/assets/app/chat/send.png";
import cameraIcon from "@/assets/app/common/camera_chat.png";
import fileIcon from "@/assets/app/common/file.png";
import imageIcon from "@/assets/app/common/image.png";
import reservationIcon from "@/assets/app/common/reservation.png";

type AttachSource = "gallery" | "camera";

interface AttachMenuItem {
  label: string;
  icon: string;
  /** 사진을 보내는 항목이면 사진을 가져올 곳. 없으면 준비 중인 항목이다. */
  source?: AttachSource;
}

const ATTACH_ITEMS: AttachMenuItem[] = [
  { label: "앨범", icon: imageIcon, source: "gallery" },
  { label: "카메라", icon: cameraIcon, source: "camera" },
  { label: "파일", icon: fileIcon },
  { label: "상담 예약", icon: reservationIcon },
];

interface ChatInputAreaProps {
  value: string;
  onChange: (value: string) => void;
  canSend: boolean;
  isSending: boolean;
  isAttachOpen: boolean;
  onAttachOpenChange: (open: boolean) => void;
  onSendText: () => void;
  onPickImage: (file: File) => void;
}

const ChatInputArea = (props: ChatInputAreaProps) => {
  const { value, onChange, canSend, isSending, isAttachOpen, onAttachOpenChange, onSendText, onPickImage } = props;
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // 한글 조합 중의 Enter 는 글자 확정이므로 보내지 않는다.
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    onSendText();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // 같은 사진을 다시 고를 수 있게 비운다.
    event.target.value = "";
    if (file) onPickImage(file);
  };

  const handleAttachItem = (item: AttachMenuItem) => {
    if (!item.source) {
      toast(`${item.label} 첨부는 곧 지원될 예정이에요.`);
      return;
    }
    if (!canSend) return;
    onAttachOpenChange(false);
    (item.source === "camera" ? cameraInputRef : galleryInputRef).current?.click();
  };

  return (
    <div className="bg-white pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center gap-2.5 px-4 pb-3 pt-2.5">
        <button
          type="button"
          aria-label={isAttachOpen ? "첨부 메뉴 닫기" : "첨부 메뉴 열기"}
          onClick={() => onAttachOpenChange(!isAttachOpen)}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-app-gray-100 text-app-gray-700"
        >
          {isAttachOpen ? <X className="h-[22px] w-[22px]" /> : <Plus className="h-[22px] w-[22px]" />}
        </button>
        <input
          type="text"
          enterKeyHint="send"
          placeholder="메시지 입력"
          value={value}
          disabled={isSending}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => onAttachOpenChange(false)}
          className="h-8 min-w-0 flex-1 rounded-[20px] border-0 bg-app-gray-50 px-3 text-[14px] text-app-gray-900 outline-none placeholder:text-app-gray-400"
        />
        <button
          type="button"
          aria-label="전송"
          disabled={!canSend}
          onMouseDown={(event) => event.preventDefault()}
          onClick={onSendText}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-app-gray-100"
        >
          {isSending ? (
            <span className="h-[18px] w-[18px] animate-spin rounded-full border-2 border-app-gray-200 border-t-app-green2" />
          ) : (
            <img src={sendIcon} alt="" className="h-6 w-6" />
          )}
        </button>
      </div>

      {isAttachOpen && (
        <div className="flex justify-center gap-6 px-3 pb-5 pt-2">
          {ATTACH_ITEMS.map((item) => (
            <button key={item.label} type="button" onClick={() => handleAttachItem(item)} className="flex flex-col items-center">
              <span className="flex h-[52px] w-[52px] items-center justify-center rounded-[14px] bg-app-gray-50">
                <img src={item.icon} alt="" className="h-7 w-7" />
              </span>
              <span className="mt-1 text-body-sm text-app-text">{item.label}</span>
            </button>
          ))}
        </div>
      )}

      <input ref={galleryInputRef} type="file" accept="image/*" hidden onChange={handleFileChange} />
      <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" hidden onChange={handleFileChange} />
    </div>
  );
};

export default ChatInputArea;
