import type { MouseEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";
import MaskIcon from "@/components/app/community/MaskIcon";
import likeIcon from "@/assets/app/community/like.png";
import likeFilledIcon from "@/assets/app/community/like-yes.png";
import commentIcon from "@/assets/app/community/comment.png";

type ClampLines = 1 | 2 | 4;

const CLAMP_CLASS: Record<ClampLines, string> = {
  1: "line-clamp-1",
  2: "line-clamp-2",
  4: "line-clamp-4",
};

interface PostListTileProps {
  /** 제목 위 칩 줄. 있으면 아래에 8px 간격을 둔다. */
  header?: ReactNode;
  title: string;
  titleMaxLines?: ClampLines;
  /** 미리보기 본문. 없으면 줄을 숨긴다. */
  preview?: string | null;
  previewMaxLines?: ClampLines;
  /** 하단 메타 줄 (보통 PostMetaRow) */
  meta: ReactNode;
  /** 본문 오른쪽 썸네일 */
  thumbnail?: ReactNode;
  onClick?: () => void;
  className?: string;
}

/** 앱 PostListTile: 헤더(칩) · 제목 · 미리보기 · 메타 줄, 오른쪽 썸네일. 좌우 20px·상하 14px. */
export const PostListTile = ({
  header,
  title,
  titleMaxLines = 2,
  preview,
  previewMaxLines = 2,
  meta,
  thumbnail,
  onClick,
  className,
}: PostListTileProps) => (
  <div
    className={cn("px-5 py-3.5", onClick && "cursor-pointer", className)}
    onClick={onClick}
  >
    {header && <div className="mb-2">{header}</div>}
    <div className="flex items-start">
      <div className="min-w-0 flex-1">
        <h3
          className={cn(
            "break-words text-title-md font-medium text-app-gray-800",
            CLAMP_CLASS[titleMaxLines],
          )}
        >
          {title}
        </h3>
        {preview && (
          <p
            className={cn(
              "mt-1 break-words text-body-md text-app-gray-600",
              CLAMP_CLASS[previewMaxLines],
            )}
          >
            {preview}
          </p>
        )}
        <div className="mt-2">{meta}</div>
      </div>
      {thumbnail && <div className="ml-3 shrink-0">{thumbnail}</div>}
    </div>
  </div>
);

interface PostMetaRowProps {
  /** `|` 로 이어 붙이는 문구들. 첫 항목만 말줄임한다. */
  texts: string[];
  /** 첫 문구(작성자)를 눌렀을 때. 있으면 버튼으로 그린다. */
  onFirstTextClick?: () => void;
  /** 좋아요 수. 없으면 좋아요·댓글 수를 숨긴다. */
  likeCount?: number | null;
  commentCount?: number;
  /** false면 댓글 수를 숨긴다 (댓글 수 데이터가 없는 목록용). */
  showCommentCount?: boolean;
  isLiked?: boolean;
  onLikeClick?: () => void;
  onCommentClick?: () => void;
  /** 줄 오른쪽 끝에 붙는 요소 (공유 버튼 등) */
  trailing?: ReactNode;
}

const MetaDivider = () => <span className="px-1.5 text-app-gray-300">|</span>;

const stop = (handler?: () => void) => (event: MouseEvent) => {
  if (!handler) return;
  event.stopPropagation();
  handler();
};

/** 앱 PostMetaRow: `작성자 | 시간 | ♡ 12  💬 6` (12px #9B9B9B, 아이콘 14px). */
export const PostMetaRow = ({
  texts,
  onFirstTextClick,
  likeCount,
  commentCount = 0,
  showCommentCount = true,
  isLiked = false,
  onLikeClick,
  onCommentClick,
  trailing,
}: PostMetaRowProps) => {
  const hasStats = likeCount !== null && likeCount !== undefined;

  return (
    <div className="flex min-h-[18px] items-center text-body-sm text-app-gray-500">
      {texts.map((text, index) => (
        <span key={`${index}-${text}`} className={cn("flex items-center", index === 0 && "min-w-0")}>
          {index > 0 && <MetaDivider />}
          {index === 0 && onFirstTextClick ? (
            <button type="button" className="truncate" onClick={stop(onFirstTextClick)}>
              {text}
            </button>
          ) : (
            <span className={index === 0 ? "truncate" : "whitespace-nowrap"}>{text}</span>
          )}
        </span>
      ))}
      {hasStats && (
        <>
          {texts.length > 0 && <MetaDivider />}
          <button
            type="button"
            aria-label={isLiked ? "좋아요 취소" : "좋아요"}
            aria-pressed={isLiked}
            disabled={!onLikeClick}
            onClick={stop(onLikeClick)}
            className={cn("flex shrink-0 items-center gap-[3px]", isLiked && "text-[#FF7A66]")}
          >
            {isLiked ? (
              <img src={likeFilledIcon} alt="" className="h-3.5 w-3.5" />
            ) : (
              <MaskIcon src={likeIcon} size={14} className="bg-app-gray-500" />
            )}
            <span>{likeCount}</span>
          </button>
          {showCommentCount && (
            <button
              type="button"
              aria-label="댓글"
              disabled={!onCommentClick}
              onClick={stop(onCommentClick)}
              className="ml-2 flex shrink-0 items-center gap-[3px]"
            >
              <MaskIcon src={commentIcon} size={14} className="bg-app-gray-500" />
              <span>{commentCount}</span>
            </button>
          )}
        </>
      )}
      {trailing && <span className="ml-auto flex shrink-0 items-center pl-2">{trailing}</span>}
    </div>
  );
};
