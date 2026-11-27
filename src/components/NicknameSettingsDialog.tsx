import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";

// 앱 AppConfirmDialog 의 버튼 형태(48px, radius 10px, 좌우 꽉 참)
const DIALOG_CANCEL_CLASS =
  "flex h-12 flex-1 items-center justify-center rounded-[10px] bg-app-gray-50 text-title-md font-medium text-app-text";
const DIALOG_CONFIRM_CLASS =
  "flex h-12 flex-1 items-center justify-center rounded-[10px] bg-app-green2 text-title-md font-medium text-white disabled:opacity-50";

interface NicknameSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentNickname: string;
  userId: string;
  onSuccess?: (newNickname: string) => void;
}

const NicknameSettingsDialog = ({
  open,
  onOpenChange,
  currentNickname,
  userId,
  onSuccess,
}: NicknameSettingsDialogProps) => {
  const [nickname, setNickname] = useState(currentNickname);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!nickname.trim()) {
      toast.error("닉네임을 입력해주세요");
      return;
    }

    if (nickname.length > 20) {
      toast.error("닉네임은 20자 이하로 입력해주세요");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ user_name: nickname.trim() })
        .eq("id", userId);

      if (error) throw error;

      toast.success("닉네임이 변경되었습니다");
      onSuccess?.(nickname.trim());
      onOpenChange(false);
    } catch (error) {
      console.error("Error updating nickname:", error);
      toast.error("닉네임 변경에 실패했습니다");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-4rem)] max-w-sm gap-0 rounded-[20px] border-0 p-5 sm:rounded-[20px] [&>button]:hidden">
        <DialogHeader className="text-left">
          <DialogTitle className="text-[18px] font-semibold leading-[26px] tracking-normal text-app-text">
            닉네임 설정
          </DialogTitle>
        </DialogHeader>
        <div className="pb-6 pt-4">
          <label htmlFor="nickname" className="text-body-sm text-app-text">
            닉네임
          </label>
          <Input
            id="nickname"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="닉네임을 입력해주세요"
            maxLength={20}
            className="mt-2"
          />
          <p className="mt-2 text-body-sm text-app-gray-600">
            최대 20자까지 입력 가능합니다
          </p>
        </div>
        <DialogFooter className="flex-row gap-2 sm:space-x-0">
          <button type="button" onClick={() => onOpenChange(false)} className={DIALOG_CANCEL_CLASS}>
            취소
          </button>
          <button type="button" onClick={handleSave} disabled={saving} className={DIALOG_CONFIRM_CLASS}>
            {saving ? "저장 중..." : "저장"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default NicknameSettingsDialog;
