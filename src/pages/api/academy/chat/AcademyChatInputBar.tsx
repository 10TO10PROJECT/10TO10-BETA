// 학원 채팅방 하단 입력 바 (앱 academy_chat_room_page.dart 의 _buildInputBar · _CircleButton)와
// 사진을 가져올 곳을 고르는 시트 (앱 core/ui/chat/chat_image_send.dart 의 showChatImageSourceSheet).
// 앨범·카메라는 파일 선택 input 으로 대신한다.
import { useRef, useState, type ChangeEvent, type KeyboardEvent, type ReactNode } from "react";
import { Camera, Images } from "lucide-react";
import sendIcon from "@/assets/app/chat/send.png";
import imageIcon from "@/assets/app/common/image.png";
import { AcademySheetFrame, AcademyTintedIcon, AppColors } from "@/pages/api/academy/shared";

const IMAGE_ICON_SIZE = 22;
const SEND_ICON_SIZE = 28;

interface CircleButtonProps {
  label: string;
  asset: string;
  iconSize: number;
  /** false 면 비활성(흐린 아이콘) */
  enabled: boolean;
  onTap: () => void;
  /** true 면 아이콘 대신 진행 표시를 그린다. */
  loading?: boolean;
}

/** 입력 바 좌우의 원형 버튼 (44px) */
const CircleButton = ({ label, asset, iconSize, enabled, onTap, loading = false }: CircleButtonProps) => (
  <button
    type="button"
    aria-label={label}
    disabled={!enabled}
    // 버튼을 눌러도 입력창의 포커스(키보드)를 유지한다.
    onMouseDown={(event) => event.preventDefault()}
    onClick={onTap}
    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-app-gray-100"
  >
    {loading ? (
      <span className="h-[18px] w-[18px] animate-spin rounded-full border-2 border-app-gray-200 border-t-app-green2" />
    ) : (
      <AcademyTintedIcon asset={asset} size={iconSize} color={enabled ? AppColors.gray700 : "#A1A3A5"} />
    )}
  </button>
);

interface SourceRowProps {
  icon: ReactNode;
  label: string;
  onTap: () => void;
}

const SourceRow = ({ icon, label, onTap }: SourceRowProps) => (
  <button type="button" onClick={onTap} className="flex h-14 w-full items-center gap-4 px-5 text-left text-app-gray-600">
    {icon}
    <span className="text-title-md">{label}</span>
  </button>
);

interface AcademyChatInputBarProps {
  value: string;
  onChange: (value: string) => void;
  /** 첫 로드 전·실패 상태이거나 전송·업로드 중에는 false */
  canSend: boolean;
  isSending: boolean;
  onSendText: () => void;
  onPickImage: (file: File) => void;
}

const AcademyChatInputBar = ({ value, onChange, canSend, isSending, onSendText, onPickImage }: AcademyChatInputBarProps) => {
  const [isSourceSheetOpen, setIsSourceSheetOpen] = useState(false);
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

  const pickFrom = (input: HTMLInputElement | null) => {
    setIsSourceSheetOpen(false);
    input?.click();
  };

  return (
    <div className="shrink-0 border-t border-app-gray-100 bg-white pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center gap-2 p-3">
        <CircleButton
          label="사진 보내기"
          asset={imageIcon}
          iconSize={IMAGE_ICON_SIZE}
          enabled={canSend}
          onTap={() => setIsSourceSheetOpen(true)}
        />
        <div className="flex h-11 min-w-0 flex-1 items-center rounded-[22px] bg-app-gray-100 px-4">
          <input
            type="text"
            enterKeyHint="send"
            placeholder="메시지 입력"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full min-w-0 border-0 bg-transparent text-[15px] text-app-text outline-none placeholder:text-app-gray-500"
          />
        </div>
        <CircleButton
          label="전송"
          asset={sendIcon}
          iconSize={SEND_ICON_SIZE}
          enabled={canSend}
          onTap={onSendText}
          loading={isSending}
        />
      </div>

      <AcademySheetFrame open={isSourceSheetOpen} onOpenChange={setIsSourceSheetOpen} label="사진 가져오기">
        <div className="pb-2">
          <SourceRow icon={<Images size={24} />} label="앨범에서 선택" onTap={() => pickFrom(galleryInputRef.current)} />
          <SourceRow icon={<Camera size={24} />} label="카메라로 촬영" onTap={() => pickFrom(cameraInputRef.current)} />
        </div>
      </AcademySheetFrame>

      <input ref={galleryInputRef} type="file" accept="image/*" hidden onChange={handleFileChange} />
      <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" hidden onChange={handleFileChange} />
    </div>
  );
};

export default AcademyChatInputBar;
