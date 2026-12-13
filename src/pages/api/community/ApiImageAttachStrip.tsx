import { useEffect, useMemo, useRef, type ChangeEvent } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import MaskIcon from "@/components/app/community/MaskIcon";
import imageIcon from "@/assets/app/common/image.png";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

interface ApiImageAttachStripProps {
  /** 아직 올리지 않은 첨부 파일. 업로드는 게시할 때 한다(앱과 같다). */
  files: File[];
  maxCount: number;
  disabled?: boolean;
  onChange: (files: File[]) => void;
}

/**
 * 글쓰기 화면의 이미지 첨부 줄 (80px 점선 추가 버튼 + 80px 썸네일, 가로 스크롤).
 * 남은 장수를 넘게 고르거나 5MB 를 넘는 파일은 알리고 뺀다.
 */
const ApiImageAttachStrip = ({ files, maxCount, disabled = false, onChange }: ApiImageAttachStripProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);

  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  const handlePick = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = "";
    const remain = maxCount - files.length;
    if (picked.length === 0 || remain <= 0) return;
    if (picked.length > remain) toast(`사진은 ${remain}장까지 더 첨부할 수 있어요.`);
    const candidates = picked.slice(0, remain);
    const accepted = candidates.filter((file) => file.size <= MAX_IMAGE_BYTES);
    if (accepted.length < candidates.length) toast("5MB 이하 이미지만 첨부할 수 있어요.");
    if (accepted.length > 0) onChange([...files, ...accepted]);
  };

  return (
    <div className="flex gap-2.5 overflow-x-auto pr-1.5 pt-1.5 scrollbar-hide">
      {files.length < maxCount && (
        <button
          type="button"
          aria-label="이미지 추가"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[10px] border-[1.5px] border-dashed border-app-gray-300"
        >
          <MaskIcon src={imageIcon} size={28} className="bg-app-gray-400" />
        </button>
      )}
      {previews.map((url, index) => (
        <div key={url} className="relative h-20 w-20 shrink-0">
          <img
            src={url}
            alt={`첨부 이미지 ${index + 1}`}
            className="h-full w-full rounded-[10px] bg-app-gray-100 object-cover"
          />
          <button
            type="button"
            aria-label="이미지 삭제"
            disabled={disabled}
            onClick={() => onChange(files.filter((_, fileIndex) => fileIndex !== index))}
            className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-app-gray-800 text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handlePick}
        disabled={disabled}
      />
    </div>
  );
};

export default ApiImageAttachStrip;
