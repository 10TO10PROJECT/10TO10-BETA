// 소식 상세의 댓글 상태: 목록, 답글 대상, 작성·삭제 (앱 _AcademyNewsDetailPageState 의 댓글 부분).
import { useEffect, useRef, useState, type RefObject } from "react";
import { useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createAcademyPostComment,
  deleteAcademyPostComment,
  fetchAcademyPostComments,
  type AcademyPost,
  type AcademyPostComment,
} from "@/lib/api/academyPosts";
import { apiErrorMessage } from "@/lib/api/client";
import { invalidateAcademyPosts } from "./queries";

const LOAD_ERROR_MESSAGE = "댓글을 불러오지 못했어요.";
const SUBMIT_ERROR_MESSAGE = "댓글을 등록하지 못했어요.";
const DELETE_ERROR_MESSAGE = "댓글을 삭제하지 못했어요.";

/** 삭제되지 않은 댓글·답글 수 */
export function countAcademyComments(comments: readonly AcademyPostComment[]): number {
  return comments.reduce(
    (total, comment) =>
      total + (comment.isDeleted ? 0 : 1) + comment.replies.filter((reply) => !reply.isDeleted).length,
    0,
  );
}

export interface NewsCommentsState {
  /** 화면에 보여 줄 댓글(답글은 트리). 아직 못 읽었으면 null */
  comments: AcademyPostComment[] | null;
  /** 댓글 영역에 보일 오류(댓글 목록 실패 또는 단건 조회 실패). 없으면 null */
  error: unknown;
  retry: () => void;
  /** 답글 대상. null 이면 일반 댓글을 쓴다. */
  replyTo: AcademyPostComment | null;
  startReply: (comment: AcademyPostComment) => void;
  cancelReply: () => void;
  inputRef: RefObject<HTMLInputElement>;
  text: string;
  setText: (text: string) => void;
  isSubmitting: boolean;
  submit: () => Promise<void>;
  /** 확인을 받은 뒤에 부른다. */
  deleteComment: (comment: AcademyPostComment) => Promise<void>;
}

export function useNewsComments(postId: number, detailQuery: UseQueryResult<AcademyPost>): NewsCommentsState {
  const queryClient = useQueryClient();
  const [comments, setComments] = useState<AcademyPostComment[] | null>(null);
  const [commentsError, setCommentsError] = useState<unknown>(null);
  const [replyTo, setReplyTo] = useState<AcademyPostComment | null>(null);
  const [text, setText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // 댓글 목록 요청 번호. 마지막 요청의 응답만 반영하고, 0보다 크면 단건 응답의 댓글은 쓰지 않는다.
  const generationRef = useRef(0);
  const hasCommentsRef = useRef(false);
  const isDeletingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const showError = (error: unknown, fallback: string) => {
    if (isMountedRef.current) toast(apiErrorMessage(error, fallback));
  };

  const applyComments = (next: AcademyPostComment[]) => {
    hasCommentsRef.current = true;
    setComments(next);
    setCommentsError(null);
  };

  /** 댓글 목록을 다시 불러온다. 보여 줄 댓글이 이미 있으면 실패 시 알림만 띄운다. */
  const reload = async () => {
    generationRef.current += 1;
    const generation = generationRef.current;
    try {
      const next = await fetchAcademyPostComments(postId);
      if (!isMountedRef.current || generation !== generationRef.current) return;
      applyComments(next);
    } catch (error: unknown) {
      if (!isMountedRef.current || generation !== generationRef.current) return;
      if (hasCommentsRef.current) showError(error, LOAD_ERROR_MESSAGE);
      else setCommentsError(error);
    }
  };

  // 단건에 댓글이 담겨 오면 그것을 쓰고, 없으면 댓글 목록을 따로 읽는다.
  const { data: detail, isFetching, dataUpdatedAt } = detailQuery;
  useEffect(() => {
    if (isFetching || detail === undefined) return;
    // 댓글을 이미 다시 불러오기 시작했으면 늦게 온 단건의 댓글로 덮지 않는다.
    if (generationRef.current > 0) return;
    if (detail.comments !== null) applyComments(detail.comments);
    else void reload();
    // 단건 조회 결과가 바뀔 때만 실행한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail, isFetching, dataUpdatedAt]);

  const retry = () => {
    if (detailQuery.isError) {
      void detailQuery.refetch();
      return;
    }
    setCommentsError(null);
    void reload();
  };

  const startReply = (comment: AcademyPostComment) => {
    setReplyTo(comment);
    inputRef.current?.focus();
  };

  /** 작성에 성공하면 응답 모양과 상관없이 댓글 목록을 다시 불러온다. 실패하면 입력과 답글 대상을 그대로 둔다. */
  const submit = async () => {
    const content = text.trim();
    if (content === "" || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await createAcademyPostComment(postId, content, replyTo?.id ?? null);
      void invalidateAcademyPosts(queryClient);
      setText("");
      inputRef.current?.blur();
      setReplyTo(null);
      await reload();
    } catch (error: unknown) {
      showError(error, SUBMIT_ERROR_MESSAGE);
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteComment = async (comment: AcademyPostComment) => {
    if (isDeletingRef.current) return;
    isDeletingRef.current = true;
    try {
      await deleteAcademyPostComment(comment.id);
      void invalidateAcademyPosts(queryClient);
      setReplyTo((current) => (current?.id === comment.id ? null : current));
      await reload();
    } catch (error: unknown) {
      showError(error, DELETE_ERROR_MESSAGE);
    } finally {
      isDeletingRef.current = false;
    }
  };

  return {
    comments,
    error: commentsError ?? (isFetching ? null : detailQuery.error),
    retry,
    replyTo,
    startReply,
    cancelReply: () => setReplyTo(null),
    inputRef,
    text,
    setText,
    isSubmitting,
    submit,
    deleteComment,
  };
}
