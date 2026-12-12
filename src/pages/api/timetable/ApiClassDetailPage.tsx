// MY CLASS 목록·시간표에서 들어오는 클래스 상세 화면. 앱 ClassDetailPage 와 같다.
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, School } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import AppHeader from "@/components/app/AppHeader";
import AppTag from "@/components/app/AppTag";
import { apiErrorMessage } from "@/lib/api/client";
import { COURSE_SUBJECT_LABELS, getMyClassDetail, type MyClassDetail } from "@/lib/api/myClass";
import ClassThumb from "./ClassThumb";
import { ErrorRetryView, LoadingView, PageFrame } from "./parts";
import { academyPath, myClassDetailQueryKey } from "./queries";
import { formatClassSchedules } from "./timeUtils";

const LOAD_FAILED_MESSAGE = "클래스 정보를 불러오지 못했어요.";
const EMPTY_VALUE = "-";

const LabelValueRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-start text-body-md">
    <span className="w-16 shrink-0 text-app-gray-500">{label}</span>
    <span className="min-w-0 flex-1 text-app-gray-900">{value}</span>
  </div>
);

interface ClassDetailBodyProps {
  detail: MyClassDetail;
  onAcademyClick: () => void;
}

const ClassDetailBody = ({ detail, onAcademyClick }: ClassDetailBodyProps) => (
  <>
    <div className="px-5 py-6">
      <div className="flex items-center gap-2">
        <AppTag tone="mint" className="shrink-0 py-1 font-semibold">
          {COURSE_SUBJECT_LABELS[detail.subject]}
        </AppTag>
        <p className="min-w-0 flex-1 text-title-lg font-bold text-app-gray-900">{detail.courseName}</p>
      </div>
      <div className="my-4 h-px bg-app-gray-100" />
      <LabelValueRow label="강사" value={detail.teacherName || EMPTY_VALUE} />
      <div className="h-2.5" />
      <LabelValueRow label="수업시간" value={formatClassSchedules(detail.schedules)} />
    </div>
    <div className="h-2 bg-app-gray-50" />
    <div className="px-5 py-4">
      <button
        type="button"
        onClick={onAcademyClick}
        className="flex w-full items-center gap-3 rounded-xl border border-app-gray-100 bg-white px-3.5 py-3 text-left"
      >
        <ClassThumb
          logoUrl={detail.organization.logoUrl}
          subject={detail.subject}
          fallback={
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-app-mint">
              <School className="h-5 w-5 text-app-primary-dark" />
            </span>
          }
        />
        <span className="min-w-0 flex-1 truncate text-title-md font-medium text-app-gray-900">{detail.organization.name}</span>
        <ChevronRight className="h-6 w-6 shrink-0 text-app-gray-300" />
      </button>
    </div>
  </>
);

function readEnrollmentId(value: string | undefined): number | null {
  if (value === undefined || !/^\d+$/.test(value)) return null;
  return Number.parseInt(value, 10);
}

const ApiClassDetailPage = () => {
  const navigate = useNavigate();
  const enrollmentId = readEnrollmentId(useParams<{ id: string }>().id);
  const query = useQuery({
    queryKey: myClassDetailQueryKey(enrollmentId ?? 0),
    queryFn: () => getMyClassDetail(enrollmentId ?? 0),
    enabled: enrollmentId !== null,
    retry: false,
  });
  const isLoading = enrollmentId !== null && (query.isPending || (query.isError && query.isFetching));

  return (
    <PageFrame>
      <AppHeader title="클래스 상세" />
      {enrollmentId === null && <ErrorRetryView message={LOAD_FAILED_MESSAGE} />}
      {isLoading && <LoadingView />}
      {!isLoading && query.isError && (
        <ErrorRetryView message={apiErrorMessage(query.error, LOAD_FAILED_MESSAGE)} onRetry={() => void query.refetch()} />
      )}
      {!isLoading && !query.isError && query.data && (
        <ClassDetailBody detail={query.data} onAcademyClick={() => navigate(academyPath(query.data.organization.id))} />
      )}
    </PageFrame>
  );
};

export default ApiClassDetailPage;
