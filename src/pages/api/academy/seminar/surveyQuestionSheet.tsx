// 앱 seminar/widgets/academy_survey_question_sheet.dart: 설문 항목 편집 시트 (Figma: 커스텀 항목 · 주관식/객관식/파일)
import { useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import {
  ACADEMY_SEMINAR_FIELD_FILE,
  ACADEMY_SEMINAR_FIELD_SINGLE_CHOICE,
  ACADEMY_SEMINAR_FIELD_TEXT,
  ACADEMY_SEMINAR_FIELD_TYPES,
  ACADEMY_SEMINAR_FILE_FORMATS,
  type AcademySeminarFormField,
} from "@/lib/api/academySeminar";
import { cn } from "@/lib/utils";
import {
  ACADEMY_BORDERLESS_INPUT_CLASS,
  AcademyDashedButton,
  AcademyPalette,
  AcademySheetFrame,
  AcademyTextBox,
  AppColors,
  acaText,
} from "@/pages/api/academy/shared";
import { digitsOnly } from "./formModel";
import {
  SURVEY_MAX_OPTIONS,
  SURVEY_QUESTION_MAX_LENGTH,
  buildSurveyQuestion,
  canSaveSurveyQuestion,
  initialSurveyQuestionValues,
  surveyFieldTypeLabel,
  surveyFileFormatLabel,
  surveyMaxFileCountError,
  surveyQuestionHint,
  toggleSurveyFileFormat,
  withSurveyQuestionType,
  type SurveyQuestionValues,
} from "./surveyModel";

const LabeledField = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex flex-col items-stretch">
    <span className="mb-2" style={acaText(13, 500, AcademyPalette.textSub)}>
      {label}
    </span>
    {children}
  </div>
);

/** 주관식 / 객관식 / 파일 선택 줄 */
const TypeField = ({ type, onSelect }: { type: string; onSelect: (type: string) => void }) => (
  <LabeledField label="설문 타입">
    <div className="flex gap-0.5 rounded-full bg-app-gray-50 p-[3px]">
      {ACADEMY_SEMINAR_FIELD_TYPES.map((option) => {
        const isSelected = option === type;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(option)}
            className={cn(
              "flex h-9 min-w-0 flex-1 items-center justify-center rounded-full",
              isSelected && "bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06)]",
            )}
          >
            <span style={acaText(13, 600, isSelected ? AcademyPalette.text : AcademyPalette.textSub)}>
              {surveyFieldTypeLabel(option)}
            </span>
          </button>
        );
      })}
    </div>
  </LabeledField>
);

/** 앱 AppToggle (42×24 · 안쪽 여백 2) */
const RequiredRow = ({ value, onChanged }: { value: boolean; onChanged: (value: boolean) => void }) => (
  <div className="flex items-center">
    <span className="flex-1" style={acaText(13, 500, AcademyPalette.textSub)}>
      필수 항목
    </span>
    <button
      type="button"
      role="switch"
      aria-checked={value}
      aria-label="필수 항목"
      onClick={() => onChanged(!value)}
      className={cn(
        "flex h-6 w-[42px] shrink-0 items-center rounded-full p-0.5 transition-colors duration-200",
        value ? "justify-end bg-app-main" : "justify-start bg-app-gray-200",
      )}
    >
      <span className="h-5 w-5 rounded-full bg-white" />
    </button>
  </div>
);

interface OptionFieldProps {
  options: readonly string[];
  onChange: (options: readonly string[]) => void;
}

/** 객관식 선택지 입력 줄 + `옵션 추가` */
const OptionField = ({ options, onChange }: OptionFieldProps) => {
  const addOption = () => {
    if (options.length >= SURVEY_MAX_OPTIONS) {
      toast(`옵션은 최대 ${SURVEY_MAX_OPTIONS}개까지 추가할 수 있어요`);
      return;
    }
    onChange([...options, ""]);
  };

  return (
    <LabeledField label="옵션">
      <div className="flex flex-col gap-2">
        {options.map((option, index) => (
          // 선택지는 추가만 되고 순서가 바뀌지 않아 자리 번호를 key 로 쓴다.
          <div key={index} className="flex h-[46px] items-center gap-2.5 rounded-[10px] border border-app-gray-100 px-3">
            <span className="h-[18px] w-[18px] shrink-0 rounded-full border-[1.5px] border-app-gray-800" />
            <input
              type="text"
              value={option}
              onChange={(event) => onChange(options.map((item, at) => (at === index ? event.target.value : item)))}
              placeholder="선택지를 입력해주세요"
              className={ACADEMY_BORDERLESS_INPUT_CLASS}
              style={acaText(14, 400, AcademyPalette.text)}
            />
          </div>
        ))}
      </div>
      <div className="mt-2.5">
        <AcademyDashedButton
          label="옵션 추가"
          borderColor={AppColors.gray100}
          dashLength={2}
          gapLength={2}
          foreground={AcademyPalette.accent}
          onTap={addOption}
        />
      </div>
    </LabeledField>
  );
};

interface FileFormatFieldProps {
  formats: readonly string[];
  onToggle: (format: string) => void;
}

