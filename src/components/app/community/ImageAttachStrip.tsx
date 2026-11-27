import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import MaskIcon from "@/components/app/community/MaskIcon";
import imageIcon from "@/assets/app/common/image.png";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const STORAGE_BUCKET = "academy-assets";

interface ImageAttachStripProps {
  values: string[];
  onChange: (urls: string[]) => void;
  folder?: string;
  maxImages?: number;
}

/**
 * 앱 ImageAttachStrip: 80px 점선 추가 버튼 + 80px 썸네일(우상단 X) 가로 스크롤 줄.
 * 업로드 규칙(이미지만, 5MB 이하, 저장 위치)은 MultiImageUpload 와 같다.
 */
const ImageAttachStrip = ({
  values,
  onChange,
  folder = "general",
  maxImages = 5,
}: ImageAttachStripProps) => {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const uploadFile = async (file: File): Promise<string> => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 11)}.${fileExt}`;
    const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(fileName, file);
    if (error) throw error;
    return supabase.storage.from(STORAGE_BUCKET).getPublicUrl(fileName).data.publicUrl;
  };

  const handleUpload = async (files: File[]) => {
    const validFiles = files.filter((file) => {
      if (!file.type.startsWith("image/")) {
        toast.error(`${file.name}: 이미지 파일만 업로드 가능합니다`);
        return false;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        toast.error(`${file.name}: 파일 크기는 5MB 이하여야 합니다`);
        return false;
      }
      return true;
    });

    const remainingSlots = maxImages - values.length;
    if (validFiles.length > remainingSlots) {
      toast.error(`최대 ${maxImages}개까지 업로드 가능합니다`);
    }
    const accepted = validFiles.slice(0, Math.max(0, remainingSlots));
    if (accepted.length === 0) return;

    setUploading(true);
    try {
      const newUrls: string[] = [];
      for (const file of accepted) {
        newUrls.push(await uploadFile(file));
      }
      onChange([...values, ...newUrls]);
      toast.success(`${newUrls.length}개의 이미지가 업로드되었습니다`);
    } catch (error: unknown) {
      console.error("Upload error:", error);
      toast.error(error instanceof Error && error.message ? error.message : "업로드에 실패했습니다");
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length > 0) handleUpload(files);
    event.target.value = "";
  };

  const handleRemove = (index: number) => {
    onChange(values.filter((_, i) => i !== index));
  };

  const canAddMore = values.length < maxImages;

  return (
    <div className="flex gap-2.5 overflow-x-auto pt-1.5 pr-1.5 scrollbar-hide">
      {canAddMore && (
        <button
          type="button"
          aria-label="이미지 추가"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[10px] border-[1.5px] border-dashed border-app-gray-300"
        >
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin text-app-gray-400" />
          ) : (
            <MaskIcon src={imageIcon} size={28} className="bg-app-gray-400" />
          )}
        </button>
      )}
      {values.map((url, index) => (
        <div key={url} className="relative h-20 w-20 shrink-0">
          <img
            src={url}
            alt={`첨부 이미지 ${index + 1}`}
            className="h-full w-full rounded-[10px] bg-app-gray-100 object-cover"
          />
          <button
            type="button"
            aria-label="이미지 삭제"
            onClick={() => handleRemove(index)}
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
        onChange={handleFileChange}
        disabled={uploading}
      />
    </div>
  );
};

export default ImageAttachStrip;
