import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import AppHeader from "@/components/app/AppHeader";
import AppTag from "@/components/app/AppTag";
import EmptyState from "@/components/app/EmptyState";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Search,
  Clock,
  CheckCircle,
  AlertCircle,
  Loader2,
  Send
} from "lucide-react";
import { toast } from "sonner";
import SuperAdminBottomNavigation from "@/components/SuperAdminBottomNavigation";

interface Inquiry {
  id: string;
  user_id: string;
  subject: string;
  content: string;
  status: 'pending' | 'answered' | 'closed';
  created_at: string;
  response?: string;
  user_email?: string;
}

const STAT_CARD_CLASS = "flex flex-col items-center rounded-xl px-2 py-4 text-center";
const STAT_VALUE_CLASS = "text-headline font-bold";
const STAT_LABEL_CLASS = "mt-0.5 text-body-sm font-medium text-app-text-sub";

const SuperAdminCustomerServicePage = () => {
  const navigate = useNavigate();
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
  const [response, setResponse] = useState("");
  const [responding, setResponding] = useState(false);

  useEffect(() => {
    fetchInquiries();
  }, []);

  const fetchInquiries = async () => {
    try {
      // 실제 구현 시 customer_inquiries 테이블에서 조회
      // 현재는 임시 데이터 사용
      setInquiries([
        {
          id: "1",
          user_id: "user1",
          subject: "학원 검색 관련 문의",
          content: "특정 지역의 학원이 검색되지 않습니다.",
          status: "pending",
          created_at: new Date().toISOString(),
          user_email: "user1@example.com"
        },
        {
          id: "2",
          user_id: "user2",
          subject: "설명회 신청 오류",
          content: "설명회 신청 버튼이 작동하지 않습니다.",
          status: "answered",
          created_at: new Date(Date.now() - 86400000).toISOString(),
          response: "확인 후 수정하였습니다. 다시 시도해주세요.",
          user_email: "user2@example.com"
        }
      ]);
    } catch (error) {
      console.error('Error fetching inquiries:', error);
      toast.error('문의 목록을 불러오는데 실패했습니다');
    } finally {
      setLoading(false);
    }
  };

  const handleRespond = async () => {
    if (!selectedInquiry || !response.trim()) {
      toast.error('답변 내용을 입력해주세요');
      return;
    }

    setResponding(true);
    try {
      // 실제 구현 시 customer_inquiries 테이블 업데이트
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setInquiries(prev => prev.map(inq => 
        inq.id === selectedInquiry.id 
          ? { ...inq, status: 'answered' as const, response } 
          : inq
      ));
      
      toast.success('답변이 전송되었습니다');
      setSelectedInquiry(null);
      setResponse("");
    } catch (error) {
      console.error('Error responding to inquiry:', error);
      toast.error('답변 전송에 실패했습니다');
    } finally {
      setResponding(false);
    }
  };

  const filteredInquiries = inquiries.filter(inq =>
    inq.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
    inq.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <AppTag tone="waiting" className="shrink-0"><Clock className="w-3 h-3 mr-1" />대기중</AppTag>;
      case 'answered':
        return <AppTag tone="open" className="shrink-0"><CheckCircle className="w-3 h-3 mr-1" />답변완료</AppTag>;
      case 'closed':
        return <AppTag tone="gray" className="shrink-0"><AlertCircle className="w-3 h-3 mr-1" />종료</AppTag>;
      default:
        return null;
    }
  };

  const pendingCount = inquiries.filter(i => i.status === 'pending').length;

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <AppHeader
        title="고객센터 관리"
        trailing={
          pendingCount > 0 ? (
            <AppTag tone="mint" className="mr-2">{pendingCount}건 대기중</AppTag>
          ) : undefined
        }
      />

      <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-lg bg-white px-5 py-5">
        {/* Search */}
        <div className="flex h-12 items-center rounded border border-app-gray-100 bg-white px-3">
          <Search className="h-6 w-6 shrink-0 text-app-gray-400" strokeWidth={1.75} />
          <input
            type="text"
            placeholder="문의 검색..."
            className="ml-2 h-full min-w-0 flex-1 bg-transparent text-title-md text-app-gray-900 placeholder:text-app-gray-400 focus:outline-none"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Stats */}
        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className={`${STAT_CARD_CLASS} bg-app-gray-50`}>
            <p className={`${STAT_VALUE_CLASS} text-app-text`}>{inquiries.length}</p>
            <p className={STAT_LABEL_CLASS}>전체</p>
          </div>
          <div className={`${STAT_CARD_CLASS} bg-app-yellow-bg`}>
            <p className={`${STAT_VALUE_CLASS} text-app-coral`}>{pendingCount}</p>
            <p className={STAT_LABEL_CLASS}>대기중</p>
          </div>
          <div className={`${STAT_CARD_CLASS} bg-app-mint`}>
            <p className={`${STAT_VALUE_CLASS} text-app-primary-deep`}>
              {inquiries.filter(i => i.status === 'answered').length}
            </p>
            <p className={STAT_LABEL_CLASS}>답변완료</p>
          </div>
        </div>

        {/* Inquiries List */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-app-green2" />
          </div>
        ) : filteredInquiries.length === 0 ? (
          <EmptyState message="문의 내역이 없습니다" />
        ) : (
          <div className="mt-4 space-y-3">
            {filteredInquiries.map((inquiry) => (
              <div
                key={inquiry.id}
                className="cursor-pointer rounded-xl border border-app-gray-100 bg-white p-4 active:bg-app-gray-50"
                onClick={() => setSelectedInquiry(inquiry)}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="line-clamp-1 text-title-md font-medium text-app-gray-900">{inquiry.subject}</h3>
                  {getStatusBadge(inquiry.status)}
                </div>
                <p className="mt-1.5 line-clamp-2 text-body-md text-app-gray-700">
                  {inquiry.content}
                </p>
                <div className="mt-2 flex items-center justify-between text-body-sm text-app-gray-500">
                  <span>{inquiry.user_email}</span>
                  <span>{new Date(inquiry.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Inquiry Detail Dialog */}
      <Dialog open={!!selectedInquiry} onOpenChange={() => setSelectedInquiry(null)}>
        <DialogContent className="w-[calc(100%-2.5rem)] max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-title-lg font-semibold text-app-gray-900">
              {selectedInquiry?.subject}
            </DialogTitle>
          </DialogHeader>

          {selectedInquiry && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-body-md text-app-text-sub">{selectedInquiry.user_email}</span>
                {getStatusBadge(selectedInquiry.status)}
              </div>

              <div className="rounded-lg bg-app-gray-50 p-4">
                <p className="text-body-md text-app-gray-800">{selectedInquiry.content}</p>
              </div>

              {selectedInquiry.response && (
                <div className="rounded-lg border border-app-primary-70 bg-app-mint p-4">
                  <p className="mb-1 text-body-sm font-medium text-app-primary-deep">답변</p>
                  <p className="text-body-md text-app-gray-800">{selectedInquiry.response}</p>
                </div>
              )}

              {selectedInquiry.status === 'pending' && (
                <div className="space-y-3">
                  <Textarea
                    placeholder="답변을 입력하세요..."
                    value={response}
                    onChange={(e) => setResponse(e.target.value)}
                    rows={4}
                  />
                  <Button
                    size="lg"
                    className="w-full gap-2"
                    onClick={handleRespond}
                    disabled={responding}
                  >
                    {responding ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    답변 보내기
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <SuperAdminBottomNavigation />
    </div>
  );
};

export default SuperAdminCustomerServicePage;
