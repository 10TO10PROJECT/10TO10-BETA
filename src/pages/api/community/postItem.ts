// 목록 타일에 그릴 게시글 데이터와 화면 경로. 앱 CommunityPostItem.fromListPost 와 같다.
import type { CommunityListPost } from "@/lib/api/communityModels";

export interface CommunityPostItem {
  id: number;
  categoryLabels: string[];
  title: string;
  preview: string;
  timeAgo: string;
  likeCount: number;
  commentCount: number;
  /** 메타 줄 첫 문구 (작성자 또는 게시판 이름) */
  displayName: string;
  imageUrl: string | null;
  /** 목록 응답의 좋아요 여부. null 이면 응답에 없던 값이다. */
  isLiked: boolean | null;
}

/** useAuthorAsName 이면 작성자 닉네임을, 아니면 게시판 이름을 먼저 쓴다. */
export function toPostItem(post: CommunityListPost, useAuthorAsName = false): CommunityPostItem {
  const displayName = useAuthorAsName
    ? (post.authorNickname ?? post.boardLabel ?? "")
    : (post.boardLabel ?? post.authorNickname ?? "");
  return {
    id: post.id,
    categoryLabels: [post.sourceLabel, post.boardLabel].filter(
      (label): label is string => typeof label === "string" && label.length > 0,
    ),
    title: post.title,
    preview: post.contentPreview ?? "",
    timeAgo: post.timeAgo ?? "",
    likeCount: post.likeCount,
    commentCount: post.commentCount,
    displayName,
    imageUrl: post.imageUrl ?? null,
    isLiked: post.isLiked ?? null,
  };
}

const SCHOOL_BOARD_PREFIX = "school-";

/** 게시판 경로의 boardKey. 자유게시판은 `free`, 학교 게시판은 `school-<학교 id>`. */
export const FREE_BOARD_KEY = "free";
export const schoolBoardKey = (schoolId: number): string => `${SCHOOL_BOARD_PREFIX}${schoolId}`;

/** boardKey 를 읽는다. 자유게시판이면 null, 학교 게시판이면 학교 id, 알 수 없는 값이면 undefined. */
export function parseBoardKey(boardKey: string | undefined): number | null | undefined {
  if (boardKey === FREE_BOARD_KEY) return null;
  if (!boardKey?.startsWith(SCHOOL_BOARD_PREFIX)) return undefined;
  const schoolId = Number(boardKey.slice(SCHOOL_BOARD_PREFIX.length));
  return Number.isInteger(schoolId) && schoolId > 0 ? schoolId : undefined;
}

export const communityPaths = {
  root: "/p/community",
  search: "/p/community/search",
  schoolAdd: "/p/community/schools/add",
  board: (schoolId: number | null) =>
    `/p/community/board/${schoolId === null ? FREE_BOARD_KEY : schoolBoardKey(schoolId)}`,
  /** 학교별 게시글은 상세 API 가 달라 `?board=school` 을 붙인다. */
  post: (postId: number, isSchoolPost = false) =>
    `/p/community/post/${postId}${isSchoolPost ? "?board=school" : ""}`,
  write: (schoolId: number | null) => `/p/community/write${schoolId === null ? "" : `?schoolId=${schoolId}`}`,
};

/** 학교 게시판·글쓰기 화면으로 넘기는 학교 이름 (새로고침하면 구독 목록에서 다시 찾는다) */
export interface SchoolNameState {
  schoolName?: string;
}

export function readSchoolNameState(state: unknown): string | null {
  if (typeof state !== "object" || state === null || !("schoolName" in state)) return null;
  const { schoolName } = state as { schoolName: unknown };
  return typeof schoolName === "string" && schoolName.length > 0 ? schoolName : null;
}
