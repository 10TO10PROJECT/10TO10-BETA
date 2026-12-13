// 기사 상세의 댓글 목록과 하단 입력줄.
import { useEffect, useRef } from "react";
import { Send, Trash2, X } from "lucide-react";
import type { ResearchComment } from "@/lib/api/research";
import { formatTimeAgo } from "@/lib/researchFeed/format";
import { cn } from "@/lib/utils";
import { CenteredSpinner, TextAction } from "./parts";
import type { ReplyTarget } from "./useArticleDetail";

const COMMENT_MAX_LENGTH = 2000;
/** 입력칸은 세 줄까지 늘어난다 (14px 글자, 줄 높이 20px, 위아래 여백 12px). */
const COMPOSER_MAX_HEIGHT_PX = 84;

const avatarInitial = (comment: ResearchComment): string => {
  if (comment.deleted) return "·";
  return Array.from(comment.author)[0] ?? "회";
};

interface CommentItemProps {
  comment: ResearchComment;
  isReply: boolean;
  parentDeleted: boolean;
  myUserId: number | null;
  mutating: boolean;
  onReply: (target: ReplyTarget) => void;
  onDelete: (comment: ResearchComment) => void;
}

const CommentItem = ({ comment, isReply, parentDeleted, ...shared }: CommentItemProps) => {
  const { myUserId, mutating, onReply, onDelete } = shared;
  const isMine = myUserId !== null && comment.authorId === myUserId;
  return (
    <div className={cn("pb-3 pt-4", isReply && "pl-7")}>
      <div className="flex items-start">
        <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-app-gray-50 text-body-sm font-medium text-app-gray-600">
          {avatarInitial(comment)}
        </span>
        <div className="ml-2.5 min-w-0 flex-1">
          {comment.deleted ? (
            <p className="text-body-md text-app-gray-500">삭제된 댓글입니다.</p>
          ) : (
            <>
              <div className="flex items-center">
                <span className="text-body-md font-semibold text-app-text">{comment.author}</span>
                <span className="ml-2 text-body-sm text-app-gray-500">{formatTimeAgo(comment.createdAt || null)}</span>
              </div>
              <p className="mt-1.5 whitespace-pre-line break-words text-[14px] leading-[1.6] text-app-gray-600">
                {comment.body}
              </p>
              <div className="mt-1.5 flex items-center text-app-gray-500">
                {!parentDeleted && (
                  <button
                    type="button"
                    onClick={() => onReply({ id: comment.parentId ?? comment.id, name: comment.author })}
                    className="text-body-sm"
                  >
                    답글
                  </button>
                )}
                {isMine && (
                  <button
                    type="button"
                    aria-label="댓글 삭제"
                    title="댓글 삭제"
                    disabled={mutating}
                    onClick={() => onDelete(comment)}
                    className="ml-3"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      {comment.replies.map((child, index) => (
        <CommentItem
          key={child.id || index}
          comment={child}
          isReply
          parentDeleted={parentDeleted || comment.deleted}
          {...shared}
        />
      ))}
    </div>
  );
};

interface CommentSectionProps {
  commentCount: number;
  items: ResearchComment[];
  loading: boolean;
  failed: boolean;
  hasMore: boolean;
  myUserId: number | null;
  mutating: boolean;
  onReply: (target: ReplyTarget) => void;
  onDelete: (comment: ResearchComment) => void;
  onReload: () => void;
  onLoadMore: () => void;
}

export const CommentSection = ({
  commentCount,
  items,
  loading,
  failed,
  hasMore,
  onReload,
  onLoadMore,
  ...itemProps
}: CommentSectionProps) => (
  <section className="px-5 pb-3 pt-5">
    <h2 className="text-title-md font-semibold text-app-text">{`댓글 ${commentCount}`}</h2>
    {items.map((comment, index) => (
      <CommentItem key={comment.id || index} comment={comment} isReply={false} parentDeleted={false} {...itemProps} />
    ))}
    {loading && <CenteredSpinner className="py-2" />}
    {failed && <TextAction onClick={onReload}>댓글 다시 불러오기</TextAction>}
    {hasMore && !loading && <TextAction onClick={onLoadMore}>댓글 더 보기</TextAction>}
  </section>
);

interface CommentComposerProps {
  draft: string;
  reply: ReplyTarget | null;
  mutating: boolean;
  onDraftChange: (value: string) => void;
  onCancelReply: () => void;
  onSend: () => void;
}

/** 화면 아래에 고정되는 댓글 입력줄. 답글 대상이 있으면 위에 한 줄로 알려 준다. */
export const CommentComposer = ({
  draft,
  reply,
  mutating,
  onDraftChange,
  onCancelReply,
  onSend,
}: CommentComposerProps) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 내용에 맞춰 세 줄까지 높이를 늘리고, 비우면 한 줄로 돌아간다.
  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, COMPOSER_MAX_HEIGHT_PX)}px`;
  }, [draft]);

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40">
      <div className="mx-auto max-w-lg bg-white px-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-2">
        {reply && (
          <div className="flex items-center">
            <span className="min-w-0 flex-1 truncate text-body-sm text-app-text">{`${reply.name}님에게 답글`}</span>
            <button
              type="button"
              aria-label="답글 취소"
              onClick={onCancelReply}
              className="flex h-10 w-10 items-center justify-center"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
        <div className="flex items-center">
          <textarea
            value={draft}
            rows={1}
            maxLength={COMMENT_MAX_LENGTH}
            disabled={mutating}
            placeholder="댓글을 남겨보세요"
            aria-label="댓글"
            onChange={(event) => onDraftChange(event.target.value)}
            ref={textareaRef}
            className="min-w-0 flex-1 resize-none rounded-[30px] bg-app-gray-100 px-4 py-3 text-[14px] leading-5 text-app-text outline-none placeholder:text-app-gray-300"
          />
          <button
            type="button"
            aria-label="등록"
            title="등록"
            disabled={mutating}
            onClick={onSend}
            className="ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-gray-100 text-app-gray-700"
          >
            <Send className="h-[23px] w-[23px]" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </div>
  );
};
