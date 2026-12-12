import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronUp } from "lucide-react";
import { apiErrorMessage } from "@/lib/api/client";
import { fetchInquiries, isInquiryAnswered, type ParentInquiry } from "@/lib/api/support";
import { EmptyMessage, ErrorRetryView, LoadingView, MySubPage, myKeys } from "./parts";

const pad = (value: number): string => String(value).padStart(2, "0");

/** `2026. 07. 01. 09:05` (앱 formatDotDateTime). 읽을 수 없으면 빈 문자열. */
function formatDotDateTime(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const day = [String(date.getFullYear()).padStart(4, "0"), pad(date.getMonth() + 1), pad(date.getDate())].join(". ");
  return `${day}. ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

interface InquiryTileProps {
  inquiry: ParentInquiry;
  expanded: boolean;
  onToggle: () => void;
}

const InquiryTile = ({ inquiry, expanded, onToggle }: InquiryTileProps) => (
  <li>
    <div className="flex items-center px-5 pt-5">
      <span className="flex h-[22px] items-center rounded-full border border-app-gray-300 bg-white px-2 text-caption-ss font-medium text-app-gray-400">
        {isInquiryAnswered(inquiry) ? "답변완료" : "접수"}
      </span>
      <span className="ml-2 text-body-md text-app-gray-500">{formatDotDateTime(inquiry.createdAt)}</span>
    </div>
    <button type="button" aria-expanded={expanded} onClick={onToggle} className="mt-3 flex w-full items-center px-5 pb-3.5 text-left">
      <span className="min-w-0 flex-1 text-body-md text-app-gray-800">{inquiry.title}</span>
      {expanded ? (
        <ChevronUp className="ml-2 h-5 w-5 shrink-0 text-app-gray-600" />
      ) : (
        <ChevronDown className="ml-2 h-5 w-5 shrink-0 text-app-gray-600" />
      )}
    </button>
    {expanded && (
      <p className="whitespace-pre-line bg-app-gray-50 px-5 py-[18px] text-body-md text-app-gray-800">
        {inquiry.answer?.trim() || "아직 답변이 없어요."}
      </p>
    )}
    <div className="mx-6 h-px bg-app-gray-100" />
  </li>
);

/** 앱 MyInquiryHistoryPage: 고객센터 > 내 문의 내역 */
const ApiMyInquiryHistoryPage = () => {
  const query = useQuery({ queryKey: myKeys.inquiries, queryFn: fetchInquiries });
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const renderBody = () => {
    if (query.isPending) return <LoadingView />;
    if (query.isError) {
      return (
        <ErrorRetryView
          message={apiErrorMessage(query.error, "문의 내역을 불러오지 못했어요.")}
          onRetry={() => void query.refetch()}
        />
      );
    }
    if (query.data.length === 0) return <EmptyMessage message="문의 내역이 없어요." className="text-title-md text-app-gray-600" />;
    return (
      <ul>
        {query.data.map((inquiry, index) => (
          <InquiryTile
            key={inquiry.id}
            inquiry={inquiry}
            expanded={expandedIndex === index}
            onToggle={() => setExpandedIndex(expandedIndex === index ? null : index)}
          />
        ))}
      </ul>
    );
  };

  return <MySubPage title="내 문의 내역">{renderBody()}</MySubPage>;
};

export default ApiMyInquiryHistoryPage;
