import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import BottomNavigation from "@/components/BottomNavigation";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import StudentBottomNavigation from "@/components/StudentBottomNavigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import AppHeader from "@/components/app/AppHeader";
import { toast } from "sonner";

const faqData = [
  {
    id: "1",
    question: "학원 검색은 어떻게 하나요?",
    answer: "하단의 '탐색' 탭을 누르시면 지역별, 과목별로 학원을 검색하실 수 있습니다. 상단의 지역 선택 버튼을 통해 원하는 지역을 먼저 선택해주세요."
  },
  {
    id: "2",
    question: "상담 신청은 어떻게 하나요?",
    answer: "관심 있는 학원의 상세 페이지에서 '상담 신청' 버튼을 누르시면 됩니다. 학생 정보와 문의 내용을 입력하시면 학원에서 연락을 드립니다."
  },
  {
    id: "3",
    question: "찜한 학원은 어디서 확인하나요?",
    answer: "마이페이지의 '찜' 탭에서 찜한 학원 목록을 확인하실 수 있습니다."
  },
  {
    id: "4",
    question: "설명회 신청 후 취소가 가능한가요?",
    answer: "설명회 신청 취소는 해당 학원에 직접 문의해주셔야 합니다. 학원 상세 페이지에서 채팅 상담을 통해 취소 요청을 하실 수 있습니다."
  },
  {
    id: "5",
    question: "알림이 오지 않아요.",
    answer: "설정 > 알림 설정에서 푸시 알림이 활성화되어 있는지 확인해주세요. 또한 휴대폰 설정에서 10to10 앱의 알림 권한이 허용되어 있어야 합니다."
  }
];

const SECTION_TITLE_CLASS = "text-title-lg font-semibold text-app-gray-900";

const CustomerServicePage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [inquirySubject, setInquirySubject] = useState("");
  const [inquiryContent, setInquiryContent] = useState("");
  const [sending, setSending] = useState(false);

  // Determine which navigation to show based on current path
  const isAdminRoute = location.pathname.startsWith("/admin");
  const isStudentRoute = location.pathname.startsWith("/s/");

  const handleSubmitInquiry = async () => {
    if (!inquirySubject.trim() || !inquiryContent.trim()) {
      toast.error("제목과 내용을 모두 입력해주세요");
      return;
    }

    setSending(true);
    // 실제로는 Supabase 또는 이메일 API로 문의 전송
    await new Promise(resolve => setTimeout(resolve, 1000));
    setSending(false);
    
    toast.success("문의가 접수되었습니다. 빠른 시일 내 답변 드리겠습니다.");
    setInquirySubject("");
    setInquiryContent("");
  };

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <AppHeader title="고객센터" />

      <main className="mx-auto max-w-lg bg-white">
        <div className="px-5 py-6">
          {/* FAQ Section */}
          <h2 className={SECTION_TITLE_CLASS}>자주 묻는 질문</h2>
          <Accordion type="single" collapsible className="mt-4 w-full">
            {faqData.map((faq) => (
              <AccordionItem key={faq.id} value={faq.id} className="border-app-gray-100 last:border-b-0">
                <AccordionTrigger className="gap-2 px-1 py-4 text-left text-[16px] font-normal leading-[21px] text-app-gray-900 hover:no-underline [&>svg]:h-6 [&>svg]:w-6 [&>svg]:text-app-gray-600">
                  Q. {faq.question}
                </AccordionTrigger>
                <AccordionContent className="px-1 pb-4 pt-1 text-[14px] leading-5 text-app-gray-800">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          {/* Inquiry Form */}
          <h2 className={`mt-9 ${SECTION_TITLE_CLASS}`}>1:1 문의하기</h2>
          <div className="mt-4">
            <label htmlFor="subject" className="text-title-md text-app-gray-900">제목</label>
            <Input
              id="subject"
              placeholder="문의 내용의 제목을 입력해주세요"
              value={inquirySubject}
              onChange={(e) => setInquirySubject(e.target.value)}
              className="mt-2 rounded"
            />
          </div>
          <div className="mt-5">
            <label htmlFor="content" className="text-title-md text-app-gray-900">내용</label>
            <Textarea
              id="content"
              placeholder="문의하고 싶은 내용을 작성해주세요"
              rows={8}
              value={inquiryContent}
              onChange={(e) => setInquiryContent(e.target.value)}
              className="mt-2 rounded"
            />
          </div>
          <Button
            className="mt-4 w-full gap-2 font-semibold"
            size="lg"
            onClick={handleSubmitInquiry}
            disabled={sending}
          >
            {sending ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                전송 중...
              </>
            ) : (
              "문의하기"
            )}
          </Button>
        </div>

        {/* Contact Info */}
        <div className="bg-app-gray-50 px-5 pb-6 pt-5">
          <h3 className="text-body-md font-medium text-app-gray-800">10to10 고객센터</h3>
          <p className="mt-2 text-caption-ss font-medium text-app-gray-500">평일 09:00 - 18:00</p>
          <p className="mt-2 text-caption-ss font-medium text-app-gray-500">
            이메일: edumap365@gmail.com / 전화: 010-8980-0282
          </p>
        </div>
      </main>

      {isAdminRoute ? (
        <AdminBottomNavigation />
      ) : isStudentRoute ? (
        <StudentBottomNavigation />
      ) : (
        <BottomNavigation />
      )}
    </div>
  );
};

export default CustomerServicePage;