/** 허용 형식 체크 목록 (앱 SelectionCheckBox 20px) */
const FileFormatField = ({ formats, onToggle }: FileFormatFieldProps) => (
  <LabeledField label="허용 형식">
    <div className="flex flex-col">
      {ACADEMY_SEMINAR_FILE_FORMATS.map((format) => {
        const selected = formats.includes(format);
        return (
          <button
            key={format}
            type="button"
            role="checkbox"
            aria-checked={selected}
            onClick={() => onToggle(format)}
            className="flex items-center gap-2.5 py-1.5 text-left"
          >
            <span
              className={cn(
                "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-[1.5px] transition-colors",
                selected ? "border-app-main bg-app-main" : "border-app-gray-200 bg-white",
              )}
            >
              {selected && <Check size={14} color={AppColors.white} strokeWidth={3} />}
            </span>
            <span style={acaText(14, 500, AcademyPalette.text)}>{surveyFileFormatLabel(format)}</span>
          </button>
        );
      })}
    </div>
  </LabeledField>
);

const MaxFileCountField = ({ value, onChange }: { value: string; onChange: (value: string) => void }) => {
  const error = surveyMaxFileCountError(value);
  return (
    <LabeledField label="최대 파일 수 (선택)">
      <AcademyTextBox
        value={value}
        onChange={(next) => onChange(digitsOnly(next))}
        hintText="숫자로 입력해주세요"
        inputMode="numeric"
      />
      {error !== null && (
        <span className="mt-1.5" style={acaText(12, 400, AppColors.error)}>
          {error}
        </span>
      )}
    </LabeledField>
  );
};

/** 주관식의 입력 형태 표시 (고정: 텍스트) */
const InputShapeField = () => (
  <LabeledField label="입력 형태">
    <div className="flex h-[46px] items-center rounded-[10px] bg-app-gray-50 px-3.5">
      <span style={acaText(14, 500, AcademyPalette.textMuted)}>텍스트</span>
    </div>
  </LabeledField>
);

interface SheetBodyProps {
  question: AcademySeminarFormField | null;
  onSubmit: (question: AcademySeminarFormField) => void;
}

const SheetBody = ({ question, onSubmit }: SheetBodyProps) => {
  const [values, setValues] = useState<SurveyQuestionValues>(() => initialSurveyQuestionValues(question));
  const patch = (changes: Partial<SurveyQuestionValues>) => setValues((current) => ({ ...current, ...changes }));
  const canSave = canSaveSurveyQuestion(values);

  return (
    <>
      <p className="px-5 text-left" style={acaText(18, 700, AcademyPalette.text)}>
        커스텀 항목
      </p>
      <div className="mt-4 flex min-h-0 flex-1 flex-col gap-[18px] overflow-y-auto px-5 pb-4">
        <div className="flex flex-col gap-5">
          <TypeField type={values.type} onSelect={(type) => setValues((current) => withSurveyQuestionType(current, type))} />
          <RequiredRow value={values.isRequired} onChanged={(isRequired) => patch({ isRequired })} />
          <LabeledField label="질문">
            <AcademyTextBox
              value={values.title}
              onChange={(title) => patch({ title })}
              hintText={surveyQuestionHint(values.type)}
              maxLength={SURVEY_QUESTION_MAX_LENGTH}
            />
          </LabeledField>
        </div>
        <LabeledField label="보조 설명 (선택)">
          <AcademyTextBox
            value={values.description}
            onChange={(description) => patch({ description })}
            hintText="질문 하단에 들어갈 보조 설명을 입력해주세요"
          />
        </LabeledField>
        {values.type === ACADEMY_SEMINAR_FIELD_TEXT && <InputShapeField />}
        {values.type === ACADEMY_SEMINAR_FIELD_SINGLE_CHOICE && (
          <OptionField options={values.options} onChange={(options) => patch({ options })} />
        )}
        {values.type === ACADEMY_SEMINAR_FIELD_FILE && (
          <>
            <FileFormatField
              formats={values.fileFormats}
              onToggle={(format) => patch({ fileFormats: toggleSurveyFileFormat(values.fileFormats, format) })}
            />
            <MaxFileCountField value={values.maxFileCount} onChange={(maxFileCount) => patch({ maxFileCount })} />
          </>
        )}
      </div>
      <div className="px-5 pb-3">
        <button
          type="button"
          disabled={!canSave}
          onClick={() => onSubmit(buildSurveyQuestion(values, question))}
          className={cn("flex h-[52px] w-full items-center justify-center rounded-lg", canSave ? "bg-app-main" : "bg-app-gray-100")}
        >
          <span style={acaText(16, 700, canSave ? AppColors.white : AcademyPalette.textMuted)}>저장하기</span>
        </button>
      </div>
    </>
  );
};

interface SurveyQuestionSheetProps {
  open: boolean;
  /** 고칠 항목. null 이면 새 항목 */
  question: AcademySeminarFormField | null;
  /** 저장하면 편집 결과, 닫으면 null */
  onClose: (question: AcademySeminarFormField | null) => void;
}

/** 설문 항목 편집 시트. 열 때마다 입력값을 새로 채운다. */
export const SurveyQuestionSheet = ({ open, question, onClose }: SurveyQuestionSheetProps) => (
  <AcademySheetFrame open={open} onOpenChange={(next) => !next && onClose(null)} label="커스텀 항목">
    {open && <SheetBody question={question} onSubmit={onClose} />}
  </AcademySheetFrame>
);
