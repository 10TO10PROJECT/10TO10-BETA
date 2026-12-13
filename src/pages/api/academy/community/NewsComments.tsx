// 소식 상세의 댓글 영역과 하단 입력 바 (앱 _AcademyCommentTile · _buildCommentsSection · CommentInputBar).
import type { RefObject } from "react";
import { Loader2, User } from "lucide-react";
import AppBottomBar from "@/components/app/AppBottomBar";
import MaskIcon from "@/components/app/community/MaskIcon";
import commentIcon from "@/assets/app/community/comment.png";
import sendIcon from "@/assets/app/chat/send.png";
import { isAcademyCommentMine, type AcademyPostComment } from "@/lib/api/academyPosts";
import { apiErrorMessage } from "@/lib/api/client";
import { formatTimeAgo } from "@/lib/researchFeed/format";
import { cn } from "@/lib/utils";
import { AcademyErrorRetryView } from "../shared";
import { countAcademyComments } from "./useNewsComments";

const LOAD_ERROR_MESSAGE = "댓글을 불러오지 못했어요.";

interface AcademyCommentTileProps {
  comment: AcademyPostComment;
  isReply: boolean;
  isMine: boolean;
  isHighlighted: boolean;
  /** 없으면 답글 버튼을 숨긴다(답글, 부모를 못 찾아 최상위로 올린 답글). */
  onReply?: (comment: AcademyPostComment) => void;
  onDelete: (comment: AcademyPostComment) => void;
}

/**
 * 댓글 한 칸 (학부모 커뮤니티 댓글과 같은 모양). 답글은 들여 쓰고 답글 버튼이 없다.
 * 내 댓글에만 삭제 버튼을 둔다. 삭제된 댓글은 안내 문구만 보여 준다.
 */
