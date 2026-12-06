import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useBusinessVerification } from "@/hooks/useBusinessVerification";
import { supabase } from "@/integrations/supabase/client";
import { logError } from "@/lib/errorLogger";
import { buildStorageFileName, getSafeFileExtension } from "@/lib/storageFileName";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import AppHeader from "@/components/app/AppHeader";
import {
  AcademyFieldError,
  AcademyLoading,
  AccountNotice,
  SIGNUP_FIELD_CLASS,
  SignupFieldLabel,
  SignupStepHeading,
} from "@/components/app/academy-seminar/AcademyUi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { CheckCircle2, Hourglass, XCircle } from "lucide-react";
import {
  formatBusinessNumber,
  validateBusinessNumber,
  handleBusinessNumberInput
} from "@/lib/businessNumber";
import { cn } from "@/lib/utils";
import fileIcon from "@/assets/app/common/file.png";
import imageIcon from "@/assets/app/common/image.png";

const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
const ALLOWED_DOCUMENT_EXTENSIONS = ["pdf", "jpg", "jpeg", "png"];

const BusinessVerificationPage = () => {
  const navigate = useNavigate();
  const { verification, loading, isVerified, isPending, isRejected, submitVerification } = useBusinessVerification();

  const [businessName, setBusinessName] = useState("");
  const [businessNumber, setBusinessNumber] = useState("");
  const [businessNumberError, setBusinessNumberError] = useState<string | null>(null);
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleBusinessNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleBusinessNumberInput(e.target.value, (formatted) => {
      setBusinessNumber(formatted);
      // 10자리가 되었을 때만 검증
      if (formatted.replace(/[^0-9]/g, '').length === 10) {
        const validation = validateBusinessNumber(formatted);
        setBusinessNumberError(validation.isValid ? null : validation.error || null);
      } else {
        setBusinessNumberError(null);
      }
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // 같은 파일을 다시 골라도 onChange 가 동작하도록 선택값을 비운다.
    e.target.value = "";
    if (!file) return;
    if (!ALLOWED_DOCUMENT_EXTENSIONS.includes(getSafeFileExtension(file))) {
      toast.error("PDF, JPG, PNG 파일만 업로드할 수 있습니다");
      return;
    }
    if (file.size > MAX_DOCUMENT_BYTES) {
      toast.error("파일 크기는 10MB 이하여야 합니다");
      return;
    }
    setDocumentFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!businessName.trim()) {
      toast.error("상호명을 입력해주세요");
      return;
    }
    if (!businessNumber.trim()) {
      toast.error("사업자등록번호를 입력해주세요");
      return;
    }

    // 사업자등록번호 유효성 검증
    const validation = validateBusinessNumber(businessNumber);
    if (!validation.isValid) {
      toast.error(validation.error || "유효하지 않은 사업자등록번호입니다");
      return;
    }

    if (!documentFile) {
      toast.error("사업자등록증 파일을 업로드해주세요");
      return;
    }

    setUploading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        toast.error("로그인이 필요합니다");
        return;
      }

      // Upload document
      // 폴더명은 RLS 정책상 반드시 본인 user id 여야 한다.
      const fileName = buildStorageFileName(session.user.id, documentFile);

      const { error: uploadError } = await supabase.storage
        .from('verification-documents')
        .upload(fileName, documentFile);

      if (uploadError) {
        logError('BusinessVerificationPage Upload', uploadError);
        const isPermissionError = /row-level security|unauthorized|403/i.test(uploadError.message);
        toast.error(
          isPermissionError
            ? "업로드 권한이 없습니다. 학원 관리자 계정으로 다시 로그인해주세요"
            : "파일 업로드에 실패했습니다. 잠시 후 다시 시도해주세요"
        );
        return;
      }

      // Store file path instead of public URL for security
      // Signed URLs will be generated on-demand when viewing documents
      const result = await submitVerification(
        fileName,
        businessName.trim(),
        businessNumber.trim()
      );

      if (result.success) {
        toast.success("인증 요청이 제출되었습니다");
      } else {
        toast.error(result.error || "인증 요청에 실패했습니다");
      }
    } catch (error) {
      logError('BusinessVerificationPage Submit', error);
      toast.error("오류가 발생했습니다");
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <AcademyLoading />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <AppHeader title="사업자 인증" divider={false} showLogo />

      <main className="max-w-lg mx-auto px-6 pb-6">
        {/* Status */}
        {verification && (
          <div className="pt-12">
            {isPending && (
              <AccountNotice
                icon={<Hourglass strokeWidth={1.75} />}
                title="학원 승인을 기다리고 있어요"
                message={"제출하신 서류를 검토 중입니다.\n영업일 기준 1-2일 내 처리됩니다."}
              />
            )}
            {isVerified && (
              <AccountNotice
                icon={<CheckCircle2 strokeWidth={1.75} />}
                title="인증 완료"
                message={"사업자 인증이 완료되었습니다.\n이제 학원 프로필을 등록할 수 있습니다."}
              >
                {/* Action Buttons for Verified Users */}
                <Button className="w-full" size="lg" onClick={() => navigate('/academy/setup')}>
                  학원 프로필 등록하기
                </Button>
              </AccountNotice>
            )}
            {isRejected && (
              <AccountNotice
                icon={<XCircle strokeWidth={1.75} className="text-app-error" />}
                title="인증 거절"
                message={verification.rejection_reason || "서류 검토 결과 인증이 거절되었습니다. 다시 제출해주세요."}
              />
            )}
          </div>
        )}

        {/* Verification Info */}
        {verification && (
          <div className="mt-8 rounded-lg bg-app-gray-50 px-4 py-4">
            <p className="text-body-md font-semibold text-app-text">제출 정보</p>
            <dl className="mt-3 space-y-2.5">
              <div className="flex justify-between gap-4">
                <dt className="shrink-0 text-body-sm text-app-gray-600">상호명</dt>
                <dd className="text-right text-body-md font-medium text-app-text">{verification.business_name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="shrink-0 text-body-sm text-app-gray-600">사업자등록번호</dt>
                <dd className="text-right text-body-md font-medium text-app-text">{verification.business_number}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="shrink-0 text-body-sm text-app-gray-600">제출일</dt>
                <dd className="text-right text-body-md font-medium text-app-text">
                  {new Date(verification.created_at).toLocaleDateString('ko-KR')}
                </dd>
              </div>
            </dl>
          </div>
        )}

        {/* Submission Form (only show if no verification or rejected) */}
        {(!verification || isRejected) && (
          <div className={cn(isRejected ? "mt-10" : "pt-10")}>
            <SignupStepHeading
              title={isRejected ? "인증 재신청" : "사업자 인증 신청"}
              description="첨부된 서류는 검토 후 승인됩니다"
            />
            <form onSubmit={handleSubmit} className="mt-8">
              <div>
                <SignupFieldLabel htmlFor="businessName">상호명</SignupFieldLabel>
                <Input
                  id="businessName"
                  placeholder="예: 10to10 수학학원"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  maxLength={100}
                  className={SIGNUP_FIELD_CLASS}
                />
              </div>

              <div className="mt-5">
                <SignupFieldLabel htmlFor="businessNumber">사업자등록번호</SignupFieldLabel>
                <Input
                  id="businessNumber"
                  placeholder="예: 123-45-67890"
                  value={businessNumber}
                  onChange={handleBusinessNumberChange}
                  maxLength={12}
                  className={cn(SIGNUP_FIELD_CLASS, businessNumberError && "border-app-error")}
                />
                {businessNumberError && (
                  <AcademyFieldError>{businessNumberError}</AcademyFieldError>
                )}
              </div>

              <div className="mt-5">
                <SignupFieldLabel>사업자등록증</SignupFieldLabel>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileChange}
                  className="hidden"
                  id="document-upload"
                />
                <label
                  htmlFor="document-upload"
                  className="flex cursor-pointer flex-col items-center rounded-xl border-[2.5px] border-dashed border-app-gray-200 bg-white p-6 text-center"
                >
                  <span className="flex h-[45px] w-[45px] items-center justify-center rounded-full bg-app-green2/20">
                    <img
                      src={documentFile ? fileIcon : imageIcon}
                      alt=""
                      className="h-[22.5px] w-[22.5px] object-contain"
                    />
                  </span>
                  {documentFile ? (
                    <>
                      <span className="mt-2 max-w-full break-all text-title-md font-medium text-app-text">
                        {documentFile.name}
                      </span>
                      <span className="mt-1 text-body-sm text-app-gray-600">
                        클릭하여 다른 파일 선택
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="mt-2 text-title-md font-medium text-app-text">
                        클릭하여 업로드
                      </span>
                      <span className="mt-1 text-body-sm text-app-gray-600">
                        PDF, JPG, PNG 파일 (최대 10MB)
                      </span>
                    </>
                  )}
                </label>
              </div>

              <div className="mt-5 rounded-lg bg-app-gray-50 p-4">
                <h4 className="text-body-md font-semibold text-app-text">안내사항</h4>
                <ul className="mt-2 space-y-1 text-body-sm text-app-gray-600">
                  <li>• 사업자등록증 사본을 업로드해주세요</li>
                  <li>• 영업일 기준 1-2일 내 심사가 완료됩니다</li>
                  <li>• 인증 완료 후 학원 프로필 등록이 가능합니다</li>
                </ul>
              </div>

              <Button
                type="submit"
                className="mt-8 w-full rounded-lg"
                size="lg"
                disabled={uploading}
              >
                {uploading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                    제출 중...
                  </>
                ) : (
                  "인증 신청하기"
                )}
              </Button>
            </form>
          </div>
        )}
      </main>

      <AdminBottomNavigation />
    </div>
  );
};

export default BusinessVerificationPage;
