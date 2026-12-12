import { useQuery } from "@tanstack/react-query";
import { fetchMyComments } from "@/lib/api/my";
import MyPostTile, { useLikedPostIds } from "./MyPostTile";
import { AsyncList, MySubPage, myKeys } from "./parts";
import { distinctByPost, myCommentToItem } from "./postItems";

/** 앱 MyCommentedPostsPage: 마이 > 댓글 단 글. 댓글마다 달린 게시글을 보여 준다. */
const ApiMyCommentedPostsPage = () => {
  const query = useQuery({ queryKey: myKeys.comments, queryFn: fetchMyComments });
  const likedPostIds = useLikedPostIds();

  return (
    <MySubPage title="댓글 단 글">
      <AsyncList
        query={query}
        items={distinctByPost(query.data ?? []).map(myCommentToItem)}
        itemKey={(item) => item.key}
        emptyMessage="댓글 단 글이 없어요."
        renderItem={(item) => <MyPostTile item={item} likedPostIds={likedPostIds} />}
      />
    </MySubPage>
  );
};

export default ApiMyCommentedPostsPage;
