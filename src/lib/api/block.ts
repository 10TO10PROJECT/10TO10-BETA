// 학부모 커뮤니티 차단 API. 앱 BlockApi / ApiBlockRepository 와 같다.
import { z } from "zod";
import { apiRequest } from "./client";
import { listOf } from "./communityModels";

const BASE = "/api/parent/community";

/** 차단 목록을 한 번에 받을 때 쓰는 페이지 크기 */
const BLOCKED_USERS_PAGE_SIZE = 50;

/** 차단 항목 하나. id 는 차단 항목 id 이고 사용자 id 가 아니다. 해제할 때 이 id 를 쓴다. */
const blockedUserSchema = z.object({
  id: z.number(),
  nickname: z.string().catch(""),
  profileImageUrl: z.string().nullish(),
  /** 차단 일시 (ISO 문자열) */
  blockedAt: z.string().nullish(),
  /** 서버가 만든 한국 시간 날짜 라벨. 예: 2026.12.10 */
  blockedDateLabel: z.string().nullish(),
});
export type BlockedUser = z.infer<typeof blockedUserSchema>;

const blockedUsersResponseSchema = z.object({
  blockedUsers: listOf(blockedUserSchema),
  total: z.number().nullish().catch(null),
});

/** 차단할 대상. 서버가 글·댓글로 작성자를 찾으므로(익명 포함) 작성자 id 는 보내지 않는다. */
export type BlockTarget =
  | { kind: "post"; postId: number; nickname: string }
  | { kind: "comment"; commentId: number; nickname: string };

/** 내 차단 목록 전체. 마지막 페이지까지 이어 받는다. */
export async function fetchBlockedUsers(): Promise<BlockedUser[]> {
  const collect = async (page: number, collected: BlockedUser[]): Promise<BlockedUser[]> => {
    const data = await apiRequest(`${BASE}/blocked-users`, {
      query: { page, pageSize: BLOCKED_USERS_PAGE_SIZE },
    });
    const response = blockedUsersResponseSchema.parse(data);
    const users = [...collected, ...response.blockedUsers];
    // total 이 없으면 받은 수를 전체로 본다 (앱과 같다).
    const total = response.total ?? response.blockedUsers.length;
    const isLastPage = response.blockedUsers.length === 0 || users.length >= total;
    return isLastPage ? users : collect(page + 1, users);
  };
  return collect(1, []);
}

export async function blockAuthor(target: BlockTarget): Promise<void> {
  const path =
    target.kind === "post"
      ? `${BASE}/posts/${target.postId}/block-author`
      : `${BASE}/comments/${target.commentId}/block-author`;
  await apiRequest(path, { method: "POST" });
}

/** blockId 는 차단 항목 id */
export async function unblockUser(blockId: number): Promise<void> {
  await apiRequest(`${BASE}/blocked-users/${blockId}`, { method: "DELETE" });
}
