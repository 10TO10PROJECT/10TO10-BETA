import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import UnderlineTabs, { type UnderlineTabItem } from "@/components/app/UnderlineTabs";
import { fetchMySavedPosts, type SavedPostType } from "@/lib/api/my";
import MyPostTile, { useLikedPostIds } from "./MyPostTile";
import { AsyncList, MySubPage, myKeys } from "./parts";
import { mySavedPostToItem } from "./postItems";

const TABS: readonly UnderlineTabItem<SavedPostType>[] = [
  { value: "ALL", label: "전체" },
  { value: "ACADEMY", label: "학원" },
  { value: "PARENT", label: "학부모" },
];

const SavedPostList = ({ type }: { type: SavedPostType }) => {
  const query = useQuery({ queryKey: myKeys.savedPosts(type), queryFn: () => fetchMySavedPosts(type) });
  const likedPostIds = useLikedPostIds();

  return (
    <AsyncList
      query={query}
      items={(query.data ?? []).map(mySavedPostToItem)}
      itemKey={(item) => item.key}
      emptyMessage="스크랩한 게시글이 없어요."
      renderItem={(item) => <MyPostTile item={item} likedPostIds={likedPostIds} />}
    />
  );
};

/** 앱 MySavedPostsPage: 마이 > 스크랩 (전체 / 학원 / 학부모 탭) */
const ApiMySavedPostsPage = () => {
  const [type, setType] = useState<SavedPostType>("ALL");

  return (
    <MySubPage title="스크랩">
      <UnderlineTabs<SavedPostType> tabs={TABS} value={type} onChange={setType} className="border-app-gray-100" />
      <SavedPostList key={type} type={type} />
    </MySubPage>
  );
};

export default ApiMySavedPostsPage;
