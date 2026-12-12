import { useQuery } from "@tanstack/react-query";
import { fetchMyPosts } from "@/lib/api/my";
import MyPostTile, { useLikedPostIds } from "./MyPostTile";
import { AsyncList, MySubPage, myKeys } from "./parts";
import { myPostToItem } from "./postItems";

/** 앱 MyPostsPage: 마이 > 내 게시글 */
const ApiMyPostsPage = () => {
  const query = useQuery({ queryKey: myKeys.posts, queryFn: fetchMyPosts });
  const likedPostIds = useLikedPostIds();

  return (
    <MySubPage title="내 게시글">
      <AsyncList
        query={query}
        items={(query.data ?? []).map(myPostToItem)}
        itemKey={(item) => item.key}
        emptyMessage="작성한 게시글이 없어요."
        renderItem={(item) => <MyPostTile item={item} likedPostIds={likedPostIds} />}
      />
    </MySubPage>
  );
};

export default ApiMyPostsPage;
