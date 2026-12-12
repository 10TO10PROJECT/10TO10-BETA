// MY CLASS 화면. 앱 MyClassPage 와 같다.
import { useQuery } from "@tanstack/react-query";
import { Image as ImageIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import emptyImage from "@/assets/app/home/myclass-no.png";
import AppHeader from "@/components/app/AppHeader";
import EmptyState from "@/components/app/EmptyState";
import { apiErrorMessage } from "@/lib/api/client";
import { getMyClasses, type MyClassListItem } from "@/lib/api/myClass";
import ClassThumb from "./ClassThumb";
import { ErrorRetryView, LoadingView, PageFrame } from "./parts";
import { EXPLORE_PATH, MY_CLASS_QUERY_KEY, classDetailPath } from "./queries";
import { formatClassSchedules } from "./timeUtils";

interface MyClassCardProps {
  item: MyClassListItem;
  onClick: () => void;
}

const MyClassCard = ({ item, onClick }: MyClassCardProps) => (
  <button
    type="button"
    onClick={onClick}
    className="flex h-[66px] w-full items-center gap-3.5 rounded-xl border border-app-gray-100 bg-white px-4 text-left"
  >
    <ClassThumb
      logoUrl={item.organizationLogoUrl}
      subject={item.subject}
      fallback={
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-app-gray-100">
          <ImageIcon className="h-5 w-5 text-app-gray-400" />
        </span>
      }
    />
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="text-caption-md text-app-gray-500">{formatClassSchedules(item.schedules)}</span>
      <span className="truncate text-title-md font-medium text-app-gray-900">{item.courseName}</span>
    </span>
  </button>
);

const ApiMyClassPage = () => {
  const navigate = useNavigate();
  const query = useQuery({ queryKey: MY_CLASS_QUERY_KEY, queryFn: getMyClasses, retry: false });
  const isLoading = query.isPending || (query.isError && query.isFetching);

  return (
    <PageFrame>
      <AppHeader title="MY CLASS" />
      {isLoading && <LoadingView />}
      {!isLoading && query.isError && (
        <ErrorRetryView
          message={apiErrorMessage(query.error, "MY CLASS 정보를 불러오지 못했어요.")}
          onRetry={() => void query.refetch()}
        />
      )}
      {!isLoading && !query.isError && query.data && query.data.length === 0 && (
        <EmptyState
          className="flex-1"
          image={emptyImage}
          title="승인된 수업이 없어요"
          message="학원에 수강 신청 후 승인을 기다려보세요."
          action={
            <button
              type="button"
              onClick={() => navigate(EXPLORE_PATH)}
              className="h-11 rounded-lg border border-app-primary-dark/35 bg-app-mint px-10 text-title-md font-medium text-app-primary-dark"
            >
              학원 탐색하기
            </button>
          }
        />
      )}
      {!isLoading && !query.isError && query.data && query.data.length > 0 && (
        <ul className="flex flex-col gap-3 px-5 py-6">
          {query.data.map((item) => (
            <li key={item.enrollmentId}>
              <MyClassCard item={item} onClick={() => navigate(classDetailPath(item.enrollmentId))} />
            </li>
          ))}
        </ul>
      )}
    </PageFrame>
  );
};

export default ApiMyClassPage;
