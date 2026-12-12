// 앱 seminar/academy_survey_answer_page.dart 의 응답 표시 부품 (_AnswerSection · _AnswerBlock · _PlainValue · _AnswerValue · _FileCard)
import { Children, useState, type ReactNode } from "react";
import { Link2 } from "lucide-react";
import { toast } from "sonner";
import {
  ACADEMY_SEMINAR_FIELD_FILE,
  ACADEMY_SEMINAR_FIELD_SINGLE_CHOICE,
  type AcademySeminarAnswer,
} from "@/lib/api/academySeminarApplicants";
import { logError } from "@/lib/errorLogger";
import { AcademyPalette, acaText, letterSpacingFor } from "@/pages/api/academy/shared";

/** 응답 묶음: 흰 배경 · 안쪽 20px · 항목 사이 20px */
export const AnswerSection = ({ children }: { children: ReactNode }) => (
  <div className="flex w-full flex-col items-stretch gap-5 bg-white p-5">{Children.toArray(children)}</div>
);

export const AnswerBlock = ({ question, children }: { question: string; children: ReactNode }) => (
  <div className="flex flex-col items-start">
    <span className="mb-1" style={acaText(14, 500, AcademyPalette.textMuted)}>
      {question}
    </span>
    {children}
  </div>
);

/** 한 줄 응답. 비어 있으면 `응답 없음`을 흐리게 보인다. */
export const PlainValue = ({ value }: { value: string | null }) => {
  const text = value?.trim() ?? "";
  if (text.length === 0) {
    return <span style={acaText(16, 500, AcademyPalette.textMuted)}>응답 없음</span>;
  }
  return (
    <span className="whitespace-pre-wrap break-words" style={acaText(16, 500, AcademyPalette.text, { height: 1.45 })}>
      {text}
    </span>
  );
};

const IMAGE_EXTENSIONS: readonly string[] = ["JPG", "JPEG", "PNG", "GIF", "WEBP", "HEIC"];
const UNKNOWN_EXTENSION = "FILE";
const BADGE_EXTENSION_MAX_LENGTH = 4;
const BADGE_FONT_SIZE_PX = 8;
/** 앱 AppPalette.red80 / red40 */
const BADGE_BACKGROUND = "#FFEFEF";
const BADGE_FOREGROUND = "#D12525";

function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/** URL 경로의 비어 있지 않은 마지막 조각(디코딩됨). 없으면 URL 그대로 */
function fileNameOf(url: string): string {
  try {
    const segments = new URL(url, window.location.origin).pathname.split("/").filter((segment) => segment.length > 0);
    return segments.length === 0 ? url : decodeSegment(segments[segments.length - 1]);
  } catch {
    return url;
  }
}

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  if (dot < 0 || dot === name.length - 1) return UNKNOWN_EXTENSION;
  return name.slice(dot + 1).toUpperCase();
}

const ExtensionBadge = ({ extension }: { extension: string }) => (
  <span
    className="flex h-8 w-7 shrink-0 items-center justify-center rounded"
    style={{
      backgroundColor: BADGE_BACKGROUND,
      color: BADGE_FOREGROUND,
      fontSize: BADGE_FONT_SIZE_PX,
      fontWeight: 800,
      letterSpacing: letterSpacingFor(BADGE_FONT_SIZE_PX),
    }}
  >
    {extension.slice(0, BADGE_EXTENSION_MAX_LENGTH)}
  </span>
);

/** 첨부 파일 한 개. 이미지는 썸네일을 보이고, 누르면 파일 링크를 복사한다. */
const FileCard = ({ url }: { url: string }) => {
  const [isImageBroken, setIsImageBroken] = useState(false);
  const name = fileNameOf(url);
  const extension = extensionOf(name);
  const isImage = IMAGE_EXTENSIONS.includes(extension);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast("파일 링크를 복사했어요");
    } catch (error) {
      // 앱에는 없는 경우: 브라우저가 클립보드 쓰기를 막았을 때
      logError("ApiAcademySurveyAnswerPage.copyLink", error);
      toast("파일 링크를 복사하지 못했어요.");
    }
  };

  return (
    <button
      type="button"
      onClick={() => void copyLink()}
      className="box-border flex w-full items-center rounded-[10px] border border-app-gray-100 bg-white px-3.5 py-2.5 text-left"
    >
      {isImage && !isImageBroken ? (
        <img
          src={url}
          alt=""
          className="h-12 w-12 shrink-0 rounded-md object-cover"
          onError={() => setIsImageBroken(true)}
        />
      ) : (
        <ExtensionBadge extension={extension} />
      )}
      <span className="mx-2.5 min-w-0 flex-1 truncate" style={acaText(14, 500, AcademyPalette.text)}>
        {name}
      </span>
      <Link2 size={22} className="shrink-0 text-app-gray-800" />
    </button>
  );
};

/** 항목 형식에 맞는 응답 값. 모르는 형식은 글자 응답을 보인다. */
export const AnswerValue = ({ answer }: { answer: AcademySeminarAnswer }) => {
  if (answer.type === ACADEMY_SEMINAR_FIELD_SINGLE_CHOICE) return <PlainValue value={answer.selectedOption} />;
  if (answer.type !== ACADEMY_SEMINAR_FIELD_FILE) {
    return <PlainValue value={answer.textValue ?? answer.selectedOption} />;
  }
  if (answer.fileUrls.length === 0) return <PlainValue value={null} />;
  return (
    <div className="flex w-full flex-col items-stretch gap-2">
      {answer.fileUrls.map((url, index) => (
        <FileCard key={`${index}-${url}`} url={url} />
      ))}
    </div>
  );
};