const AcademyCommentTile = ({ comment, isReply, isMine, isHighlighted, onReply, onDelete }: AcademyCommentTileProps) => {
  const { isDeleted } = comment;
  const timeAgo = formatTimeAgo(comment.createdAt);
  return (
    <div className={cn("flex items-start py-3 pr-5", isReply ? "pl-16" : "pl-5", isHighlighted && "bg-app-coral-bg")}>
      <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-app-gray-100">
        <User className="h-5 w-5 fill-app-gray-400 text-app-gray-400" />
      </span>
      <div className="ml-2.5 min-w-0 flex-1">
        {!isDeleted && (
          <div className="mb-2">
            <p className="truncate text-body-md font-semibold text-app-gray-900">{comment.authorName}</p>
            {timeAgo !== "" && <p className="mt-0.5 text-body-sm font-medium text-app-gray-500">{timeAgo}</p>}
          </div>
        )}
        <p
          className={cn(
            "whitespace-pre-wrap break-words text-body-md leading-[1.45]",
            isDeleted ? "text-app-gray-400" : "text-app-gray-800",
          )}
        >
          {isDeleted ? "삭제된 댓글이에요." : comment.content}
        </p>
        {!isDeleted && (onReply || isMine) && (
          <div className="mt-2.5 flex items-center gap-2.5 text-body-sm text-app-gray-500">
            {onReply && (
              <button type="button" onClick={() => onReply(comment)} className="flex items-center gap-1">
                <MaskIcon src={commentIcon} size={12} className="bg-app-gray-500" />
                답글
              </button>
            )}
            {isMine && (
              <button type="button" onClick={() => onDelete(comment)}>
                삭제
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface NewsCommentsSectionProps {
  /** 아직 못 읽었으면 null */
  comments: AcademyPostComment[] | null;
  error: unknown;
  myUserId: number | null;
  replyToId: number | null;
  onRetry: () => void;
  onReply: (comment: AcademyPostComment) => void;
  onDelete: (comment: AcademyPostComment) => void;
}

const CommentList = ({
  comments,
  myUserId,
  replyToId,
  onReply,
  onDelete,
}: Omit<NewsCommentsSectionProps, "comments" | "error" | "onRetry"> & { comments: AcademyPostComment[] }) => {
  if (comments.length === 0) {
    return <p className="px-5 py-6 text-body-md text-app-gray-400">아직 댓글이 없어요.</p>;
  }
  return (
    <div>
      {comments.map((comment) => (
        <div key={comment.id}>
          <AcademyCommentTile
            comment={comment}
            isReply={false}
            isMine={isAcademyCommentMine(comment, myUserId)}
            isHighlighted={replyToId === comment.id}
            // 부모를 못 찾아 최상위로 올린 답글에는 답글을 달 수 없다.
            onReply={comment.parentCommentId === null ? onReply : undefined}
            onDelete={onDelete}
          />
          {comment.replies.map((reply) => (
            <AcademyCommentTile
              key={reply.id}
              comment={reply}
              isReply
              isMine={isAcademyCommentMine(reply, myUserId)}
              isHighlighted={false}
              onDelete={onDelete}
            />
          ))}
        </div>
      ))}
    </div>
  );
};

/** 구분선 · `댓글 N` · 댓글 목록(또는 오류·로딩) */
export const NewsCommentsSection = ({ comments, error, onRetry, ...listProps }: NewsCommentsSectionProps) => (
  <section className="border-t border-app-gray-100">
    {comments !== null && (
      <p className="px-5 pt-4 text-title-md font-semibold text-app-gray-600">{`댓글 ${countAcademyComments(comments)}`}</p>
    )}
    <div className="mt-2">
      {comments !== null ? (
        <CommentList comments={comments} {...listProps} />
      ) : error !== null && error !== undefined ? (
        <AcademyErrorRetryView className="py-6" message={apiErrorMessage(error, LOAD_ERROR_MESSAGE)} onRetry={onRetry} />
      ) : (
        <div className="flex justify-center py-6">
          <Loader2 className="h-8 w-8 animate-spin text-app-green2" aria-label="불러오는 중" />
        </div>
      )}
    </div>
  </section>
);

interface NewsCommentBarProps {
  inputRef: RefObject<HTMLInputElement>;
  value: string;
  onChange: (value: string) => void;
  isSubmitting: boolean;
  /** 답글 대상 작성자 이름. null 이면 일반 댓글 */
  replyToName: string | null;
  onCancelReply: () => void;
  onSubmit: () => void;
}

/** 하단 댓글 입력 바: (답글 안내 줄) · 둥근 입력칸 · 보내기 버튼. 보내는 중에는 입력칸을 막는다. */
export const NewsCommentBar = ({
  inputRef,
  value,
  onChange,
  isSubmitting,
  replyToName,
  onCancelReply,
  onSubmit,
}: NewsCommentBarProps) => (
  <AppBottomBar className="px-4 pb-[calc(env(safe-area-inset-bottom)+0.625rem)] pt-2.5">
    {replyToName !== null && (
      <div className="mb-2 flex items-center text-body-sm">
        <span className="min-w-0 flex-1 truncate text-app-gray-600">{`${replyToName}님에게 답글`}</span>
        <button type="button" onClick={onCancelReply} className="shrink-0 font-semibold text-app-gray-500">
          취소
        </button>
      </div>
    )}
    <form
      className="flex items-center gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <input
        ref={inputRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={isSubmitting}
        placeholder={replyToName !== null ? "답글을 남겨보세요" : "댓글을 남겨보세요"}
        enterKeyHint="send"
        className="h-8 min-w-0 flex-1 rounded-[20px] bg-app-gray-100 px-2.5 text-body-md text-app-gray-900 outline-none placeholder:text-app-gray-500"
      />
      {/* 전송 버튼을 눌러도 입력칸 포커스가 풀리지 않게 mousedown 의 기본 동작을 막는다. */}
      <button
        type="submit"
        aria-label="보내기"
        disabled={isSubmitting}
        onMouseDown={(event) => event.preventDefault()}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-app-gray-100"
      >
        {isSubmitting ? (
          <Loader2 className="h-4 w-4 animate-spin text-app-green2" />
        ) : (
          <MaskIcon src={sendIcon} size={24} className="bg-app-gray-700" />
        )}
      </button>
    </form>
  </AppBottomBar>
);
