import { useState, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { X, Loader2 } from "lucide-react";
import MaskIcon from "@/components/app/community/MaskIcon";
import imageIcon from "@/assets/app/common/image.png";
import { toast } from "sonner";

interface MultiImageUploadProps {
  values: string[];
  onChange: (urls: string[]) => void;
  folder?: string;
  maxImages?: number;
  className?: string;
}

const MultiImageUpload = ({ 
  values, 
  onChange, 
  folder = "general", 
  maxImages = 5,
  className 
}: MultiImageUploadProps) => {
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleUpload = useCallback(async (files: FileList) => {
    const validFiles = Array.from(files).filter(file => {
      if (!file.type.startsWith("image/")) {
        toast.error(`${file.name}: 이미지 파일만 업로드 가능합니다`);
        return false;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name}: 파일 크기는 5MB 이하여야 합니다`);
        return false;
      }
      return true;
    });

    const remainingSlots = maxImages - values.length;
    if (validFiles.length > remainingSlots) {
      toast.error(`최대 ${maxImages}개까지 업로드 가능합니다`);
      validFiles.splice(remainingSlots);
    }

    if (validFiles.length === 0) return;

    setUploading(true);
    const newUrls: string[] = [];

    try {
      for (const file of validFiles) {
        const fileExt = file.name.split(".").pop();
        const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("academy-assets")
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        const { data } = supabase.storage
          .from("academy-assets")
          .getPublicUrl(fileName);

        newUrls.push(data.publicUrl);
      }

      onChange([...values, ...newUrls]);
      toast.success(`${newUrls.length}개의 이미지가 업로드되었습니다`);
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error(error.message || "업로드에 실패했습니다");
    } finally {
      setUploading(false);
    }
  }, [folder, onChange, values, maxImages]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) handleUpload(files);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) handleUpload(files);
  }, [handleUpload]);

  const handleRemove = (index: number) => {
    const newValues = [...values];
    newValues.splice(index, 1);
    onChange(newValues);
  };

  const canAddMore = values.length < maxImages;

  const isEmpty = values.length === 0;
  // 기존과 같이 이미지가 없을 때만 드래그 앤 드롭을 받는다.
  const dropHandlers = isEmpty
    ? { onDragEnter: handleDrag, onDragLeave: handleDrag, onDragOver: handleDrag, onDrop: handleDrop }
    : {};

  return (
    <div className={className}>
      {/* 앱 ImageAttachStrip: 80px 점선 추가 버튼 + 80px 썸네일 가로 줄 */}
      <div className="flex gap-2.5 overflow-x-auto pr-1.5 pt-1.5 scrollbar-hide" {...dropHandlers}>
        {(canAddMore || isEmpty) && (
          <button
            type="button"
            aria-label="이미지 추가"
            className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-[10px] border-[1.5px] border-dashed transition-colors ${
              dragActive ? "border-app-main bg-app-mint-light" : "border-app-gray-300 bg-white"
            }`}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? (
              <Loader2 className="h-6 w-6 animate-spin text-app-gray-400" />
            ) : (
              <MaskIcon src={imageIcon} size={28} className="bg-app-gray-400" />
            )}
          </button>
        )}

        {values.map((url, index) => (
          <div key={index} className="relative h-20 w-20 shrink-0">
            <img
              src={url}
              alt={`Preview ${index + 1}`}
              className="h-full w-full rounded-[10px] bg-app-gray-100 object-cover"
            />
            <button
              type="button"
              aria-label="이미지 삭제"
              className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-app-gray-800 text-white"
              onClick={() => handleRemove(index)}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}

        {/* 이미지가 없을 때의 안내 (드롭 영역 겸용) */}
        {isEmpty && (
          <div
            className="flex min-w-0 flex-1 cursor-pointer flex-col justify-center"
            onClick={() => inputRef.current?.click()}
          >
            <span className="text-[13px] font-medium leading-[18px] text-app-gray-700">
              {uploading ? "업로드 중..." : "클릭하거나 이미지를 드래그하세요"}
            </span>
            {!uploading && (
              <span className="mt-0.5 text-[12px] leading-[18px] text-app-gray-500">
                최대 {maxImages}장, 각 5MB 이하
              </span>
            )}
          </div>
        )}
      </div>

      {/* Uploading indicator when images exist */}
      {uploading && !isEmpty && (
        <div className="mt-2 flex items-center gap-1.5 text-[12px] leading-[18px] text-app-gray-600">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          업로드 중...
        </div>
      )}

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

export default MultiImageUpload;
