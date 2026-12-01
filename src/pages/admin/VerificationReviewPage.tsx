import { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { logError } from "@/lib/errorLogger";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import SuperAdminBottomNavigation from "@/components/SuperAdminBottomNavigation";
import AppHeader from "@/components/app/AppHeader";
import AppTag from "@/components/app/AppTag";
import UnderlineTabs from "@/components/app/UnderlineTabs";
import {
  ACADEMY_TEXTAREA_CLASS,
  AcademyEmptyText,
  AcademyLoading,
  AcademySectionDivider,
  AcademyStatsBar,
  AcademyStatusBadge,
  AccountNotice,
} from "@/components/app/academy-seminar/AcademyUi";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import VerificationChart from "@/components/VerificationChart";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { 
  CheckCircle2, 
  XCircle, 
  Building2,
  FileText,
  Shield,
  AlertTriangle,
  BarChart3
} from "lucide-react";

interface BusinessVerification {
  id: string;
  user_id: string;
  document_url: string;
  business_name: string | null;
  business_number: string | null;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  reviewed_at: string | null;
}

const STATUS_TABS = [
  { value: "pending", label: "대기중" },
  { value: "approved", label: "승인됨" },
  { value: "rejected", label: "거절됨" },
];

// 앱 수강 신청 카드 _CardButton: 높이 40 · radius 4 · gray300 테두리 · 13.5px SemiBold
const CARD_BUTTON_CLASS =
  "flex h-10 flex-1 items-center justify-center gap-1 rounded border border-app-gray-300 text-[13.5px] font-semibold text-app-gray-800 disabled:opacity-50";

const VerificationReviewPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  // 같은 화면이 /admin 과 /super 양쪽에서 열리므로 경로에 맞는 하단 탭을 보여 준다.
  const reviewNav = location.pathname.startsWith("/super/") ? (
    <SuperAdminBottomNavigation />
  ) : (
    <AdminBottomNavigation />
  );
  const { isSuperAdmin, loading: superAdminLoading } = useSuperAdmin();
  const [verifications, setVerifications] = useState<BusinessVerification[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVerification, setSelectedVerification] = useState<BusinessVerification | null>(null);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [processing, setProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState("pending");
  const [loadingDocument, setLoadingDocument] = useState<string | null>(null);

  const fetchVerifications = async () => {
    try {
      const { data, error } = await supabase
        .from('business_verifications')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        logError('VerificationReview Fetch', error);
        toast.error("인증 목록을 불러오는데 실패했습니다");
      } else {
        setVerifications((data || []) as BusinessVerification[]);
      }
    } catch (error) {
      logError('VerificationReview Fetch', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!superAdminLoading && isSuperAdmin) {
      fetchVerifications();
    } else if (!superAdminLoading && !isSuperAdmin) {
      setLoading(false);
    }
  }, [superAdminLoading, isSuperAdmin]);

  const sendVerificationEmail = async (
    userId: string, 
    businessName: string, 
    status: 'approved' | 'rejected',
    rejectionReason?: string
  ) => {
    try {
      // Get user email from profiles
      const { data: profile } = await supabase
        .from('profiles')
        .select('email')
        .eq('id', userId)
        .single();

      if (!profile?.email) {
        return;
      }

      const { error } = await supabase.functions.invoke('send-verification-email', {
        body: {
          email: profile.email,
          businessName,
          status,
          rejectionReason,
        },
      });

      if (error) {
        logError('VerificationReview SendEmail', error);
      }
    } catch (error) {
      logError('VerificationReview SendEmail', error);
    }
  };

  const handleApprove = async (verification: BusinessVerification) => {
    setProcessing(true);
    try {
      const { error } = await supabase
        .from('business_verifications')
        .update({
          status: 'approved',
          reviewed_at: new Date().toISOString(),
          rejection_reason: null
        })
        .eq('id', verification.id);

      if (error) {
        logError('VerificationReview Approve', error);
        toast.error("승인 처리에 실패했습니다");
      } else {
        toast.success("인증이 승인되었습니다");
        fetchVerifications();
        
        // Send email notification
        sendVerificationEmail(
          verification.user_id,
          verification.business_name || '학원',
          'approved'
        );
      }
    } catch (error) {
      logError('VerificationReview Approve', error);
      toast.error("오류가 발생했습니다");
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedVerification) return;
    if (!rejectionReason.trim()) {
      toast.error("거절 사유를 입력해주세요");
      return;
    }

    setProcessing(true);
    try {
      const { error } = await supabase
        .from('business_verifications')
        .update({
          status: 'rejected',
          reviewed_at: new Date().toISOString(),
          rejection_reason: rejectionReason.trim()
        })
        .eq('id', selectedVerification.id);

      if (error) {
        logError('VerificationReview Reject', error);
        toast.error("거절 처리에 실패했습니다");
      } else {
        toast.success("인증이 거절되었습니다");
        setRejectDialogOpen(false);
        setRejectionReason("");
        fetchVerifications();
        
        // Send email notification
        sendVerificationEmail(
          selectedVerification.user_id,
          selectedVerification.business_name || '학원',
          'rejected',
          rejectionReason.trim()
        );
        
        setSelectedVerification(null);
      }
    } catch (error) {
      logError('VerificationReview Reject', error);
      toast.error("오류가 발생했습니다");
    } finally {
      setProcessing(false);
    }
  };

  const openRejectDialog = (verification: BusinessVerification) => {
    setSelectedVerification(verification);
    setRejectionReason("");
    setRejectDialogOpen(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <AcademyStatusBadge size="md" tone="waiting">대기중</AcademyStatusBadge>;
      case 'approved':
        return <AcademyStatusBadge size="md" tone="upcoming">승인됨</AcademyStatusBadge>;
      case 'rejected':
        return <AcademyStatusBadge size="md" tone="danger">거절됨</AcademyStatusBadge>;
      default:
        return null;
    }
  };

  const filteredVerifications = verifications.filter(v => {
    if (activeTab === 'pending') return v.status === 'pending';
    if (activeTab === 'approved') return v.status === 'approved';
    if (activeTab === 'rejected') return v.status === 'rejected';
    return true;
  });

  if (superAdminLoading || loading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <AcademyLoading />
      </div>
    );
  }

  // Access denied for non-super admins
  if (!isSuperAdmin) {
    return (
      <div className="min-h-screen bg-app-shell pb-28">
        <AppHeader title="인증 심사" showLogo />

        <main className="max-w-lg mx-auto">
          <AccountNotice
            className="px-5 py-[100px]"
            icon={<AlertTriangle strokeWidth={1.75} className="text-app-error" />}
            title="접근 권한 없음"
            message="이 페이지는 슈퍼 관리자만 접근할 수 있습니다."
          >
            <Button size="lg" className="w-full" onClick={() => navigate('/admin/home')}>
              관리자 홈으로 돌아가기
            </Button>
          </AccountNotice>
        </main>

        {reviewNav}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <AppHeader
        title="인증 심사"
        showLogo
        trailing={
          <AppTag className="mr-3 gap-1">
            <Shield className="h-3 w-3" />
            슈퍼 관리자
          </AppTag>
        }
      />

      <main className="max-w-lg mx-auto">
        {/* Chart */}
        <div className="px-5 pt-5">
          <p className="flex items-center gap-1.5 text-title-md font-semibold text-app-text">
            <BarChart3 className="h-4 w-4 text-app-green2" />
            인증 현황
          </p>
          <VerificationChart
            stats={{
              pending: verifications.filter(v => v.status === 'pending').length,
              approved: verifications.filter(v => v.status === 'approved').length,
              rejected: verifications.filter(v => v.status === 'rejected').length,
            }}
          />
        </div>

        {/* Stats */}
        <div className="px-5 pb-5">
          <AcademyStatsBar
            items={[
              {
                label: "대기중",
                value: verifications.filter(v => v.status === 'pending').length,
                valueClassName: "text-app-coral",
              },
              {
                label: "승인됨",
                value: verifications.filter(v => v.status === 'approved').length,
                valueClassName: "text-app-green2",
              },
              {
                label: "거절됨",
                value: verifications.filter(v => v.status === 'rejected').length,
                valueClassName: "text-app-error",
              },
            ]}
          />
        </div>
        <AcademySectionDivider />

        {/* Tabs */}
        <UnderlineTabs tabs={STATUS_TABS} value={activeTab} onChange={setActiveTab} />

        <div className="space-y-3 px-5 py-5">
          {filteredVerifications.length === 0 ? (
            <AcademyEmptyText className="py-[60px] font-normal">
              {activeTab === 'pending' && "대기 중인 인증 요청이 없습니다"}
              {activeTab === 'approved' && "승인된 인증 요청이 없습니다"}
              {activeTab === 'rejected' && "거절된 인증 요청이 없습니다"}
            </AcademyEmptyText>
          ) : (
            filteredVerifications.map((verification) => (
              <div key={verification.id} className="rounded-xl border border-app-gray-100 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  {getStatusBadge(verification.status)}
                  <span className="text-right text-[12px] leading-[18px] text-app-gray-600">
                    신청일: {new Date(verification.created_at).toLocaleDateString('ko-KR')}
                    {verification.reviewed_at && (
                      <> · 심사일: {new Date(verification.reviewed_at).toLocaleDateString('ko-KR')}</>
                    )}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-app-gray-50 text-app-gray-800">
                    <Building2 className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="break-all text-[15px] font-bold leading-[21px] text-app-text">
                      {verification.business_name || '상호명 없음'}
                    </h3>
                    <p className="text-[13px] leading-[18px] text-app-gray-600">
                      {verification.business_number || '번호 없음'}
                    </p>
                  </div>
                </div>

                {verification.rejection_reason && (
                  <p className="mt-3 rounded-lg bg-app-error-bg px-3 py-2.5 text-[13px] leading-[18px] text-app-error">
                    거절 사유: {verification.rejection_reason}
                  </p>
                )}

                <div className="mt-3.5 flex gap-2">
                  <button
                    type="button"
                    className={`${CARD_BUTTON_CLASS} bg-white`}
                    disabled={loadingDocument === verification.id}
                    onClick={async () => {
                      setLoadingDocument(verification.id);
                      try {
                        // Generate signed URL for secure document access (1 hour expiry)
                        const { data, error } = await supabase.storage
                          .from('verification-documents')
                          .createSignedUrl(verification.document_url, 3600);
                        
                        if (error || !data?.signedUrl) {
                          logError('VerificationReview SignedURL', error);
                          toast.error("서류를 불러오는데 실패했습니다");
                          return;
                        }
                        
                        window.open(data.signedUrl, '_blank');
                      } catch (error) {
                        logError('VerificationReview SignedURL', error);
                        toast.error("서류를 불러오는데 실패했습니다");
                      } finally {
                        setLoadingDocument(null);
                      }
                    }}
                  >
                    <FileText className="h-4 w-4" />
                    {loadingDocument === verification.id ? "로딩..." : "서류 보기"}
                  </button>

                  {verification.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        className={`${CARD_BUTTON_CLASS} bg-app-mint`}
                        onClick={() => handleApprove(verification)}
                        disabled={processing}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        승인
                      </button>
                      <button
                        type="button"
                        className={`${CARD_BUTTON_CLASS} bg-app-coral-bg`}
                        onClick={() => openRejectDialog(verification)}
                        disabled={processing}
                      >
                        <XCircle className="h-4 w-4" />
                        거절
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-left text-[16px] font-bold leading-[22px] text-app-text">
              인증 거절
            </DialogTitle>
          </DialogHeader>
          <div>
            <p className="mb-2 text-body-md text-app-gray-600">
              거절 사유를 입력해주세요. 신청자에게 이 내용이 전달됩니다.
            </p>
            <Textarea
              placeholder="예: 사업자등록증이 불선명하여 확인이 어렵습니다. 다시 업로드해주세요."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={4}
              className={ACADEMY_TEXTAREA_CLASS}
            />
          </div>
          <DialogFooter className="flex-row gap-2 space-x-0 sm:space-x-0">
            <Button
              variant="ghost"
              size="lg"
              className="flex-1 bg-app-gray-50 text-app-gray-800 hover:bg-app-gray-100"
              onClick={() => setRejectDialogOpen(false)}
            >
              취소
            </Button>
            <Button
              variant="ghost"
              size="lg"
              className="flex-1 bg-app-error-bg text-app-error hover:bg-app-error-bg"
              onClick={handleReject}
              disabled={processing || !rejectionReason.trim()}
            >
              {processing ? "처리 중..." : "거절하기"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {reviewNav}
    </div>
  );
};

export default VerificationReviewPage;
