// 차단·차단 해제 확인 흐름. 앱 block_dialogs.dart 의 confirmAndBlockUser / confirmAndUnblockUser 에 해당한다.
import type { ReactNode } from "react";
import { toast } from "sonner";
import { blockAuthor, unblockUser, type BlockTarget } from "@/lib/api/block";
import { apiErrorMessage } from "@/lib/api/client";
import { logError } from "@/lib/errorLogger";
import { useConfirm } from "./parts";
import { communityKeys, invalidateCommunityContent, useQueryClient } from "./queries";

const UNBLOCK_CONFIRM_CLASS = "bg-app-mint text-app-text";

interface BlockActions {
  /** 차단 확인을 받은 뒤 작성자를 차단한다. 차단했으면 true. */
  confirmAndBlock: (target: BlockTarget) => Promise<boolean>;
  /** 차단 해제 확인을 받은 뒤 차단 항목을 해제한다. 해제했으면 true. */
  confirmAndUnblock: (blockId: number) => Promise<boolean>;
  /** 화면에 그려 둘 확인 다이얼로그 */
  dialog: ReactNode;
}

export function useBlockActions(): BlockActions {
  const queryClient = useQueryClient();
  const { confirm, dialog } = useConfirm();

  const confirmAndBlock = async (target: BlockTarget): Promise<boolean> => {
    const confirmed = await confirm({
      title: `${target.nickname}님을 차단할까요?`,
      message: "차단하면 이 사용자가 쓴 게시글과 댓글이 보이지 않습니다.",
      confirmLabel: "차단",
    });
    if (!confirmed) return false;
    try {
      await blockAuthor(target);
    } catch (error) {
      logError("community.block", error);
      toast(apiErrorMessage(error, "차단하지 못했어요."));
      return false;
    }
    void invalidateCommunityContent(queryClient);
    void queryClient.invalidateQueries({ queryKey: communityKeys.blockedUsers });
    toast(`${target.nickname}님을 차단했어요.`);
    return true;
  };

  const confirmAndUnblock = async (blockId: number): Promise<boolean> => {
    const confirmed = await confirm({
      title: "차단을 해제할까요?",
      message: "해제하면 이 사용자의 글이 다시 보입니다.",
      confirmLabel: "해제",
      confirmClassName: UNBLOCK_CONFIRM_CLASS,
    });
    if (!confirmed) return false;
    try {
      await unblockUser(blockId);
    } catch (error) {
      logError("community.unblock", error);
      toast(apiErrorMessage(error, "차단을 해제하지 못했어요."));
      return false;
    }
    void invalidateCommunityContent(queryClient);
    return true;
  };

  return { confirmAndBlock, confirmAndUnblock, dialog };
}
