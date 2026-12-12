// 앱 academy_survey_form_page.dart · academy_survey_question_sheet.dart 의 값 가공과 문구.
import {
  ACADEMY_SEMINAR_FIELD_FILE,
  ACADEMY_SEMINAR_FIELD_SINGLE_CHOICE,
  ACADEMY_SEMINAR_FIELD_TEXT,
  ACADEMY_SEMINAR_FIELD_TYPES,
  ACADEMY_SEMINAR_FILE_FORMATS,
  seminarFormFieldBody,
  type AcademySeminarFormField,
} from "@/lib/api/academySeminar";

/** 커스텀 항목 최대 개수 (API 제한) */
export const SURVEY_MAX_QUESTIONS = 15;
export const SURVEY_MIN_OPTIONS = 2;
export const SURVEY_MAX_OPTIONS = 10;
/** 질문 최대 글자 수 */
export const SURVEY_QUESTION_MAX_LENGTH = 100;
/** 파일 항목의 최대 파일 수 범위 */
const MIN_FILE_COUNT = 1;
const MAX_FILE_COUNT_LIMIT = 99;
/** 새 파일 항목이 처음 고른 형식 */
const DEFAULT_FILE_FORMATS: readonly string[] = ["IMAGE", "PDF"];
const DEFAULT_MAX_FILE_COUNT_TEXT = "1";

/** 화면에서 다루는 커스텀 항목. key 는 목록 정렬·그리기용으로 화면에서만 쓴다. */
export interface SurveyDraft {
  key: string;
  field: AcademySeminarFormField;
}

/** 항목 id·순서·내용을 담은 비교용 문자열 */
export function surveySignature(fields: readonly AcademySeminarFormField[]): string {
  return JSON.stringify(fields.map(seminarFormFieldBody));
}

/** 설문 항목 형식 이름. 모르는 형식은 코드 그대로 보인다. */
export function surveyFieldTypeLabel(type: string): string {
  if (type === ACADEMY_SEMINAR_FIELD_TEXT) return "주관식";
  if (type === ACADEMY_SEMINAR_FIELD_SINGLE_CHOICE) return "객관식";
  if (type === ACADEMY_SEMINAR_FIELD_FILE) return "파일";
  return type;
}

/** 파일 형식 이름 */
export function surveyFileFormatLabel(format: string): string {
  if (format === "IMAGE") return "이미지 (JPG·PNG)";
  if (format === "PDF") return "PDF 문서";
  if (format === "DOC") return "문서 (DOC)";
  return format;
}

/** 편집 시트의 입력값 */
export interface SurveyQuestionValues {
  type: string;
  isRequired: boolean;
  title: string;
  description: string;
  options: readonly string[];
  fileFormats: readonly string[];
  maxFileCount: string;
}

function padOptions(type: string, options: readonly string[]): readonly string[] {
  if (type !== ACADEMY_SEMINAR_FIELD_SINGLE_CHOICE || options.length >= SURVEY_MIN_OPTIONS) return options;
  return [...options, ...Array.from({ length: SURVEY_MIN_OPTIONS - options.length }, () => "")];
}

export function initialSurveyQuestionValues(question: AcademySeminarFormField | null): SurveyQuestionValues {
  const type =
    question !== null && ACADEMY_SEMINAR_FIELD_TYPES.includes(question.type) ? question.type : ACADEMY_SEMINAR_FIELD_TEXT;
  // 새 항목은 1개로 시작하고, 기존 항목의 값이 없으면 비워 둔다(보내지 않음).
  const maxFileCount = question === null ? DEFAULT_MAX_FILE_COUNT_TEXT : (question.maxFileCount?.toString() ?? "");
  return {
    type,
    isRequired: question?.isRequired ?? false,
    title: question?.question ?? "",
    description: question?.description ?? "",
    options: padOptions(type, question?.options ?? []),
    fileFormats:
      question === null || question.allowedFormats.length === 0 ? DEFAULT_FILE_FORMATS : question.allowedFormats,
    maxFileCount,
  };
}

/** 형식을 바꾼다. 객관식이면 선택지 칸을 최소 개수까지 채운다. */
export function withSurveyQuestionType(values: SurveyQuestionValues, type: string): SurveyQuestionValues {
  return { ...values, type, options: padOptions(type, values.options) };
}

export function toggleSurveyFileFormat(formats: readonly string[], format: string): readonly string[] {
  return formats.includes(format) ? formats.filter((item) => item !== format) : [...formats, format];
}

function filledOptions(values: SurveyQuestionValues): string[] {
  return values.options.map((option) => option.trim()).filter((option) => option.length > 0);
}

/** 입력한 최대 파일 수. 비었거나 숫자가 아니면 null(보내지 않음) */
function parseMaxFileCount(text: string): number | null {
  const trimmed = text.trim();
  return /^\d+$/.test(trimmed) ? Number.parseInt(trimmed, 10) : null;
}

/** 최대 파일 수가 비었거나 범위 안이면 null, 아니면 안내 문구 */
export function surveyMaxFileCountError(text: string): string | null {
  if (text.trim().length === 0) return null;
  const count = parseMaxFileCount(text);
  if (count === null || count < MIN_FILE_COUNT || count > MAX_FILE_COUNT_LIMIT) {
    return `${MIN_FILE_COUNT}~${MAX_FILE_COUNT_LIMIT} 사이 숫자로 입력해주세요`;
  }
  return null;
}

export function canSaveSurveyQuestion(values: SurveyQuestionValues): boolean {
  if (values.title.trim().length === 0) return false;
  if (values.type === ACADEMY_SEMINAR_FIELD_SINGLE_CHOICE) return filledOptions(values).length >= SURVEY_MIN_OPTIONS;
  if (values.type === ACADEMY_SEMINAR_FIELD_FILE) {
    return values.fileFormats.length > 0 && surveyMaxFileCountError(values.maxFileCount) === null;
  }
  return true;
}

export function surveyQuestionHint(type: string): string {
  return type === ACADEMY_SEMINAR_FIELD_FILE ? "제출할 파일을 알려주세요" : "질문을 입력해주세요";
}

/** 시트의 입력값으로 항목을 만든다. 기존 항목이면 id·순서를 유지한다. */
export function buildSurveyQuestion(
  values: SurveyQuestionValues,
  question: AcademySeminarFormField | null,
): AcademySeminarFormField {
  const isFile = values.type === ACADEMY_SEMINAR_FIELD_FILE;
  return {
    id: question?.id ?? null,
    type: values.type,
    question: values.title.trim(),
    description: values.description.trim(),
    isRequired: values.isRequired,
    options: values.type === ACADEMY_SEMINAR_FIELD_SINGLE_CHOICE ? filledOptions(values) : [],
    // 서버가 정한 순서대로 보낸다.
    allowedFormats: isFile ? ACADEMY_SEMINAR_FILE_FORMATS.filter((format) => values.fileFormats.includes(format)) : [],
    maxFileCount: isFile ? parseMaxFileCount(values.maxFileCount) : null,
    displayOrder: question?.displayOrder ?? 0,
  };
}
