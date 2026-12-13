import { User } from "lucide-react";
import MaskIcon from "@/components/app/community/MaskIcon";
import likeIcon from "@/assets/app/community/like.png";
import commentIcon from "@/assets/app/community/comment.png";
import type { CommunityComment, CommunityCommentReply } from "@/lib/api/communityModels";
import { cn } from "@/lib/utils";
import { MoreMenuButton, type MoreMenuAction } from "./parts";

/** 댓글 한 건 (대댓글 포함). 앱 CommunityCommentItem 과 같다. */
export interface CommentItem {
  id: number;
  /** 작성자 사용자 id. 서버가 주지 않으면 null (신고·차단 메뉴를 숨긴다). */
  authorId: number | null;
  authorName: string;
  role: string;
  timeAgo: string;
  content: string;
  likeCount: number;
  isAuthor: boolean;
  replies: CommentItem[];
}

const ANONYMOUS_NAME = "익명";
const DEFAULT_ROLE = "학부모";

function fromReply(reply: CommunityCommentReply): CommentItem {
  return {
    id: reply.id,
    authorId: reply.author?.id ?? null,
    authorName: reply.author?.nickname ?? ANONYMOUS_NAME,
    role: reply.author?.roleLabel ?? DEFAULT_ROLE,
    timeAgo: reply.timeAgo ?? "",
    content: reply.content,
    likeCount: reply.likeCount,
    isAuthor: reply.author?.isAuthor ?? false,
    replies: [],
  };
}

export function toCommentItem(comment: CommunityComment): CommentItem {
  return { ...fromReply(comment), replies: comment.replies.map(fromReply) };
}

/** 스크롤 대상으로 찾을 때 쓰는 댓글 요소 id */
export const commentElementId = (commentId: number): string => `community-comment-${commentId}`;

interface CommentTileProps {
  comment: CommentItem;
  isReply?: boolean;
  /** 답글을 쓰는 중인 댓글 id. 그 댓글을 강조한다. */
  highlightedCommentId: number | null;
  onReply: (comment: CommentItem) => void;
  /** 댓글별 ⋮ 메뉴 항목. 비어 있으면 메뉴를 그리지 않는다. */
  menuActionsFor: (comment: CommentItem) => MoreMenuAction[];
}

const CommentTile = ({ comment, isReply = false, highlightedCommentId, onReply, menuActionsFor }: CommentTileProps) => {
  const menuActions = menuActionsFor(comment);
  return (
    <>
      <div
        id={commentElementId(comment.id)}
        className={cn(
          "flex items-start py-3 pr-5",
          isReply ? "pl-16" : "pl-5",
          highlightedCommentId === comment.id && "bg-app-coral-bg",
        )}
      >
        <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-app-gray-100">
          <User className="h-5 w-5 fill-app-gray-400 text-app-gray-400" />
        </span>
        <div className="ml-2.5 min-w-0 flex-1">
          <div className="flex items-start">
            <div className="min-w-0 flex-1">
              <div className="flex items-center">
                <span className="truncate text-body-md font-semibold text-app-gray-900">{comment.authorName}</span>
                {comment.isAuthor && (
                  <span className="ml-1.5 shrink-0 rounded bg-app-gray-100 px-1.5 py-0.5 text-caption-ss font-medium text-app-gray-600">
                    작성자
                  </span>
                )}
              </div>
              <p className="mt-0.5 whitespace-pre text-body-sm font-medium text-app-gray-500">
                {`${comment.role}  |  ${comment.timeAgo}`}
              </p>
            </div>
            {menuActions.length > 0 && <MoreMenuButton actions={menuActions} />}
          </div>
          <p className="mt-2 whitespace-pre-wrap break-words text-body-md leading-[1.45] text-app-gray-800">
            {comment.content}
          </p>
          <div className="mt-2.5 flex items-center gap-2.5 text-body-sm text-app-gray-500">
            <span className="flex items-center gap-1">
              <MaskIcon src={likeIcon} size={14} className="bg-app-gray-500" />
              {comment.likeCount}
            </span>
            {/* 입력칸 포커스를 잃지 않게 mousedown 의 기본 동작을 막는다. */}
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onReply(comment)}
              className="flex items-center gap-1"
            >
              <MaskIcon src={commentIcon} size={12} className="bg-app-gray-500" />
              답글
            </button>
          </div>
        </div>
      </div>
      {!isReply &&
        comment.replies.map((reply) => (
          <CommentTile
            key={reply.id}
            comment={reply}
            isReply
            highlightedCommentId={highlightedCommentId}
            onReply={onReply}
            menuActionsFor={menuActionsFor}
          />
        ))}
    </>
  );
};

export default CommentTile;
