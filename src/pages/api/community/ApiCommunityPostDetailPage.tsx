import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import AppHeader from "@/components/app/AppHeader";
import { apiErrorMessage } from "@/lib/api/client";
import type { CommunityPostDetail } from "@/lib/api/communityModels";
import type { ReportResult, ReportTarget } from "@/lib/api/report";
import { cn } from "@/lib/utils";
import CommentInputBar from "./CommentInputBar";
import CommentTile, { toCommentItem, type CommentItem } from "./CommentTile";
import PostDetailBody, { publisherName } from "./PostDetailBody";
import ReportSheet from "./ReportSheet";
import { ErrorRetryView, LoadingView, MoreMenuButton, PageFrame, useConfirm, type MoreMenuAction } from "./parts";
import { communityKeys, invalidateCommunityContent, useMyUserId, usePostDetail, useQueryClient } from "./queries";
import { useBlockActions } from "./useBlockActions";
import { useCommentComposer, usePostReactions } from "./usePostDetailActions";

type CommentSort = "latest" | "oldest";

const SORT_OPTIONS: { value: CommentSort; label: string }[] = [
  { value: "latest", label: "최신순" },
  { value: "oldest", label: "등록순" },
];

const SCHOOL_BOARD_PARAM_VALUE = "school";

function appBarTitle(detail: CommunityPostDetail): string {
  return detail.boardLabel || detail.sourceLabel || "커뮤니티";
}

function sortComments(detail: CommunityPostDetail, sort: CommentSort): CommentItem[] {
  const items = detail.comments.map(toCommentItem);
  return [...items].sort((a, b) => (sort === "latest" ? b.id - a.id : a.id - b.id));
}

const totalCommentCount = (comments: CommentItem[]): number =>
  comments.reduce((count, comment) => count + 1 + comment.replies.length, 0);

interface CommentSortRowProps {
  value: CommentSort;
  onChange: (value: CommentSort) => void;
}

const CommentSortRow = ({ value, onChange }: CommentSortRowProps) => (
  <div className="flex items-center gap-4">
    {SORT_OPTIONS.map((option) => {
      const selected = option.value === value;
      return (
        <button
          key={option.value}
          type="button"
          aria-pressed={selected}
          onClick={() => onChange(option.value)}
          className={cn(
            "flex items-center gap-1.5 text-body-md",
            selected ? "font-semibold text-app-gray-900" : "text-app-gray-400",
          )}
        >
          <span className={cn("h-1 w-1 rounded-full", selected ? "bg-app-green2" : "bg-app-gray-400")} />
          {option.label}
        </button>
      );
    })}
  </div>
);

interface CommentsSectionProps {
  comments: CommentItem[];
  sort: CommentSort;
  onSortChange: (value: CommentSort) => void;
  highlightedCommentId: number | null;
  onReply: (comment: CommentItem) => void;
  menuActionsFor: (comment: CommentItem) => MoreMenuAction[];
}

/** 댓글 수 · 정렬 · 댓글 목록 */
const CommentsSection = ({
  comments,
  sort,
  onSortChange,
  highlightedCommentId,
  onReply,
  menuActionsFor,
}: CommentsSectionProps) => (
  <>
    <div className="border-t border-app-gray-100 px-5 pt-4">
      <p className="text-title-md font-semibold text-app-gray-600">{`댓글 ${totalCommentCount(comments)}`}</p>
      <div className="mt-3">
        <CommentSortRow value={sort} onChange={onSortChange} />
      </div>
    </div>
    <div className="mt-2 pb-4">
      {comments.length === 0 ? (
        <p className="px-5 py-6 text-body-md text-app-gray-400">아직 댓글이 없어요.</p>
      ) : (
        comments.map((comment) => (
          <CommentTile
            key={comment.id}
            comment={comment}
            highlightedCommentId={highlightedCommentId}
            onReply={onReply}
            menuActionsFor={menuActionsFor}
          />
        ))
      )}
    </div>
  </>
);

interface PostDetailProps {
  detail: CommunityPostDetail;
  isSchoolPost: boolean;
}

