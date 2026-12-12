import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { apiErrorMessage } from "@/lib/api/client";
import {
  REPORT_DETAILS_MAX_LENGTH,
  REPORT_REASONS,
  submitReport,
  type ReportReason,
  type ReportResult,
  type ReportTarget,
} from "@/lib/api/report";
import { logError } from "@/lib/errorLogger";
import { cn } from "@/lib/utils";
import { SelectionCheckBox } from "./parts";

const SELECTED_CHECK_CLASS = "border-app-primary-dark bg-app-primary-dark";

interface ReportFormProps {
  target: ReportTarget;
  onReported: (result: ReportResult) => void;
}

const RadioDot = ({ selected }: { selected: boolean }) => (
  <span
    aria-hidden
    className={cn(
      "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-[1.5px]",
      selected ? "border-app-primary-dark" : "border-app-gray-300",
    )}
  >
    {selected && <span className="h-2 w-2 rounded-full bg-app-primary-dark" />}
  </span>
);

/** 신고 사유 · 상세 내용 · 차단 여부를 받아 신고한다. */
const ReportForm = ({ target, onReported }: ReportFormProps) => {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [blockAuthor, setBlockAuthor] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submit = async () => {
    if (reason === null || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      onReported(await submitReport(target, { reason, details, blockAuthor }));
    } catch (error) {
      logError("community.report", error);
      // 시트 위에서는 토스트가 가려질 수 있어 버튼 위에 문구로 보여 준다.
      setErrorMessage(apiErrorMessage(error, "신고하지 못했어요. 잠시 후 다시 시도해 주세요."));
      setIsSubmitting(false);
    }
  };

  return (
    <div className="overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-4">
      <DrawerTitle className="text-title-lg font-semibold text-app-gray-900">신고하기</DrawerTitle>
      <DrawerDescription className="sr-only">신고 사유와 차단 여부를 선택해 주세요.</DrawerDescription>
      <p className="mt-4 text-body-md text-app-gray-700">신고 사유</p>
      <div role="radiogroup" className="mt-1">
        {REPORT_REASONS.map((item) => (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={reason === item.value}
            onClick={() => setReason(item.value)}
            className="flex w-full items-center gap-2.5 py-2 pl-2.5 text-left text-body-md text-app-gray-900"
          >
            <RadioDot selected={reason === item.value} />
            {item.label}
          </button>
        ))}
      </div>
      <textarea
        value={details}
        onChange={(event) => setDetails(event.target.value)}
        rows={3}
        maxLength={REPORT_DETAILS_MAX_LENGTH}
        placeholder="상세 내용을 입력해 주세요 (선택)"
        className="mt-1 w-full resize-none rounded-lg border border-app-gray-300 px-3.5 py-3 text-body-md text-app-gray-900 outline-none placeholder:text-app-gray-400"
      />
      <p className="mt-4 text-body-md text-app-gray-700">차단 여부</p>
      <button
        type="button"
        role="checkbox"
        aria-checked={blockAuthor}
        onClick={() => setBlockAuthor((value) => !value)}
        className="mt-2 flex items-center gap-2.5 px-1.5 py-1 text-body-md text-app-gray-900"
      >
        <SelectionCheckBox selected={blockAuthor} size={18} selectedClassName={SELECTED_CHECK_CLASS} />
        이 사용자의 글을 더 이상 보지 않기
      </button>
      {errorMessage && <p className="mt-5 text-body-sm text-app-error">{errorMessage}</p>}
      <button
        type="button"
        disabled={reason === null || isSubmitting}
        onClick={submit}
        className={cn(
          "flex h-12 w-full items-center justify-center rounded-[10px] bg-app-primary-dark text-title-md font-semibold text-white disabled:bg-app-gray-400",
          errorMessage ? "mt-2" : "mt-5",
        )}
      >
        {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : "신고하기"}
      </button>
    </div>
  );
};

interface ReportSheetProps {
  /** null 이면 닫혀 있다. */
  target: ReportTarget | null;
  onClose: () => void;
  /** 신고가 접수되면 불린다. 시트는 호출하는 쪽에서 닫는다. */
  onReported: (target: ReportTarget, result: ReportResult) => void;
}

/** 신고 바텀시트 */
const ReportSheet = ({ target, onClose, onReported }: ReportSheetProps) => (
  <Drawer open={target !== null} onOpenChange={(open) => !open && onClose()} shouldScaleBackground={false}>
    <DrawerContent className="mx-auto max-h-[90dvh] max-w-lg">
      {target && <ReportForm target={target} onReported={(result) => onReported(target, result)} />}
    </DrawerContent>
  </Drawer>
);

export default ReportSheet;
