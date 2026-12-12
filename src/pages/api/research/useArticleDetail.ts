// 기사 상세 화면의 상태와 동작. 앱 _ResearchArticlePageState 에 해당한다.
import { useCallback, useEffect, useRef, useState } from "react";
import { fetchMe } from "@/lib/api/auth";
import {
  createComment,
  deleteComment,
  fetchArticle,
  fetchComments,
  setArticleLiked,
  type ArticleDetail,
  type ArticleInteraction,
  type ResearchComment,
} from "@/lib/api/research";
import { logError } from "@/lib/errorLogger";
import { showResearchError } from "./parts";

export type ArticleState =
  | { status: "loading" }
  | { status: "error"; error: unknown }
  | { status: "ready"; article: ArticleDetail };

export interface ReplyTarget {
  id: string;
  name: string;
}

interface CommentsState {
  items: ResearchComment[];
  cursor: string | null;
  loading: boolean;
  failed: boolean;
}

const INITIAL_COMMENTS: CommentsState = { items: [], cursor: null, loading: true, failed: false };

export function useArticleDetail(articleId: string) {
  const [articleState, setArticleState] = useState<ArticleState>({ status: "loading" });
  const [comments, setComments] = useState<CommentsState>(INITIAL_COMMENTS);
  const [interactionOverride, setInteractionOverride] = useState<ArticleInteraction | null>(null);
  const [mutating, setMutating] = useState(false);
  const [reply, setReply] = useState<ReplyTarget | null>(null);
  const [draft, setDraft] = useState("");
  const [myUserId, setMyUserId] = useState<number | null>(null);
  // 화면을 떠났거나 다른 글로 바뀐 뒤 도착한 응답을 버린다.
  const activeArticleRef = useRef<string | null>(null);

  const isActive = useCallback(() => activeArticleRef.current === articleId, [articleId]);

  /** silent 면 화면을 로딩으로 바꾸지 않고 내용만 새로 읽는다. */
  const loadArticle = useCallback(
    async (silent: boolean) => {
      if (!silent) setArticleState({ status: "loading" });
      try {
        const article = await fetchArticle(articleId);
        if (isActive()) setArticleState({ status: "ready", article });
      } catch (error) {
        logError("ApiResearchArticlePage.article", error);
        if (isActive()) setArticleState({ status: "error", error });
      }
    },
    [articleId, isActive],
  );

  const loadComments = useCallback(
    async (cursor: string | null) => {
      setComments((previous) => ({ ...previous, loading: true, failed: false }));
      try {
        const page = await fetchComments(articleId, cursor);
        if (!isActive()) return;
        setComments((previous) => ({
          items: cursor === null ? page.items : [...previous.items, ...page.items],
          cursor: page.nextCursor,
          loading: false,
          failed: false,
        }));
      } catch (error) {
        logError("ApiResearchArticlePage.comments", error);
        if (isActive()) setComments((previous) => ({ ...previous, loading: false, failed: true }));
      }
    },
    [articleId, isActive],
  );

  useEffect(() => {
    activeArticleRef.current = articleId;
    setComments(INITIAL_COMMENTS);
    setInteractionOverride(null);
    setReply(null);
    void loadArticle(false);
    void loadComments(null);
    return () => {
      activeArticleRef.current = null;
    };
  }, [articleId, loadArticle, loadComments]);

  useEffect(() => {
    let cancelled = false;
    fetchMe()
      .then((me) => {
        if (!cancelled) setMyUserId(me.id);
      })
      // 내 정보를 못 읽으면 삭제 버튼만 숨긴다.
      .catch((error: unknown) => logError("ApiResearchArticlePage.me", error));
    return () => {
      cancelled = true;
    };
  }, []);

  /** 댓글이 바뀐 뒤: 댓글을 처음부터 다시 읽고 글의 댓글 수도 새로 읽는다. */
  const refreshAfterCommentChange = useCallback(async () => {
    await loadComments(null);
    if (!isActive()) return;
    setInteractionOverride(null);
    void loadArticle(true);
  }, [isActive, loadArticle, loadComments]);

  const runMutation = useCallback(
    async (action: () => Promise<void>) => {
      setMutating(true);
      try {
        await action();
      } catch (error) {
        logError("ApiResearchArticlePage.mutation", error);
        if (isActive()) showResearchError(error);
      } finally {
        if (isActive()) setMutating(false);
      }
    },
    [isActive],
  );

  const toggleLike = useCallback(
    (interaction: ArticleInteraction) =>
      runMutation(async () => {
        const next = await setArticleLiked(articleId, !interaction.liked);
        if (isActive()) setInteractionOverride(next);
      }),
    [articleId, isActive, runMutation],
  );

  const sendComment = useCallback(async () => {
    const body = draft.trim();
    if (body.length === 0 || mutating) return;
    await runMutation(async () => {
      await createComment(articleId, body, reply?.id ?? null);
      if (!isActive()) return;
      setDraft("");
      setReply(null);
      await refreshAfterCommentChange();
    });
  }, [articleId, draft, isActive, mutating, refreshAfterCommentChange, reply, runMutation]);

  const removeComment = useCallback(
    (comment: ResearchComment) =>
      runMutation(async () => {
        await deleteComment(articleId, comment.id);
        if (isActive()) await refreshAfterCommentChange();
      }),
    [articleId, isActive, refreshAfterCommentChange, runMutation],
  );

  return {
    articleState,
    comments,
    interactionOverride,
    mutating,
    reply,
    draft,
    myUserId,
    setDraft,
    setReply,
    reloadArticle: () => void loadArticle(false),
    reloadComments: () => void loadComments(null),
    loadMoreComments: () => void loadComments(comments.cursor),
    toggleLike,
    sendComment,
    removeComment,
  };
}
