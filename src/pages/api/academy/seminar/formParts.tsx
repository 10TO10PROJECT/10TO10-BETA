// 앱 academy_seminar_form_page.dart 의 폼 부품: 개최 지점 행 · 날짜 필드 · 지점 선택 시트 · 사진 첨부 · 신청자 설문 행
import { useRef } from "react";
import { Check, ChevronDown, ChevronRight } from "lucide-react";
import calendarIcon from "@/assets/app/common/calendar.png";
import ApiImageAttachStrip from "@/pages/api/community/ApiImageAttachStrip";
import {
  AcademyFieldBox,
  AcademyFormSection,
  AcademyPalette,
  AcademySheetFrame,
  AcademyTintedIcon,
  AppColors,
  acaText,
} from "@/pages/api/academy/shared";
import {
  SEMINAR_IMAGE_MAX_COUNT,
  formatDotDate,
  fromDateInputValue,
  toDateInputValue,
  type SeminarDateRange,
} from "./formModel";

/** 폼 항목 제목과 내용 사이 간격 (설명회 폼 규격) */
export const SEMINAR_FORM_SECTION_GAP = 8;

interface SeminarBranchRowProps {
  label: string;
  /** 지점을 고르기 전 안내 문구인지 */
  isPlaceholder: boolean;
  /** 있으면 눌러서 지점을 고를 수 있다. */
  onTap?: () => void;
}

/** 개최 지점 행. 등록은 홈 지점에서 고르고, 수정은 표시만 한다. */
export const SeminarBranchRow = ({ label, isPlaceholder, onTap }: SeminarBranchRowProps) => (
  <AcademyFormSection title="개최 지점" gap={SEMINAR_FORM_SECTION_GAP}>
    <AcademyFieldBox borderColor={AppColors.gray100} onTap={onTap}>
      <div className="flex items-center">
        <span
          className="min-w-0 flex-1 truncate"
          style={
            isPlaceholder ? acaText(14, 400, AcademyPalette.textMuted) : acaText(14, 500, AcademyPalette.text)
          }
        >
          {label}
        </span>
        {onTap && <ChevronDown size={18} color={AcademyPalette.textMuted} />}
      </div>
    </AcademyFieldBox>
  </AcademyFormSection>
);

interface SeminarDateFieldProps {
  date: Date | null;
  range: SeminarDateRange;
  onPick: (date: Date) => void;
}

/** 설명회 일시(날짜) 필드. 누르면 브라우저 날짜 선택기를 연다(앱 showDatePicker). */
export const SeminarDateField = ({ date, range, onPick }: SeminarDateFieldProps) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const openPicker = () => {
    const input = inputRef.current;
    if (!input) return;
    try {
      input.showPicker();
    } catch {
      // showPicker 를 지원하지 않는 브라우저는 입력에 초점을 줘 기본 동작으로 연다.
      input.focus();
      input.click();
    }
  };

  return (
    <AcademyFormSection title="설명회 일시" gap={SEMINAR_FORM_SECTION_GAP}>
      <div className="relative">
        <AcademyFieldBox borderColor={AppColors.gray100} onTap={openPicker}>
          <div className="flex items-center">
            <span
              className="min-w-0 flex-1"
              style={acaText(14, 400, date === null ? AcademyPalette.textMuted : AcademyPalette.text)}
            >
              {date === null ? "날짜를 선택해주세요" : formatDotDate(date)}
            </span>
            <AcademyTintedIcon asset={calendarIcon} size={16} color={AcademyPalette.textMuted} />
          </div>
        </AcademyFieldBox>
        <input
          ref={inputRef}
          type="date"
          tabIndex={-1}
          aria-hidden
          value={date === null ? "" : toDateInputValue(date)}
          min={toDateInputValue(range.first)}
          max={toDateInputValue(range.last)}
          onChange={(event) => {
            // 선택기에서 지우기를 눌러도 고른 날짜는 그대로 둔다(앱에서 취소한 것과 같다).
            const picked = fromDateInputValue(event.target.value);
            if (picked !== null) onPick(picked);
          }}
          className="pointer-events-none absolute bottom-0 left-0 h-px w-px opacity-0"
        />
      </div>
    </AcademyFormSection>
  );
};

interface SeminarBranchPickerSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branches: readonly string[];
  selected: string;
  onSelect: (label: string) => void;
}

/** 개최 지점 선택 시트 (지점 한 줄씩 · 선택된 지점에 체크) */
export const SeminarBranchPickerSheet = ({
  open,
  onOpenChange,
  branches,
  selected,
  onSelect,
}: SeminarBranchPickerSheetProps) => (
  <AcademySheetFrame open={open} onOpenChange={onOpenChange} label="개최 지점 선택">
    <div className="overflow-y-auto">
      {branches.map((label) => (
        <button
          key={label}
          type="button"
          onClick={() => {
            onSelect(label);
            onOpenChange(false);
          }}
          className="flex min-h-14 w-full items-center px-4 text-left"
        >
          <span className="min-w-0 flex-1" style={acaText(14.5, 500, AcademyPalette.text)}>
            {label}
          </span>
          {label === selected && <Check size={20} color={AcademyPalette.accent} />}
        </button>
      ))}
    </div>
  </AcademySheetFrame>
);

interface SeminarImageSectionProps {
  images: File[];
  onChange: (images: File[]) => void;
}

/** 설명회 사진 첨부 (최대 5장, 장당 5MB 이하) */
export const SeminarImageSection = ({ images, onChange }: SeminarImageSectionProps) => (
  <AcademyFormSection title="설명회 사진 (선택)" gap={SEMINAR_FORM_SECTION_GAP}>
    <span style={acaText(12, 400, AcademyPalette.textMuted)}>
      {`최대 ${SEMINAR_IMAGE_MAX_COUNT}장 · 장당 5MB 이하 (${images.length}/${SEMINAR_IMAGE_MAX_COUNT})`}
    </span>
    <ApiImageAttachStrip files={images} maxCount={SEMINAR_IMAGE_MAX_COUNT} onChange={onChange} />
  </AcademyFormSection>
);

/** `신청자 설문` 이동 행 (높이 48 · radius 10) */
export const SeminarSurveyRow = ({ onTap }: { onTap: () => void }) => (
  <div className="px-5 pt-4">
    <button
      type="button"
      onClick={onTap}
      className="flex h-12 w-full items-center rounded-[10px] border border-app-gray-100 bg-white px-4 text-left"
    >
      <span className="flex-1" style={acaText(14, 600, AcademyPalette.text)}>
        신청자 설문
      </span>
      <ChevronRight size={20} color={AcademyPalette.textMuted} />
    </button>
  </div>
);
