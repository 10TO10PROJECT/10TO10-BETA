import { useParams } from "react-router-dom";
import AppHeader from "@/components/app/AppHeader";
import ArticleBody from "./ArticleBody";
import { CommentComposer, CommentSection } from "./ArticleComments";
import { CenteredSpinner, researchErrorMessage, TextAction } from "./parts";
import { useArticleDetail } from "./useArticleDetail";

const PUBLISHED = "PUBLISHED";
const CENTER_AREA = "flex min-h-[60vh] items-center justify-center px-5 text-center";

/** 앱 ResearchArticlePage: 홈 글 목록에서 누른 리서치 기사 상세. 경로 `/p/feed/:articleId` */
const ApiResearchArticlePage = () => {
  const { articleId = "" } = useParams<{ articleId: string }>();
  const detail = useArticleDetail(articleId);
  const { articleState, comments } = detail;

  const renderBody = () => {
    if (articleState.status === "loading") return <CenteredSpinner className="min-h-[60vh]" />;
    if (articleState.status === "error") {
      return (
        <div className={CENTER_AREA}>
          <TextAction onClick={detail.reloadArticle}>
            {researchErrorMessage(articleState.error, "다시 불러오기")}
          </TextAction>
        </div>
      );
    }
    const { article } = articleState;
    if (article.status !== PUBLISHED) {
      return <p className={`${CENTER_AREA} text-body-md text-app-text`}>철회되었거나 공개되지 않은 소식이에요.</p>;
    }
    const interaction = detail.interactionOverride ?? article.interaction;
    return (
      <>
        <ArticleBody
          article={article}
          interaction={interaction}
          mutating={detail.mutating}
          onToggleLike={() => void detail.toggleLike(interaction)}
        />
        <div className="h-2 bg-app-gray-50" />
        <CommentSection
          commentCount={interaction.commentCount}
          items={comments.items}
          loading={comments.loading}
          failed={comments.failed}
          hasMore={comments.cursor !== null}
          myUserId={detail.myUserId}
          mutating={detail.mutating}
          onReply={detail.setReply}
          onDelete={(comment) => void detail.removeComment(comment)}
          onReload={detail.reloadComments}
          onLoadMore={detail.loadMoreComments}
        />
      </>
    );
  };

  return (
    <div className="min-h-screen bg-app-shell">
      <div className="mx-auto min-h-screen max-w-lg bg-white pb-28">
        <AppHeader title="" />
        {renderBody()}
      </div>
      <CommentComposer
        draft={detail.draft}
        reply={detail.reply}
        mutating={detail.mutating}
        onDraftChange={detail.setDraft}
        onCancelReply={() => detail.setReply(null)}
        onSend={() => void detail.sendComment()}
      />
    </div>
  );
};

export default ApiResearchArticlePage;
