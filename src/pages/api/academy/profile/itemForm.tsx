// 강사·강좌 추가·수정 화면 공통 동작과 화면 틀 (앱 widgets/academy_item_form.dart).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient, type QueryKey, type UseQueryResult } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api/client";
import {
  AcademyAsync,
  AcademyErrorRetryView,
  AcademyHeaderIconButton,
  AcademyLoadingView,
  AcademyPageFrame,
  AcademyPageHeader,
  AcademySaveBar,
  useAcademyOverlays,
  type AcademyOverlays,
} from "@/pages/api/academy/shared";

/** 앱바 56 + 하단 구분선 1 */
const ITEM_FORM_HEADER_HEIGHT_PX = 57;
const SAVE_ERROR_MESSAGE = "저장하지 못했어요. 잠시 후 다시 시도해 주세요.";
const DELETE_ERROR_MESSAGE = "삭제하지 못했어요. 잠시 후 다시 시도해 주세요.";

interface DeleteConfirmOptions {
  title: string;
  message: string;
  request: () => Promise<void>;
}

export interface AcademyItemForm {
  /** 저장·삭제 요청 중 */
  isSaving: boolean;
  /** 변경 없이 닫는다. */
  close: () => void;
  /** request 를 보내고 목록을 무효화한 뒤 닫는다. 실패하면 안내를 띄우고 화면을 유지한다. */
  submitAndPop: (request: () => Promise<void>, failureMessage?: string) => Promise<void>;
  /** 삭제 확인을 받은 뒤 request 를 보내고 닫는다. */
  confirmDeleteAndPop: (options: DeleteConfirmOptions) => Promise<void>;
  overlays: AcademyOverlays;
}

/** listQueryKey 는 저장·삭제 후 무효화할 목록(앱 listProvider). */
export function useAcademyItemForm(listQueryKey: QueryKey): AcademyItemForm {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const overlays = useAcademyOverlays();
  const [isSaving, setIsSaving] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const close = () => navigate(-1);

  const submitAndPop = async (request: () => Promise<void>, failureMessage = SAVE_ERROR_MESSAGE) => {
    setIsSaving(true);
    try {
      await request();
      // 요청 중 화면이 사라져도 목록은 무효화한다.
      void queryClient.invalidateQueries({ queryKey: listQueryKey });
      if (mountedRef.current) close();
    } catch (error) {
      if (!mountedRef.current) return;
      setIsSaving(false);
      toast(apiErrorMessage(error, failureMessage));
    }
  };

  const confirmDeleteAndPop = async ({ title, message, request }: DeleteConfirmOptions) => {
    if (isSaving) return;
    const isConfirmed = await overlays.showAcademyDeleteConfirm({ title, message });
    if (!mountedRef.current || !isConfirmed) return;
    await submitAndPop(request, DELETE_ERROR_MESSAGE);
  };

  return { isSaving, close, submitAndPop, confirmDeleteAndPop, overlays };
}

interface AcademyItemFormPageProps {
  title: string;
  isEdit: boolean;
  isSaving: boolean;
  canSave: boolean;
  onSave: () => void;
  onDelete: () => void;
  /** 24px 간격으로 쌓는 폼 항목들 */
  children: ReactNode;
  /** useAcademyOverlays().overlays */
  overlays: ReactNode;
}

/** 헤더(수정이면 삭제 버튼) + 24px 간격으로 쌓은 항목 + 저장 바. 저장·삭제 중에는 뒤로가기 버튼을 막는다. */
export const AcademyItemFormPage = ({
  title,
  isEdit,
  isSaving,
  canSave,
  onSave,
  onDelete,
  children,
  overlays,
}: AcademyItemFormPageProps) => (
  <AcademyPageFrame>
    <AcademyPageHeader
      title={title}
      height={ITEM_FORM_HEADER_HEIGHT_PX}
      backEnabled={!isSaving}
      trailing={
        isEdit ? (
          <AcademyHeaderIconButton
            label="삭제"
            icon={<Trash2 size={24} className="text-app-gray-700" />}
            onTap={() => {
              if (!isSaving) onDelete();
            }}
          />
        ) : undefined
      }
    />
    <div className="flex flex-col gap-6 px-5 pb-6 pt-5">{children}</div>
    <AcademySaveBar label={isEdit ? "수정하기" : "추가하기"} enabled={canSave} onTap={onSave} />
    {overlays}
  </AcademyPageFrame>
);

interface AcademyItemLoaderProps<T extends { id?: number }> {
  /** 수정할 항목이 들어 있는 목록 조회 */
  query: UseQueryResult<T[]>;
  /** 경로에서 읽은 id. 읽지 못했으면 null */
  itemId: number | null;
  title: string;
  /** 목록을 못 받았거나 항목이 없을 때 문구 */
  errorMessage: string;
  children: (item: T) => ReactNode;
}

/**
 * 수정 화면을 주소로 바로 열거나 새로고침해도 되도록 목록에서 id 로 항목을 찾아 넘긴다
 * (앱은 목록 화면이 객체를 직접 넘긴다).
 */
export function AcademyItemLoader<T extends { id?: number }>({
  query,
  itemId,
  title,
  errorMessage,
  children,
}: AcademyItemLoaderProps<T>): ReactNode {
  const notFound = (
    <AcademyPageFrame>
      <AcademyPageHeader title={title} height={ITEM_FORM_HEADER_HEIGHT_PX} />
      <AcademyErrorRetryView message={errorMessage} />
    </AcademyPageFrame>
  );
  if (itemId === null) return notFound;

  return (
    <AcademyAsync
      query={query}
      loading={() => (
        <AcademyPageFrame>
          <AcademyPageHeader title={title} height={ITEM_FORM_HEADER_HEIGHT_PX} />
          <AcademyLoadingView />
        </AcademyPageFrame>
      )}
      error={(error) => (
        <AcademyPageFrame>
          <AcademyPageHeader title={title} height={ITEM_FORM_HEADER_HEIGHT_PX} />
          <AcademyErrorRetryView
            message={apiErrorMessage(error, errorMessage)}
            onRetry={() => void query.refetch()}
          />
        </AcademyPageFrame>
      )}
    >
      {(items) => {
        const item = items.find((candidate) => candidate.id === itemId);
        return item ? children(item) : notFound;
      }}
    </AcademyAsync>
  );
}
