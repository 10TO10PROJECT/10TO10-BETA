import { useState } from "react";
import { Ban, User } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import AppHeader from "@/components/app/AppHeader";
import { fetchBlockedUsers, type BlockedUser } from "@/lib/api/block";
import { apiErrorMessage } from "@/lib/api/client";
import { ErrorRetryView, LoadingView, PageFrame } from "./parts";
import { communityKeys, useQueryClient } from "./queries";
import { useBlockActions } from "./useBlockActions";

const YEAR_MODULO = 100;
const twoDigits = (value: number): string => String(value).padStart(2, "0");

/** 차단한 날짜를 `yy.MM.dd`(기기 현지 시각)로 적는다. 일시가 없으면 서버 라벨을 쓴다. */
function blockedDateText(user: BlockedUser): string {
  const blockedAt = user.blockedAt ? new Date(user.blockedAt) : null;
  if (blockedAt && !Number.isNaN(blockedAt.getTime())) {
    return `${twoDigits(blockedAt.getFullYear() % YEAR_MODULO)}.${twoDigits(blockedAt.getMonth() + 1)}.${twoDigits(blockedAt.getDate())}`;
  }
  return user.blockedDateLabel ?? "";
}

const Avatar = ({ url }: { url: string | null }) => {
  const [failed, setFailed] = useState(false);
  if (url && !failed) {
    return <img src={url} alt="" onError={() => setFailed(true)} className="h-11 w-11 shrink-0 rounded-full object-cover" />;
  }
  return (
    <span className="flex h-11 w-11 shrink-0 items-end justify-center overflow-hidden rounded-full bg-app-mint">
      <User className="h-10 w-10 fill-white text-white" />
    </span>
  );
};

interface BlockedUserTileProps {
  user: BlockedUser;
  onUnblock: () => void;
}

const BlockedUserTile = ({ user, onUnblock }: BlockedUserTileProps) => (
  <li className="flex items-center border-b border-app-gray-100 px-5 py-3.5">
    <Avatar url={user.profileImageUrl ?? null} />
    <p className="mx-3 min-w-0 flex-1 truncate">
      <span className="text-title-md font-semibold text-app-gray-900">{user.nickname}</span>
      <span className="whitespace-pre text-body-sm text-app-gray-600">{`  ${blockedDateText(user)} 차단`}</span>
    </p>
    <button
      type="button"
      onClick={onUnblock}
      className="shrink-0 rounded-lg border border-app-green2 bg-app-mint px-4 py-2 text-body-md text-app-gray-900"
    >
      차단 해제
    </button>
  </li>
);

/** 마이 > 차단 목록. 차단한 사용자를 보여 주고 차단을 해제한다. */
const ApiBlockedUsersPage = () => {
  const queryClient = useQueryClient();
  const { confirmAndUnblock, dialog } = useBlockActions();
  // 화면을 다시 열 때(다른 계정 포함) 새로 받도록 캐시를 남기지 않는다.
  const { data, error, isPending, refetch } = useQuery({
    queryKey: communityKeys.blockedUsers,
    queryFn: fetchBlockedUsers,
    gcTime: 0,
  });

  const unblock = async (blockId: number) => {
    if (!(await confirmAndUnblock(blockId))) return;
    // 해제가 성공하면 목록에서 그 항목만 뺀다.
    queryClient.setQueryData<BlockedUser[]>(communityKeys.blockedUsers, (current) =>
      current?.filter((user) => user.id !== blockId),
    );
  };

  const renderBody = () => {
    if (isPending) return <LoadingView />;
    if (error) {
      return <ErrorRetryView message={apiErrorMessage(error, "차단 목록을 불러오지 못했어요.")} onRetry={() => refetch()} />;
    }
    if (data.length === 0) {
      return (
        <div className="flex flex-1 flex-col items-center justify-center py-16">
          <Ban className="h-14 w-14 text-app-gray-400" />
          <p className="mt-5 text-title-md font-semibold text-app-gray-900">차단한 사용자가 없습니다</p>
        </div>
      );
    }
    return (
      <ul className="pb-6">
        {data.map((user) => (
          <BlockedUserTile key={user.id} user={user} onUnblock={() => void unblock(user.id)} />
        ))}
      </ul>
    );
  };

  return (
    <PageFrame>
      <AppHeader title="차단한 계정" />
      <p className="bg-app-gray-50 p-5 text-center text-body-md text-app-gray-500">
        차단한 사용자가 쓴 게시글과 댓글은 보이지 않습니다.
      </p>
      {renderBody()}
      {dialog}
    </PageFrame>
  );
};

export default ApiBlockedUsersPage;
