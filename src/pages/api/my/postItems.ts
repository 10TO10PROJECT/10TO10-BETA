// 앱 features/my/presentation/models/my_post_items.dart: 내 글·댓글·스크랩을 목록 타일 데이터로 바꾼다.
import type { MyComment, MyPost, MySavedPost } from "@/lib/api/myModels";
import { formatTimeAgo } from "@/lib/researchFeed/format";

const PARENT_LABEL = "학부모";
const FREE_BOARD_LABEL = "자유게시판";
const SCHOOL_SUFFIX = "학교";
const ANONYMOUS_NAME = "익명";

export interface MyPostTileItem {
  /** 목록에서 항목을 구분하는 값 */
  key: string;
  /** 상세로 갈 게시글 id. 없으면 눌러도 이동하지 않는다. */
  postId: number | null;
  categoryLabels: string[];
  title: string;
  preview: string;
  timeAgo: string;
  likeCount: number;
  commentCount: number;
  /** false 면 좋아요·댓글 수를 숨긴다(값을 받지 못한 목록). */
  showStats: boolean;
  authorName: string;
  imageUrl: string | null;
  /** 상세로 이동할 때 학교별 게시글 상세 API 를 쓸지 여부 */
  isSchoolPost: boolean;
}

interface LabelSource {
  sourceLabel?: string | null;
  boardLabel?: string | null;
  categoryLabel?: string;
}

/**
 * 출처·게시판 라벨이 따로 오면 그대로, 없으면 `학원 · 미래엔수학학원` 같은 categoryLabel 을 나눠 칩 목록을 만든다.
 * 게시판만 있고 출처가 없으면 자유게시판·학교 게시판은 학부모 글이므로 '학부모'를 앞에 붙인다.
 */
export function postLabels({ sourceLabel, boardLabel, categoryLabel }: LabelSource): string[] {
  const hasSplitLabels = sourceLabel != null || boardLabel != null;
  const labels = hasSplitLabels ? [sourceLabel ?? "", boardLabel ?? ""] : (categoryLabel ?? "").split("·");
  const cleaned = labels.map((label) => label.trim()).filter((label) => label !== "");
  const isParentBoardOnly =
    cleaned.length === 1 && (cleaned[0] === FREE_BOARD_LABEL || cleaned[0].endsWith(SCHOOL_SUFFIX));
  return isParentBoardOnly ? [PARENT_LABEL, ...cleaned] : cleaned;
}

/** boardType 이 오면 그 값을 따르고, 없으면 게시판 이름이 학교 이름(`~학교`)인지로 판단한다. */
function isSchoolBoardPost(boardType: string | null | undefined, labels: string[]): boolean {
  if (boardType != null) return boardType === "SCHOOL";
  return (labels[labels.length - 1] ?? "").trim().endsWith(SCHOOL_SUFFIX);
}

function authorOf(isAnonymous: boolean, name: string | null | undefined): string {
  return isAnonymous ? ANONYMOUS_NAME : (name ?? "");
}

export function myPostToItem(post: MyPost): MyPostTileItem {
  const base = postLabels(post);
  // 내가 쓴 글은 항상 학부모 글이므로 출처가 없으면 '학부모'를 붙인다.
  const labels = base[0] === PARENT_LABEL ? base : [PARENT_LABEL, ...base];
  return {
    key: `post-${post.id}`,
    postId: post.id,
    categoryLabels: labels,
    title: post.title,
    preview: post.content,
    timeAgo: post.timeAgo ?? formatTimeAgo(post.createdAt ?? null),
    likeCount: post.likeCount,
    commentCount: post.commentCount,
    showStats: true,
    authorName: authorOf(post.isAnonymous, post.authorNickname),
    imageUrl: post.imageUrl ?? null,
    isSchoolPost: isSchoolBoardPost(post.boardType, labels),
  };
}

/** 댓글 단 글 목록은 댓글이 아니라 댓글이 달린 게시글을 보여 준다. 게시글 시간이 없으면 비워 둔다. */
export function myCommentToItem(comment: MyComment): MyPostTileItem {
  const labels = postLabels(comment);
  return {
    key: `comment-${comment.id}`,
    postId: comment.postId ?? null,
    categoryLabels: labels,
    title: comment.postTitle,
    preview: comment.postContentPreview ?? comment.content,
    timeAgo: comment.timeAgo ?? "",
    likeCount: comment.likeCount ?? 0,
    commentCount: comment.commentCount ?? 0,
    showStats: comment.likeCount != null && comment.commentCount != null,
    authorName: authorOf(comment.isAnonymous, comment.authorName),
    imageUrl: comment.imageUrl ?? null,
    isSchoolPost: isSchoolBoardPost(comment.boardType, labels),
  };
}

/** 저장한 시각(savedAt)은 게시글 시간이 아니므로 쓰지 않는다. */
export function mySavedPostToItem(post: MySavedPost): MyPostTileItem {
  const labels = postLabels(post);
  return {
    key: `saved-${post.id}`,
    postId: post.id,
    categoryLabels: labels,
    title: post.title,
    preview: post.contentPreview ?? "",
    timeAgo: post.timeAgo ?? formatTimeAgo(post.createdAt ?? null),
    likeCount: post.likeCount ?? 0,
    commentCount: post.commentCount ?? 0,
    showStats: post.likeCount != null && post.commentCount != null,
    authorName: authorOf(post.isAnonymous, post.authorName),
    imageUrl: post.imageUrl ?? null,
    isSchoolPost: isSchoolBoardPost(post.boardType, labels),
  };
}

/**
 * 같은 글에 댓글을 여러 번 달았으면 한 번만 보여 준다.
 * postId 가 없으면 게시판 라벨과 글 제목이 같은 것을 같은 글로 본다.
 */
export function distinctByPost(comments: MyComment[]): MyComment[] {
  const keyOf = (comment: MyComment) =>
    comment.postId != null ? `id:${comment.postId}` : `title:${comment.categoryLabel}|${comment.postTitle}`;
  return comments.filter((comment, index) => comments.findIndex((other) => keyOf(other) === keyOf(comment)) === index);
}