const PostDetail = ({ detail, isSchoolPost }: PostDetailProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const myUserId = useMyUserId();
  const { confirm, dialog: confirmDialog } = useConfirm();
  const { confirmAndBlock, dialog: blockDialog } = useBlockActions();
  const refetchDetail = () =>
    queryClient.invalidateQueries({ queryKey: communityKeys.detail(isSchoolPost, detail.id) });
  const reactions = usePostReactions(detail, refetchDetail);
  const composer = useCommentComposer(detail.id, refetchDetail, confirm);
  const [sort, setSort] = useState<CommentSort>("latest");
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);

  const comments = sortComments(detail, sort);

  /** 로그인한 내가 아닌 사용자인지. 내 정보를 아직 모르면 false. */
  const isOtherUser = (userId: number | null) => userId !== null && myUserId !== null && userId !== myUserId;

  // 익명 글은 작성자를 알 수 없을 수 있어 메뉴를 보이고, 본인 글이면 서버가 막는다.
  const authorId = detail.author?.id ?? null;
  const canBlockPostAuthor = detail.isAnonymous ? authorId === null || isOtherUser(authorId) : isOtherUser(authorId);

  const handleReported = (target: ReportTarget, result: ReportResult) => {
    setReportTarget(null);
    // 작성자도 차단했으면 서버가 숨긴 글·댓글이 빠지도록 다시 받는다.
    if (result.isAuthorBlocked) void invalidateCommunityContent(queryClient);
    toast(result.isAuthorBlocked ? "신고가 접수되었고 작성자를 차단했어요." : "신고가 접수되었어요.");
    // 글 작성자까지 차단했으면 이 글은 더 볼 수 없으니 상세를 닫는다.
    if (target.kind === "post" && result.isAuthorBlocked) navigate(-1);
  };

  const blockPostAuthor = async () => {
    const blocked = await confirmAndBlock({ kind: "post", postId: detail.id, nickname: publisherName(detail) });
    // 차단한 사람의 글은 더 볼 수 없으니 상세를 닫는다.
    if (blocked) navigate(-1);
  };

  /** 댓글 ⋮ 메뉴. 내 댓글은 삭제, 다른 사람 댓글은 신고·차단. 작성자를 모르면 메뉴가 없다. */
  const commentMenuActions = (comment: CommentItem): MoreMenuAction[] => {
    if (comment.authorId !== null && comment.authorId === myUserId) {
      return [{ label: "삭제", onSelected: () => void composer.remove(comment) }];
    }
    if (!isOtherUser(comment.authorId)) return [];
    return [
      { label: "신고", onSelected: () => setReportTarget({ kind: "comment", commentId: comment.id }) },
      {
        label: "차단",
        onSelected: () =>
          void confirmAndBlock({ kind: "comment", commentId: comment.id, nickname: comment.authorName }),
      },
    ];
  };

  const postMenuActions: MoreMenuAction[] = [
    { label: "신고", onSelected: () => setReportTarget({ kind: "post", postId: detail.id }) },
    { label: "차단", onSelected: () => void blockPostAuthor() },
  ];

  return (
    <PageFrame className="pb-20">
      <AppHeader
        title={appBarTitle(detail)}
        trailing={
          canBlockPostAuthor ? (
            <MoreMenuButton actions={postMenuActions} iconSize={20} iconClassName="bg-app-gray-800" className="px-4 py-3" />
          ) : undefined
        }
      />
      <PostDetailBody
        detail={detail}
        isSaved={reactions.isSaved}
        onLike={() => void reactions.toggleLike()}
        onSave={() => void reactions.toggleSave()}
        onCommentClick={composer.focusInput}
      />
      <CommentsSection
        comments={comments}
        sort={sort}
        onSortChange={setSort}
        highlightedCommentId={composer.replyingCommentId}
        onReply={composer.startReply}
        menuActionsFor={commentMenuActions}
      />
      <CommentInputBar
        inputRef={composer.inputRef}
        value={composer.text}
        onChange={composer.setText}
        isSubmitting={composer.isSubmitting}
        placeholder={composer.replyingCommentId !== null ? "답글을 남겨보세요" : "댓글을 남겨보세요"}
        onSubmit={() => void composer.submit()}
        onBlur={composer.clearReply}
      />
      <ReportSheet target={reportTarget} onClose={() => setReportTarget(null)} onReported={handleReported} />
      {confirmDialog}
      {blockDialog}
    </PageFrame>
  );
};

/** 게시물 상세 페이지 (본문, 이미지, 좋아요/댓글/스크랩, 댓글 목록). `?board=school` 이면 학교 게시글 상세 API 로 조회한다. */
const ApiCommunityPostDetailPage = () => {
  const { postId: postIdParam } = useParams();
  const [searchParams] = useSearchParams();
  const postId = Number(postIdParam);
  const isSchoolPost = searchParams.get("board") === SCHOOL_BOARD_PARAM_VALUE;
  const { data, error, isPending, refetch } = usePostDetail(postId, isSchoolPost);

  const isValidId = Number.isFinite(postId);

  // 다시 받기에 실패해도 이미 받은 글이 있으면 그대로 보여 준다.
  if (!data) {
    return (
      <PageFrame>
        <AppHeader title="" divider={false} />
        {isValidId && isPending ? (
          <LoadingView />
        ) : (
          <ErrorRetryView
            message={apiErrorMessage(error, "게시글을 불러오지 못했어요.")}
            onRetry={isValidId ? () => refetch() : undefined}
          />
        )}
      </PageFrame>
    );
  }
  return <PostDetail key={data.id} detail={data} isSchoolPost={isSchoolPost} />;
};

export default ApiCommunityPostDetailPage;
