// 앱 seminar/academy_checkin_code_page.dart: 설명회 체크인 코드 화면 (Figma: 11 · ACA-SM · 체크인 코드 QR)
import { useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Share } from "lucide-react";
import QRCode from "react-qr-code";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api/client";
import { fetchAcademySeminarSummary, type AcademySeminarSummary } from "@/lib/api/academySeminarApplicants";
import { logError } from "@/lib/errorLogger";
import {
  ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  AcademyErrorRetryView,
  AcademyLoadingView,
  AcademyPageFrame,
  AcademyPageHeader,
  AcademyPalette,
  AppColors,
  acaText,
} from "@/pages/api/academy/shared";
import { downloadBlob } from "./applicantFileDownload";
import {
  ApplicantEmptyMessage,
  applicantKeys,
  readStateText,
  seminarDisplayTitle,
  useSeminarRouteIds,
} from "./applicantParts";
import { checkInQrFileBaseName, renderCheckInQrPng } from "./checkinQrImage";

const QR_DISPLAY_SIZE_PX = 176;
const SHARE_ICON_SIZE_PX = 15;
const INVALID_SEMINAR_MESSAGE = "설명회를 찾을 수 없어요.";

interface OutlineButtonProps {
  label: string;
  icon?: ReactNode;
  /** 없으면 눌러도 반응하지 않는다(처리 중·코드 없음) — 그런 버튼은 흐리게 보인다. */
  onTap?: () => void;
}

const OutlineButton = ({ label, icon, onTap }: OutlineButtonProps) => (
  <button
    type="button"
    disabled={!onTap}
    onClick={onTap}
    className="box-border flex h-7 shrink-0 items-center rounded-lg border border-app-gray-200 bg-app-gray-50 px-2.5 disabled:opacity-40"
  >
    {icon && <span className="mr-1.5 flex text-app-gray-800">{icon}</span>}
    <span style={acaText(13, 500, AppColors.gray800)}>{label}</span>
  </button>
);

/** 사용자가 공유 창을 닫은 것은 오류가 아니다. */
const isShareDismissed = (error: unknown): boolean => error instanceof DOMException && error.name === "AbortError";

interface CheckinBodyProps {
  code: string;
  seminarTitle: string;
}

const CheckinBody = ({ code, seminarTitle }: CheckinBodyProps) => {
  const qrBoxRef = useRef<HTMLDivElement>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const hasCode = code.length > 0;
  const displayTitle = seminarDisplayTitle(seminarTitle);

  const renderPng = (): Promise<Blob> => {
    const svg = qrBoxRef.current?.querySelector("svg");
    if (!svg) throw new Error("QR 코드를 만들지 못했어요");
    return renderCheckInQrPng(svg);
  };

  /** QR PNG 를 파일로 내려받는다(앱은 사진 앱에 저장). */
  const saveQr = async () => {
    if (isSaving || !hasCode) return;
    setIsSaving(true);
    try {
      downloadBlob(await renderPng(), `${checkInQrFileBaseName(code)}.png`);
      toast("QR 이미지를 저장했어요");
    } catch (error) {
      logError("ApiAcademyCheckinCodePage.save", error);
      toast("QR 이미지를 저장하지 못했어요.");
    } finally {
      setIsSaving(false);
    }
  };

  /** 공유 창이 없는 브라우저에서는 체크인 코드를 복사한다. */
  const shareQr = async () => {
    if (isSharing || !hasCode) return;
    setIsSharing(true);
    try {
      if (typeof navigator.share !== "function") {
        await navigator.clipboard.writeText(code);
        toast("체크인 코드를 복사했어요");
        return;
      }
      const text = `${displayTitle} 체크인 코드: ${code}`;
      const file = new File([await renderPng()], `${checkInQrFileBaseName(code)}.png`, { type: "image/png" });
      // 파일 공유를 지원하지 않으면 문구만 공유한다.
      const canShareFile = typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
      await navigator.share(canShareFile ? { files: [file], text } : { text });
    } catch (error) {
      if (isShareDismissed(error)) return;
      logError("ApiAcademyCheckinCodePage.share", error);
      toast("QR 이미지를 공유하지 못했어요.");
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <div className="flex flex-col items-stretch px-5 py-6">
      <span style={acaText(18, 700, AcademyPalette.text)}>{displayTitle}</span>
      <div className="h-40 shrink-0" />
      {hasCode ? (
        <>
          <div ref={qrBoxRef} className="flex justify-center">
            <QRCode value={code} size={QR_DISPLAY_SIZE_PX} level="L" />
          </div>
          <span className="mt-3 text-center" style={acaText(15, 600, AcademyPalette.text)}>
            {code}
          </span>
        </>
      ) : (
        <ApplicantEmptyMessage message="체크인 코드가 아직 없어요" className="h-44" />
      )}
      <div className="mt-6 flex justify-center gap-2.5">
        <OutlineButton label="QR 다운로드" onTap={hasCode && !isSaving ? () => void saveQr() : undefined} />
        <OutlineButton
          label="공유"
          icon={<Share size={SHARE_ICON_SIZE_PX} />}
          onTap={hasCode && !isSharing ? () => void shareQr() : undefined}
        />
      </div>
    </div>
  );
};

/** 목록 화면이 넘겨준 코드·제목(앱의 화면 인자). 둘 다 있을 때만 쓴다. */
function seminarFromState(state: unknown): AcademySeminarSummary | null {
  const checkInCode = readStateText(state, "code");
  const title = readStateText(state, "seminarTitle");
  return checkInCode !== null && title !== null ? { checkInCode, title } : null;
}

const ApiAcademyCheckinCodePage = () => {
  const { seminarId } = useSeminarRouteIds();
  const location = useLocation();
  const passed = seminarFromState(location.state);

  // 새로고침 등으로 넘겨받은 값이 없으면 설명회를 id 로 다시 읽는다.
  const summaryQuery = useQuery({
    queryKey: applicantKeys.summary(seminarId ?? 0),
    queryFn: () => fetchAcademySeminarSummary(seminarId ?? 0),
    enabled: seminarId !== null && passed === null,
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });
  const seminar = passed ?? summaryQuery.data ?? null;

  const renderContent = (): ReactNode => {
    if (seminarId === null) return <AcademyErrorRetryView message={INVALID_SEMINAR_MESSAGE} />;
    if (seminar) return <CheckinBody code={seminar.checkInCode} seminarTitle={seminar.title} />;
    if (summaryQuery.isError && !summaryQuery.isFetching) {
      return (
        <AcademyErrorRetryView
          message={apiErrorMessage(summaryQuery.error, "체크인 코드를 불러오지 못했어요.")}
          onRetry={() => void summaryQuery.refetch()}
        />
      );
    }
    return <AcademyLoadingView />;
  };

  return (
    <AcademyPageFrame>
      <AcademyPageHeader title="체크인 코드" />
      {renderContent()}
    </AcademyPageFrame>
  );
};

export default ApiAcademyCheckinCodePage;
