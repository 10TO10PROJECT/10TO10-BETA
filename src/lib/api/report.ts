// 학부모 커뮤니티 신고 API. 앱 ReportApi / report_models.dart 와 같다.
import { z } from "zod";
import { apiRequest } from "./client";

const BASE = "/api/parent/community";

/** 신고 사유. value 는 서버 enum 값이다. */
export const REPORT_REASONS = [
  { value: "ABUSE", label: "욕설 · 비방" },
  { value: "SEXUAL_CONTENT", label: "음란물 · 선정성" },
  { value: "SPAM", label: "광고 · 스팸" },
  { value: "MISINFORMATION", label: "허위 정보" },
  { value: "OTHER", label: "기타" },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]["value"];

/** 상세 내용 최대 길이 (서버 제한) */
export const REPORT_DETAILS_MAX_LENGTH = 1000;

/** 신고할 글·댓글 */
export type ReportTarget = { kind: "post"; postId: number } | { kind: "comment"; commentId: number };

export interface ReportInput {
  reason: ReportReason;
  /** 비어 있으면 보내지 않는다. */
  details?: string;
  /** true 면 신고와 함께 작성자를 차단한다. */
  blockAuthor: boolean;
}

const reportResultSchema = z.object({ isAuthorBlocked: z.boolean().catch(false) });
/** 신고 접수 결과 */
export type ReportResult = z.infer<typeof reportResultSchema>;

export async function submitReport(target: ReportTarget, input: ReportInput): Promise<ReportResult> {
  const path =
    target.kind === "post" ? `${BASE}/posts/${target.postId}/report` : `${BASE}/comments/${target.commentId}/report`;
  const details = input.details?.trim() ?? "";
  const body = {
    reason: input.reason,
    ...(details.length > 0 ? { details } : {}),
    blockAuthor: input.blockAuthor,
  };
  return reportResultSchema.parse(await apiRequest(path, { method: "POST", body }));
}
