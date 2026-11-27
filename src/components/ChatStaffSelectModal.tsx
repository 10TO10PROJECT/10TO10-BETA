import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAcademyStaffForChat, AcademyStaffItem } from "@/hooks/useAcademyStaffForChat";
import { cn } from "@/lib/utils";
import { User } from "lucide-react";

interface ChatStaffSelectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  academyId: string | undefined;
  /** staffUserId, roleLabel(원장/부원장/강사 등). 강사면 수락 후 채팅 가능 */
  onSelect: (staffUserId: string, roleLabel: string) => void;
  selecting?: boolean;
}

function StaffCard({
  staff,
  isSelected,
  onSelect,
}: {
  staff: AcademyStaffItem;
  isSelected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border p-3 text-left",
        isSelected ? "border-app-green2 bg-app-mint" : "border-app-gray-100 bg-white"
      )}
    >
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-app-gray-100">
        <User className="h-6 w-6 text-app-gray-400" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-title-md font-semibold text-app-gray-900">{staff.name}</span>
          <span className="shrink-0 rounded bg-app-gray-50 px-1.5 py-0.5 text-caption-ss font-medium text-app-gray-800">
            {staff.roleLabel}
          </span>
        </div>
        <p className="mt-1 line-clamp-2 text-body-sm text-app-gray-800">
          {staff.description}
        </p>
      </div>
    </button>
  );
}

const ChatStaffSelectModal = ({
  open,
  onOpenChange,
  academyId,
  onSelect,
  selecting = false,
}: ChatStaffSelectModalProps) => {
  const { staff, loading } = useAcademyStaffForChat(academyId);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const handleConfirm = () => {
    if (selectedUserId) {
      const staffItem = staff.find((s) => s.user_id === selectedUserId);
      onSelect(selectedUserId, staffItem?.roleLabel ?? "관리자");
      setSelectedUserId(null);
      onOpenChange(false);
    }
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) setSelectedUserId(null);
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[85vh] w-[calc(100%-2.5rem)] max-w-lg flex-col gap-0 overflow-hidden rounded-[20px] border-0 bg-white p-0 sm:rounded-[20px]">
        <DialogHeader className="shrink-0 border-b border-app-gray-100 px-12 py-[17px] text-center sm:text-center">
          <DialogTitle className="text-[16px] leading-[21px] font-medium tracking-[-0.2px] text-app-text">
            채팅 상담
          </DialogTitle>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6">
          <h3 className="text-title-lg font-semibold text-app-gray-900">선생님과 상담하기</h3>
          <p className="text-body-md text-app-gray-700">
            상담하고 싶은 선생님을 선택해주세요.
          </p>

          <div className="mt-5 space-y-3">
            {loading ? (
              <div className="py-8 text-center text-body-md text-app-text-sub">
                로딩 중...
              </div>
            ) : staff.length === 0 ? (
              <div className="py-1 text-body-md text-app-text-sub">
                채팅 상담 가능한 담당자가 없습니다.
              </div>
            ) : (
              staff.map((s) => (
                <StaffCard
                  key={s.user_id}
                  staff={s}
                  isSelected={selectedUserId === s.user_id}
                  onSelect={() => setSelectedUserId(s.user_id)}
                />
              ))
            )}
          </div>
        </div>

        <div className="shrink-0 border-t border-app-gray-100 bg-white px-5 pb-5 pt-3">
          <button
            type="button"
            className="h-[52px] w-full rounded-lg bg-app-green2 text-title-md font-semibold text-white disabled:bg-app-gray-300"
            onClick={handleConfirm}
            disabled={!selectedUserId || selecting}
          >
            {selecting ? "연결 중..." : "상담 시작하기"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ChatStaffSelectModal;
