// 방문 상담 예약 2단계: 학생 정보 입력 (앱 VisitConsultationStudentInfoPage).
import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiErrorMessage } from "@/lib/api/client";
import { createConsultation, gradeLabelToApiValue } from "@/lib/api/explore";
import { cn } from "@/lib/utils";
import { formatApiDate } from "./common";

const GRADE_OPTIONS = ["초1", "초2", "초3", "중1", "중2", "중3", "고1", "고2", "고3"] as const;
const INQUIRY_ROWS = 10;
const FIELD_LABEL_CLASS = "text-body-md font-medium text-app-gray-800";

const RequiredLabel = ({ children }: { children: string }) => (
  <p className={FIELD_LABEL_CLASS}>
    {children}
    <span className="text-app-favorite"> *</span>
  </p>
);

interface GradeDropdownProps {
  value: string | null;
  onChange: (grade: string) => void;
}

/** 학년 선택 드롭다운 (구분선 없는 일반 메뉴) */
const GradeDropdown = ({ value, onChange }: GradeDropdownProps) => {
  const [open, setOpen] = useState(false);
  const Arrow = open ? ChevronUp : ChevronDown;

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((previous) => !previous)}
        className="flex h-11 w-full items-center rounded border border-app-gray-100 bg-white px-3 text-left"
      >
        <span className={cn("flex-1 text-body-md", value === null ? "text-app-gray-300" : "text-app-gray-900")}>
          {value ?? "학년을 선택해주세요."}
        </span>
        <Arrow className="h-6 w-6 text-app-gray-300" />
      </button>
      {open && (
        <>
          <button type="button" aria-label="닫기" className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} />
          <ul className="absolute inset-x-0 top-full z-50 mt-1 max-h-[280px] overflow-y-auto rounded-lg border border-app-gray-100 bg-white shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
            {GRADE_OPTIONS.map((option) => (
              <li key={option}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(option);
                    setOpen(false);
                  }}
                  className={cn(
                    "w-full px-3.5 py-3 text-left text-body-md text-app-gray-900",
                    value === option ? "bg-app-mint/50 font-semibold" : "bg-white font-normal",
                  )}
                >
                  {option}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

interface VisitStudentInfoStepProps {
  academyId: number;
  selectedDate: Date;
  /** `14:00` */
  selectedTime: string;
  /** 예약이 접수된 뒤 */
  onSubmitted: () => void;
}

const VisitStudentInfoStep = ({ academyId, selectedDate, selectedTime, onSubmitted }: VisitStudentInfoStepProps) => {
  const [name, setName] = useState("");
  const [grade, setGrade] = useState<string | null>(null);
  const [inquiry, setInquiry] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const canSubmit = name.trim() !== "" && grade !== null && !isSubmitting;

  const submit = async () => {
    if (grade === null) return;
    setIsSubmitting(true);
    try {
      await createConsultation(academyId, {
        date: formatApiDate(selectedDate),
        time: selectedTime,
        studentName: name.trim(),
        studentGrade: gradeLabelToApiValue(grade),
        notes: inquiry.trim() === "" ? null : inquiry.trim(),
      });
      onSubmitted();
    } catch (error) {
      toast(apiErrorMessage(error, "상담 예약에 실패했어요. 다시 시도해주세요."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6">
        <h2 className="text-title-lg font-semibold text-app-text">학생 정보</h2>
        <p className="mt-2 text-body-md text-app-text">정보를 입력해주세요.</p>
        <div className="mt-5">
          <RequiredLabel>학생 이름</RequiredLabel>
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="학생 이름을 입력해주세요."
            className="mt-2 h-11 rounded px-3 text-body-md text-app-gray-900"
          />
        </div>
        <div className="mt-5">
          <RequiredLabel>학년</RequiredLabel>
          <div className="mt-2">
            <GradeDropdown value={grade} onChange={setGrade} />
          </div>
        </div>
        <div className="mt-5">
          <p className={FIELD_LABEL_CLASS}>문의사항</p>
          <Textarea
            value={inquiry}
            onChange={(event) => setInquiry(event.target.value)}
            rows={INQUIRY_ROWS}
            placeholder={"상담 시 전달하고 싶은 내용을 입력해주세요.\n(ex. 공부 태도, 학습량 등)"}
            className="mt-2 rounded px-3 py-3.5 text-body-md text-app-gray-900"
          />
        </div>
      </div>
      <ReservationBottomBar label="예약하기" disabled={!canSubmit} onClick={() => void submit()} />
    </>
  );
};

interface ReservationBottomBarProps {
  label: string;
  disabled: boolean;
  onClick: () => void;
}

/** 예약 단계 하단의 상단 구분선 + 52px 채움 버튼 바 */
export const ReservationBottomBar = ({ label, disabled, onClick }: ReservationBottomBarProps) => (
  <div className="shrink-0 border-t border-app-gray-100 bg-white px-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3">
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="h-[52px] w-full rounded-md bg-app-main text-title-md font-semibold text-white disabled:bg-app-gray-300"
    >
      {label}
    </button>
  </div>
);

export default VisitStudentInfoStep;
