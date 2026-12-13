// 앱 features/academy/presentation/community/academy_news_detail_page.dart:
// 학원 소식 상세 — 본문, 좋아요·조회수, 댓글·답글 목록과 하단 댓글 입력.
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AppHeader from "@/components/app/AppHeader";
import MaskIcon from "@/components/app/community/MaskIcon";
import menuIcon from "@/assets/app/common/menu.png";
import type { AcademyPostComment } from "@/lib/api/academyPosts";
import { apiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import {
  AcademyErrorRetryView,
  AcademyLoadingView,
  AcademyPageFrame,
  AcademySheetFrame,
  useAcademyHome,
  useAcademyOverlays,
} from "../shared";
import { NewsCommentBar, NewsCommentsSection } from "./NewsComments";
import NewsPostSection from "./NewsPostSection";
import { academyCommunityPaths, useAcademyPostDetail, useMyUserId } from "./queries";
import { countAcademyComments, useNewsComments } from "./useNewsComments";
import { useNewsPost } from "./useNewsPost";

const LOAD_ERROR_MESSAGE = "소식을 불러오지 못했어요.";

interface NewsMenuSheetProps {
  open: boolean;
  isPinned: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
  onTogglePin: () => void;
  onDelete: () => void;
}

/** 수정 · 고정하기(고정 해제) · 삭제 메뉴 */
const NewsMenuSheet = ({ open, isPinned, onOpenChange, onEdit, onTogglePin, onDelete }: NewsMenuSheetProps) => {
  const items = [
    { label: "수정", onTap: onEdit, isDestructive: false },
    { label: isPinned ? "고정 해제" : "고정하기", onTap: onTogglePin, isDestructive: false },
    { label: "삭제", onTap: onDelete, isDestructive: true },
  ];
  return (
    <AcademySheetFrame open={open} onOpenChange={onOpenChange} label="소식 메뉴">
      <div className="pb-2">
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => {
              onOpenChange(false);
              // 시트가 닫힌 뒤에 실행해야 이어서 뜨는 다이얼로그와 포커스가 엉키지 않는다.
              window.setTimeout(item.onTap, 0);
            }}
            className={cn(
              "flex h-14 w-full items-center px-4 text-left text-title-md",
              item.isDestructive ? "text-app-error" : "text-app-gray-800",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
    </AcademySheetFrame>
  );
};

const ApiAcademyNewsDetailPage = () => {
  const navigate = useNavigate();
  const postId = Number(useParams<{ postId: string }>().postId);
  const academyName = useAcademyHome().data?.organization?.name ?? "";
  const myUserId = useMyUserId();
  const detailQuery = useAcademyPostDetail(postId);
  const { post, isBusy, toggleLike, togglePin, deletePost } = useNewsPost(postId, detailQuery);
  const commentState = useNewsComments(postId, detailQuery);
  const { overlays, showAcademyDeleteConfirm } = useAcademyOverlays();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleDeletePost = async () => {
    const confirmed = await showAcademyDeleteConfirm({ title: "소식 삭제", message: "삭제한 소식은 되돌릴 수 없어요." });
    if (confirmed && (await deletePost())) navigate(-1);
  };

  const handleDeleteComment = async (comment: AcademyPostComment) => {
    const confirmed = await showAcademyDeleteConfirm({ title: "댓글 삭제", message: "삭제한 댓글은 되돌릴 수 없어요." });
    if (confirmed) await commentState.deleteComment(comment);
  };

  const { comments, replyTo } = commentState;
  // 넘겨받은 글이 없으면(주소로 바로 들어온 경우) 단건 조회를 기다린다.
  const isMissing = !Number.isFinite(postId) || (post === null && detailQuery.isError && !detailQuery.isFetching);

  return (
    // 고정·삭제 요청 중에는 뒤로가기와 메뉴를 막는다.
    <AcademyPageFrame className={replyTo === null ? "pb-20" : "pb-28"}>
      <AppHeader
        title="소식"
        onBack={() => !isBusy && navigate(-1)}
        trailing={
          post !== null && (
            <button
              type="button"
              aria-label="메뉴"
              onClick={() => !isBusy && setIsMenuOpen(true)}
              className="flex h-10 w-10 items-center justify-center"
            >
              <MaskIcon src={menuIcon} size={20} className="bg-app-gray-800" />
            </button>
          )
        }
      />
      {post === null ? (
        isMissing ? (
          <AcademyErrorRetryView
            message={apiErrorMessage(detailQuery.error, LOAD_ERROR_MESSAGE)}
            onRetry={Number.isFinite(postId) ? () => void detailQuery.refetch() : undefined}
          />
        ) : (
          <AcademyLoadingView />
        )
      ) : (
        <>
          <NewsPostSection
            post={post}
            academyName={academyName}
            commentCount={comments !== null ? countAcademyComments(comments) : post.commentCount}
            onLike={() => void toggleLike()}
          />
          <NewsCommentsSection
            comments={comments}
            error={commentState.error}
            myUserId={myUserId}
            replyToId={replyTo?.id ?? null}
            onRetry={commentState.retry}
            onReply={commentState.startReply}
            onDelete={(comment) => void handleDeleteComment(comment)}
          />
          <NewsCommentBar
            inputRef={commentState.inputRef}
            value={commentState.text}
            onChange={commentState.setText}
            isSubmitting={commentState.isSubmitting}
            replyToName={replyTo?.authorName ?? null}
            onCancelReply={commentState.cancelReply}
            onSubmit={() => void commentState.submit()}
          />
          <NewsMenuSheet
            open={isMenuOpen}
            isPinned={post.isPinned}
            onOpenChange={setIsMenuOpen}
            onEdit={() => navigate(academyCommunityPaths.edit(post.id))}
            onTogglePin={() => void togglePin()}
            onDelete={() => void handleDeletePost()}
          />
        </>
      )}
      {overlays}
    </AcademyPageFrame>
  );
};

export default ApiAcademyNewsDetailPage;
