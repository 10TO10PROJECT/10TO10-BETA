// 앱 signup/presentation/document_attach_page.dart: 사업자등록증 또는 학원설립운영등록증 첨부.
// 등록 신청을 누르면 서류 이미지를 올리고 학원 정보와 함께 학원 등록을 신청한다.
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { X } from "lucide-react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import cameraIcon from "@/assets/app/common/camera.png";
import imageIcon from "@/assets/app/common/image.png";
import {
  academyInfoDraftSchema,
  registerAcademy,
  shouldReuploadVerificationImage,
  toRegisterAcademyRequest,
  type AcademyInfoDraft,
} from "@/lib/api/academyOnboarding";
import { apiErrorMessage } from "@/lib/api/client";
import { uploadImage } from "@/lib/api/files";
import { StepFrame } from "@/pages/apiAuth/parts";
import { AcademyDashedBorder, AppColors } from "../shared";
import {
  ONBOARDING_PATHS,
  ONBOARDING_PROGRESS,
  OnboardingNextButton,
  useAcademyOnboardingConflict,
  useOnboardingMode,
} from "./parts";

/** 앱 FileUploadRepository.allowedExtensions 와 같은 형식. 용량(5MB)·형식 검사는 uploadImage 가 한다. */
const IMAGE_ACCEPT = ".jpg,.jpeg,.png,.gif,.webp,.heic,.heif";
const DASH_STROKE_WIDTH = 2.5;
const DASH_LENGTH = 8;
const DASH_GAP = 4;
const DASH_RADIUS = 12;

/** 첨부한 서류와, 그 서류를 올린 주소(등록만 실패했을 때 다시 올리지 않으려고 둔다). */
interface Attachment {
  file: File;
  uploadedUrl: string | null;
}

interface UploadOptionCardProps {
  icon: string;
  title: string;
  subtitle: string;
  onTap: () => void;
}

const UploadOptionCard = ({ icon, title, subtitle, onTap }: UploadOptionCardProps) => (
  <AcademyDashedBorder
    color={AppColors.gray200}
    radius={DASH_RADIUS}
    strokeWidth={DASH_STROKE_WIDTH}
    dashLength={DASH_LENGTH}
    gapLength={DASH_GAP}
  >
    <button type="button" onClick={onTap} className="flex w-full flex-col items-center rounded-xl bg-white p-6">
      <span className="flex h-[45px] w-[45px] items-center justify-center rounded-full bg-app-green2/20">
        <img src={icon} alt="" className="h-[22.5px] w-[22.5px] object-contain" />
      </span>
      <span className="mt-2 text-center text-title-md font-medium text-app-text">{title}</span>
      <span className="mt-1 text-center text-body-sm text-app-gray-600">{subtitle}</span>
    </button>
  </AcademyDashedBorder>
);

const DocumentPreview = ({ file, onRemove }: { file: File; onRemove: () => void }) => {
  // 주소는 effect 안에서 만들고 정리할 때 해제한다. (렌더 중에 만들면 개발 모드의 effect 재실행 때
  // 해제된 주소가 그대로 남아 미리보기가 깨진다.)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div className="relative h-[37vh] overflow-hidden rounded-xl border border-app-gray-200 bg-app-gray-50">
      {previewUrl !== null && <img src={previewUrl} alt="첨부한 서류" className="h-full w-full object-contain" />}
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[32px] font-semibold tracking-[2px] text-app-green2/35">
        미리보기
      </span>
      <button
        type="button"
        aria-label="첨부 삭제"
        onClick={onRemove}
        className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-app-gray-400 text-white"
      >
        <X size={16} />
      </button>
    </div>
  );
};

interface AttachFormProps {
  draft: AcademyInfoDraft;
}

const AttachForm = ({ draft }: AttachFormProps) => {
  const navigate = useNavigate();
  const { inSignup, withMode } = useOnboardingMode();
  const handleConflict = useAcademyOnboardingConflict();
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // 같은 파일을 다시 고를 수 있게 비운다.
    event.target.value = "";
    if (file) setAttachment({ file, uploadedUrl: null });
  };

  const removeImage = () => {
    if (!isSubmitting) setAttachment(null);
  };

  /** 서류 주소를 돌려준다. 이미 올렸으면 그대로 쓰고, 올리지 못하면 안내 후 null. */
  const resolveImageUrl = async (current: Attachment): Promise<string | null> => {
    if (current.uploadedUrl !== null) return current.uploadedUrl;
    try {
      const url = await uploadImage(current.file);
      setAttachment({ file: current.file, uploadedUrl: url });
      return url;
    } catch (error) {
      toast(apiErrorMessage(error, "사업자등록증을 올리지 못했어요."));
      return null;
    }
  };

  /** 서류 업로드 → 학원 등록 신청 → 완료 화면. */
  const submit = async () => {
    if (attachment === null || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const imageUrl = await resolveImageUrl(attachment);
      if (imageUrl === null) return;
      try {
        await registerAcademy(toRegisterAcademyRequest(draft, imageUrl));
      } catch (error) {
        if (shouldReuploadVerificationImage(error)) setAttachment({ file: attachment.file, uploadedUrl: null });
        if (handleConflict(error)) return;
        toast(apiErrorMessage(error, "학원 등록을 신청하지 못했어요."));
        return;
      }
      navigate(withMode(ONBOARDING_PATHS.complete, { kind: "register" }));
    } finally {
      setIsSubmitting(false);
    }
  };

  // 신청 중에는 뒤로 가지 않는다(앱 backEnabled).
  const handleBack = () => {
    if (!isSubmitting) navigate(-1);
  };

  return (
    <StepFrame
      progressStep={inSignup ? ONBOARDING_PROGRESS.documents : undefined}
      title={"사업자등록증 또는\n학원설립운영등록증을 첨부해주세요"}
      description="첨부된 서류는 검토 후 승인됩니다"
      onBack={handleBack}
      footer={
        <OnboardingNextButton
          label="등록 신청"
          onPressed={attachment !== null && !isSubmitting ? () => void submit() : undefined}
          isLoading={isSubmitting}
          rounded="lg"
        />
      }
    >
      <div className="mt-[52px] pb-6">
        {attachment !== null ? (
          <DocumentPreview file={attachment.file} onRemove={removeImage} />
        ) : (
          <div className="flex flex-col gap-4">
            <UploadOptionCard
              icon={cameraIcon}
              title="카메라로 촬영"
              subtitle="직접 사진을 찍어 바로 업로드"
              onTap={() => cameraInputRef.current?.click()}
            />
            <UploadOptionCard
              icon={imageIcon}
              title="앨범에서 선택"
              subtitle="휴대폰에 저장된 이미지 선택"
              onTap={() => galleryInputRef.current?.click()}
            />
          </div>
        )}
      </div>
      {/* 카메라가 없는 기기(PC)에서는 capture 가 무시되어 파일 선택 창이 열린다. */}
      <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" hidden onChange={handlePick} />
      <input ref={galleryInputRef} type="file" accept={IMAGE_ACCEPT} hidden onChange={handlePick} />
    </StepFrame>
  );
};

const ApiAcademyDocumentAttachPage = () => {
  const location = useLocation();
  const { withMode } = useOnboardingMode();
  const parsed = academyInfoDraftSchema.safeParse((location.state as { draft?: unknown } | null)?.draft);

  // 학원 정보 없이 열렸으면(주소 직접 입력 등) 앞 단계로 돌려보낸다.
  if (!parsed.success) return <Navigate to={withMode(ONBOARDING_PATHS.info)} replace />;
  return <AttachForm draft={parsed.data} />;
};

export default ApiAcademyDocumentAttachPage;
