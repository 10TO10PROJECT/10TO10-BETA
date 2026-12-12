import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Building2, Heart } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api/client";
import { fetchMyBookmarkedAcademies, toggleAcademyBookmark } from "@/lib/api/my";
import type { MyBookmarkedAcademy } from "@/lib/api/myModels";
import { AsyncList, MySubPage, myKeys } from "./parts";

const LogoPlaceholder = () => (
  <div className="flex h-[92px] w-[92px] items-center justify-center rounded-xl bg-app-gray-100">
    <Building2 className="h-8 w-8 text-app-gray-300" />
  </div>
);

const AcademyLogo = ({ url }: { url: string | null | undefined }) => {
  const [failed, setFailed] = useState(false);
  if (!url || failed) return <LogoPlaceholder />;
  return <img src={url} alt="" onError={() => setFailed(true)} className="h-[92px] w-[92px] rounded-xl object-cover" />;
};

interface AcademyTileProps {
  academy: MyBookmarkedAcademy;
  onClick: () => void;
  onHeartClick: () => void;
}

const AcademyTile = ({ academy, onClick, onHeartClick }: AcademyTileProps) => {
  const subject = academy.subjectLabel ?? "";
  return (
    <div className="flex cursor-pointer items-start py-5 pl-5 pr-3 active:bg-app-gray-50" onClick={onClick}>
      <AcademyLogo url={academy.logoUrl} />
      <div className="ml-4 min-w-0 flex-1">
        <p className="truncate">
          <span className="text-title-lg font-medium text-app-gray-900">{academy.name}</span>
          {subject !== "" && <span className="text-body-md text-app-gray-500">{`  ${subject}`}</span>}
        </p>
        {academy.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {academy.tags.map((tag) => (
              <span key={tag} className="rounded-md bg-app-gray-50 px-2.5 py-1 text-body-md text-app-gray-700">
                {tag}
              </span>
            ))}
          </div>
        )}
        <p className="mt-2 truncate text-body-md text-app-gray-500">{academy.address}</p>
      </div>
      <button
        type="button"
        aria-label="찜 해제"
        onClick={(event) => {
          event.stopPropagation();
          onHeartClick();
        }}
        className="flex h-12 w-12 shrink-0 items-center justify-center text-app-error-strong"
      >
        <Heart className="h-[26px] w-[26px] fill-current" />
      </button>
    </div>
  );
};

/** 앱 MyBookmarkedAcademiesPage: 마이 > 찜한 학원. 하트를 누르면 찜을 해제하고 목록에서 뺀다. */
const ApiMyBookmarkedAcademiesPage = () => {
  const navigate = useNavigate();
  const query = useQuery({ queryKey: myKeys.bookmarkedAcademies, queryFn: fetchMyBookmarkedAcademies });
  // 찜 해제를 눌러 목록에서 숨긴 학원. 실패하면 다시 보여 준다.
  const [hiddenIds, setHiddenIds] = useState<readonly number[]>([]);

  const handleUnbookmark = async (academy: MyBookmarkedAcademy) => {
    if (hiddenIds.includes(academy.id)) return;
    setHiddenIds((ids) => [...ids, academy.id]);
    try {
      await toggleAcademyBookmark(academy.id);
    } catch (error) {
      setHiddenIds((ids) => ids.filter((id) => id !== academy.id));
      toast(apiErrorMessage(error, "찜을 해제하지 못했어요."));
    }
  };

  return (
    <MySubPage title="찜한 학원">
      <AsyncList
        query={query}
        items={(query.data ?? []).filter((academy) => !hiddenIds.includes(academy.id))}
        itemKey={(academy) => academy.id}
        emptyMessage="찜한 학원이 없어요."
        renderItem={(academy) => (
          <AcademyTile
            academy={academy}
            onClick={() => navigate(`/p/academy/${academy.id}`)}
            onHeartClick={() => void handleUnbookmark(academy)}
          />
        )}
      />
    </MySubPage>
  );
};

export default ApiMyBookmarkedAcademiesPage;
