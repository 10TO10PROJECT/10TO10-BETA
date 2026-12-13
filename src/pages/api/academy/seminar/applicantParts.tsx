// 신청자 관리·설문 응답·참석자 혜택·체크인 코드 화면이 함께 쓰는 부품.
// 앱 seminar/widgets/applicant_meta_line.dart · applicant_summary_row.dart · seminar_display_title.dart
import { useState } from "react";
import { useParams } from "react-router-dom";
import mainLogo from "@/assets/app/common/mainlogo.png";
import type { AcademySeminarApplication } from "@/lib/api/academySeminarApplicants";
import { childGradeFromApiValue } from "@/lib/api/users";
import { AcademyPalette, AppColors, academyKeys, acaText } from "@/pages/api/academy/shared";

/** 이 영역의 쿼리 키. */
export const applicantKeys = {
  /**
   * 설명회 목록 전체(모든 지점 키). 혜택 수가 바뀌면 무효화한다.
   * 목록 화면(`@/lib/api/academySeminar` 의 academySeminarKeys.lists)과 같은 값이어야 한다.
   */
  seminarLists: [...academyKeys.all, "seminars", "list"] as const,
  summary: (seminarId: number) => [...academyKeys.all, "seminars", "summary", seminarId] as const,
  applications: (seminarId: number) => [...academyKeys.all, "seminars", "applications", seminarId] as const,
  application: (seminarId: number, applicationId: number) =>
    [...academyKeys.all, "seminars", "application", seminarId, applicationId] as const,
  benefits: (seminarId: number) => [...academyKeys.all, "seminars", "benefits", seminarId] as const,
};

function parseRouteId(raw: string | undefined): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** 경로의 `:seminarId` · `:applicationId`. 숫자가 아니면 null. */
export function useSeminarRouteIds(): { seminarId: number | null; applicationId: number | null } {
  const params = useParams();
  return { seminarId: parseRouteId(params.seminarId), applicationId: parseRouteId(params.applicationId) };
}

/** 화면 이동 때 넘겨받은 state 에서 문자열 값을 읽는다(없거나 문자열이 아니면 null). */
export function readStateText(state: unknown, key: string): string | null {
  if (typeof state !== "object" || state === null) return null;
  const value = (state as Record<string, unknown>)[key];
  return typeof value === "string" ? value : null;
}

const TRAILING_PARENTHESES_PATTERN = /\s*\([^()]*\)\s*$/;

/**
 * 설명회 제목 끝의 괄호 표기(예: "(3/22)")를 뗀 표시용 제목.
 * 마지막 괄호 묶음 하나만 떼고, 떼고 나면 비는 제목은 그대로 둔다.
 */
export function seminarDisplayTitle(title: string): string {
  const match = TRAILING_PARENTHESES_PATTERN.exec(title);
  if (!match) return title;
  const stripped = title.slice(0, match.index).trim();
  return stripped.length === 0 ? title : stripped;
}

const twoDigits = (value: number): string => String(value).padStart(2, "0");

/** 앱 formatDotDate(shortYear: true): `26.07.01` */
function formatShortDotDate(date: Date): string {
  return [twoDigits(date.getFullYear() % 100), twoDigits(date.getMonth() + 1), twoDigits(date.getDate())].join(".");
}

/** 학년 코드의 표시 문구. 모르는 코드는 그대로 보인다. */
export function applicantGradeLabel(grade: string): string {
  return childGradeFromApiValue(grade)?.label ?? grade;
}

/** 신청자 한 줄 정보: 연락처 | 학년 | 참석 인원 | 신청일. 비어 있는 값은 뺀다. */
export function applicantMetaLine(application: AcademySeminarApplication): string {
  return [
    application.guardianPhone,
    applicantGradeLabel(application.studentGrade),
    `참석 ${application.attendeeCount}명`,
    ...(application.createdAt ? [formatShortDotDate(application.createdAt)] : []),
  ]
    .filter((part) => part.length > 0)
    .join(" | ");
}

/** 앱 EmptyMessageText: 가운데 안내 문구 (14px · 흐린 글자) */
export const ApplicantEmptyMessage = ({ message, className }: { message: string; className?: string }) => (
  <div className={`flex items-center justify-center ${className ?? ""}`}>
    <span style={acaText(14, 400, AcademyPalette.textMuted)}>{message}</span>
  </div>
);

/**
 * 신청자 아바타(44px) + "보호자 · 학생" 이름 + 한 줄 정보.
 * 신청자 목록 줄과 설문 응답 화면 상단이 같은 규격을 쓴다.
 */
export const ApplicantSummaryRow = ({ application }: { application: AcademySeminarApplication }) => {
  const [isLogoBroken, setIsLogoBroken] = useState(false);
  const { guardianName } = application;

  return (
    <div className="flex min-w-0 items-center">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-black">
        {isLogoBroken ? (
          <span style={acaText(14, 700, AppColors.white)}>{Array.from(guardianName)[0] ?? ""}</span>
        ) : (
          <img src={mainLogo} alt="" className="h-full w-full object-cover" onError={() => setIsLogoBroken(true)} />
        )}
      </div>
      <div className="ml-3 flex min-w-0 flex-1 flex-col">
        <span className="truncate" style={acaText(16, 600, AcademyPalette.text)}>
          {`${guardianName} · ${application.studentName} 학생`}
        </span>
        <span className="truncate" style={acaText(12, 400, AcademyPalette.textMuted)}>
          {applicantMetaLine(application)}
        </span>
      </div>
    </div>
  );
};
