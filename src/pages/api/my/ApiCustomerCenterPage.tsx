import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronRight, ChevronUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { apiErrorMessage } from "@/lib/api/client";
import { fetchFaqs, type ParentFaq } from "@/lib/api/support";
import { LoadingView, MySubPage, myKeys } from "./parts";

const SECTION_TITLE_CLASS = "text-title-lg font-semibold text-app-gray-900";

interface FaqTileProps {
  faq: ParentFaq;
  expanded: boolean;
  onToggle: () => void;
}

const FaqTile = ({ faq, expanded, onToggle }: FaqTileProps) => (
  <li>
    <button type="button" aria-expanded={expanded} onClick={onToggle} className="flex w-full items-center px-1 py-4 text-left">
      <span className="min-w-0 flex-1 text-title-md text-app-gray-900">Q. {faq.question}</span>
      {expanded ? (
        <ChevronUp className="ml-2 h-6 w-6 shrink-0 text-app-gray-600" />
      ) : (
        <ChevronDown className="ml-2 h-6 w-6 shrink-0 text-app-gray-600" />
      )}
    </button>
    {expanded && <p className="mx-1 mb-4 whitespace-pre-line pt-1 text-body-md text-app-gray-800">{faq.answer}</p>}
  </li>
);

const FaqList = () => {
  const query = useQuery({ queryKey: myKeys.faqs, queryFn: fetchFaqs });
  // 펼친 FAQ 순번 (null 이면 모두 접힌 상태)
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  if (query.isPending) return <LoadingView className="py-6" />;
  if (query.isError) {
    return (
      <div className="flex flex-col items-center py-3">
        <p className="text-center text-body-md text-app-gray-600">
          {apiErrorMessage(query.error, "자주 묻는 질문을 불러오지 못했어요.")}
        </p>
        <button type="button" onClick={() => void query.refetch()} className="mt-2 px-3 py-2 text-body-md font-medium text-app-green2">
          다시 시도
        </button>
      </div>
    );
  }
  if (query.data.length === 0) return <p className="py-3 text-body-md text-app-gray-500">등록된 질문이 없어요.</p>;
  return (
    <ul className="divide-y divide-app-gray-100">
      {query.data.map((faq, index) => (
        <FaqTile
          key={faq.id}
          faq={faq}
          expanded={expandedIndex === index}
          onToggle={() => setExpandedIndex(expandedIndex === index ? null : index)}
        />
      ))}
    </ul>
  );
};

/** 앱 CustomerCenterPage: 자주 묻는 질문 · 내 문의 내역 · 문의하기 · 고객센터 연락처 */
const ApiCustomerCenterPage = () => {
  const navigate = useNavigate();

  return (
    <MySubPage title="고객센터">
      <div className="flex-1 px-5 py-6">
        <h2 className={SECTION_TITLE_CLASS}>자주 묻는 질문</h2>
        <div className="mt-4">
          <FaqList />
        </div>
        <button
          type="button"
          onClick={() => navigate("/p/customer-service/inquiries")}
          className="mt-9 flex w-full items-center justify-between text-left"
        >
          <span className={SECTION_TITLE_CLASS}>내 문의 내역</span>
          <ChevronRight className="h-6 w-6 text-app-gray-500" />
        </button>
        <Button size="lg" className="mt-4 w-full shadow-sm" onClick={() => navigate("/p/customer-service/inquiry")}>
          문의하기
        </Button>
      </div>
      <div className="bg-app-gray-50 px-5 pb-6 pt-5">
        <p className="text-body-md font-medium text-app-gray-800">10to10 고객센터</p>
        <p className="mt-2 text-caption-ss font-medium text-app-gray-500">평일 09:00-18:00</p>
        <p className="mt-2 text-caption-ss font-medium text-app-gray-500">
          이메일: edumap365@gmail.com / 전화: 010-8980-0282
        </p>
      </div>
    </MySubPage>
  );
};

export default ApiCustomerCenterPage;
