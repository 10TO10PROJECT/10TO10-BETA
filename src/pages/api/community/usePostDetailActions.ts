// 게시글 상세의 좋아요·스크랩·댓글 동작. 화면 컴포넌트가 길어지지 않게 나눠 둔다.
import { useRef, useState, type RefObject } from "react";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api/client";
import { createComment, deleteComment, toggleLike, toggleSave } from "@/lib/api/community";
import type { CommunityPostDetail } from "@/lib/api/communityModels";
import { logError } from "@/lib/errorLogger";
import { commentElementId, type CommentItem } from "./CommentTile";
import type { ConfirmOptions } from "./parts";
import { communityKeys, invalidateCommunityContent, useQueryClient } from "./queries";

interface PostReactions {
  isSaved: boolean;
  toggleLike: () => Promise<void>;
  toggleSave: () => Promise<void>;
}

/** 좋아요·스크랩 토글. 처리 중에 다시 누르면 무시한다. */
export function usePostReactions(detail: CommunityPostDetail, refetchDetail: () => Promise<void>): PostReactions {
  const queryClient = useQueryClient();
  const [isTogglingLike, setIsTogglingLike] = useState(false);
  const [isTogglingSave, setIsTogglingSave] = useState(false);
  /** 이 화면에서 마지막으로 바꾼 스크랩 상태. 상세를 다시 받기 전에도 아이콘을 바로 바꾼다. */
  const [savedOverride, setSavedOverride] = useState<boolean | null>(null);
  const isSaved = savedOverride ?? detail.isSaved;

  const handleLike = async () => {
    if (isTogglingLike) return;
    setIsTogglingLike(true);
    try {
      await toggleLike(detail.id);
      void refetchDetail();
      void queryClient.invalidateQueries({ queryKey: communityKeys.likedPostIds });
    } catch (error) {
      logError("community.toggleLike", error);
      toast(apiErrorMessage(error, "좋아요 처리에 실패했어요."));
    } finally {
      setIsTogglingLike(false);
    }
  };

  const handleSave = async () => {
    if (isTogglingSave) return;
    setIsTogglingSave(true);
    try {
      await toggleSave(detail.id);
      setSavedOverride(!isSaved);
      void refetchDetail();
    } catch (error) {
      logError("community.toggleSave", error);
      toast(apiErrorMessage(error, "저장 처리에 실패했어요."));
    } finally {
      setIsTogglingSave(false);
    }
  };

  return { isSaved, toggleLike: handleLike, toggleSave: handleSave };
}

interface CommentComposer {
  inputRef: RefObject<HTMLInputElement>;
  text: string;
  setText: (value: string) => void;
  /** 답글을 쓰는 중인 댓글 id. 댓글을 쓰는 중이면 null. */
  replyingCommentId: number | null;
  clearReply: () => void;
  isSubmitting: boolean;
  focusInput: () => void;
  startReply: (comment: CommentItem) => void;
  submit: () => Promise<void>;
  remove: (comment: CommentItem) => Promise<void>;
}

/** 댓글·답글 작성과 삭제 */
export function useCommentComposer(
  postId: number,
  refetchDetail: () => Promise<void>,
  confirm: (options: ConfirmOptions) => Promise<boolean>,
): CommentComposer {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [replyingCommentId, setReplyingCommentId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const startReply = (comment: CommentItem) => {
    setReplyingCommentId(comment.id);
    inputRef.current?.focus();
    window.requestAnimationFrame(() => {
      document.getElementById(commentElementId(comment.id))?.scrollIntoView({ block: "center" });
    });
  };

  const submit = async () => {
    const content = text.trim();
    if (content.length === 0 || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await createComment(postId, content, replyingCommentId);
      setText("");
      setReplyingCommentId(null);
      inputRef.current?.blur();
      void refetchDetail();
    } catch (error) {
      logError("community.createComment", error);
      toast(apiErrorMessage(error, "댓글을 등록하지 못했어요."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const remove = async (comment: CommentItem) => {
    if (isDeleting) return;
    const confirmed = await confirm({
      title: "댓글 삭제",
      message: "삭제한 댓글은 되돌릴 수 없어요.",
      confirmLabel: "삭제",
    });
    if (!confirmed) return;
    setIsDeleting(true);
    try {
      await deleteComment(comment.id);
      if (replyingCommentId === comment.id) setReplyingCommentId(null);
      // 상세의 댓글 수와 목록의 댓글 수가 모두 바뀐다.
      void invalidateCommunityContent(queryClient);
    } catch (error) {
      logError("community.deleteComment", error);
      toast(apiErrorMessage(error, "댓글을 삭제하지 못했어요."));
    } finally {
      setIsDeleting(false);
    }
  };

  return {
    inputRef,
    text,
    setText,
    replyingCommentId,
    clearReply: () => setReplyingCommentId(null),
    isSubmitting,
    focusInput: () => inputRef.current?.focus(),
    startReply,
    submit,
    remove,
  };
}
