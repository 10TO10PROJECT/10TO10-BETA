// 앱 features/academy/presentation/my/academy_enrollment_page.dart:
// 학부모 수강 신청 관리 (승인 대기 / 승인 / 거절 탭). 승인하면 학부모 MY CLASS 와 시간표에 수업이 나타난다.
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ACADEMY_ENROLLMENT_STATUSES,
  academyEnrollmentChildLabel,
  academyEnrollmentStatusLabel,
  approveAcademyEnrollment,
  fetchAcademyEnrollments,
  isAcademyEnrollmentPending,
  rejectAcademyEnrollment,
  type AcademyEnrollment,
  type AcademyEnrollmentStatus,
} from "@/lib/api/academyMy";
import { apiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { MySubPage } from "@/pages/api/my/parts";
import {
  ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  AcademyAsync,
  AcademyErrorRetryView,
  AcademyPalette,
  AcademyStatusPill,
  AppColors,
  acaText,
  useAcademyOverlays,
  useRunListAction,
} from "../shared";
import { AcademyEmptyMessage, academyMyKeys, formatPhoneDisplay } from "./parts";

const YELLOW = "#F4BE37";
const CORAL_80 = "#FFF0EC";

const STATUS_BADGE_COLORS: Readonly<Record<AcademyEnrollmentStatus, { background: string; foreground: string }>> = {
  PENDING: { background: AcademyPalette.waitingBadgeBg, foreground: YELLOW },
  APPROVED: { background: AppColors.mint, foreground: AppColors.green2 },
  REJECTED: { background: AppColors.gray50, foreground: AppColors.gray500 },
};

const twoDigits = (value: number): string => String(value).padStart(2, "0");

/** `2026.07.01` (앱 formatDotDate). 읽을 수 없으면 null. */
function formatDotDate(value: string | null): string | null {
  if (value === null) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return `${String(date.getFullYear()).padStart(4, "0")}.${twoDigits(date.getMonth() + 1)}.${twoDigits(date.getDate())}`;
}

interface StatusTabsProps {
  value: AcademyEnrollmentStatus;
  onChange: (status: AcademyEnrollmentStatus) => void;
}

/** 앱 UnderlineTabBar(선택 안 된 탭 gray600 · 밑줄 3px · 구분선 gray100) */
const StatusTabs = ({ value, onChange }: StatusTabsProps) => (
  <div role="tablist" className="sticky top-14 z-30 flex border-b border-app-gray-100 bg-white">
    {ACADEMY_ENROLLMENT_STATUSES.map((status) => {
      const selected = status.apiValue === value;
      return (
        <button
          key={status.apiValue}
          type="button"
          role="tab"
          aria-selected={selected}
          onClick={() => onChange(status.apiValue)}
          className={cn(
            "-mb-px h-12 flex-1 border-b-[3px] text-title-md",
            selected ? "border-app-gray-900 font-semibold text-app-gray-900" : "border-transparent font-medium text-app-gray-600",
          )}
        >
          {status.label}
        </button>
      );
    })}
  </div>
);

interface CardButtonProps {
  label: string;
  background: string;
  disabled: boolean;
  onTap: () => void;
}

/** 비활성이면 반투명으로 보인다. */
const CardButton = ({ label, background, disabled, onTap }: CardButtonProps) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onTap}
    className="h-10 flex-1 rounded border border-app-gray-300 disabled:opacity-50"
    style={{ backgroundColor: background, ...acaText(13.5, 600, AppColors.gray800) }}
  >
    {label}
  </button>
);

interface EnrollmentCardProps {
  enrollment: AcademyEnrollment;
  isProcessing: boolean;
  onApprove: () => void;
  onReject: () => void;
}

const EnrollmentCard = ({ enrollment, isProcessing, onApprove, onReject }: EnrollmentCardProps) => {
  const { status } = enrollment;
  const badge = status === null ? null : STATUS_BADGE_COLORS[status];
  const createdDate = formatDotDate(enrollment.createdAt);
  const phone = enrollment.parentPhone;
  const childLine = [academyEnrollmentChildLabel(enrollment), enrollment.childGradeLabel]
    .filter((part): part is string => part !== null)
    .join(" · ");
  const parentLine = [`보호자 ${enrollment.parentName}`, ...(phone ? [formatPhoneDisplay(phone)] : [])].join(" · ");

  return (
    <div className="flex w-full flex-col items-start rounded-xl border border-app-gray-100 bg-white p-4">
      <div className="flex w-full items-center justify-between">
        {status !== null && badge !== null ? (
          <AcademyStatusPill
            label={academyEnrollmentStatusLabel(status)}
            background={badge.background}
            textStyle={acaText(11, 600, badge.foreground)}
          />
        ) : (
          <span />
        )}
        {createdDate !== null && <span style={acaText(12, 400, AcademyPalette.textSub)}>{`${createdDate} 신청`}</span>}
      </div>
      <p className="mt-2.5" style={acaText(15, 700, AcademyPalette.text)}>
        {enrollment.courseName}
      </p>
      <p className="mt-1" style={acaText(13, 500, AcademyPalette.text)}>
        {childLine}
      </p>
      <p className="mt-0.5" style={acaText(13, 400, AcademyPalette.textSub)}>
        {parentLine}
      </p>
      {isAcademyEnrollmentPending(enrollment) && (
        <div className="mt-3.5 flex w-full gap-2">
          <CardButton label="승인" background={AppColors.mint} disabled={isProcessing} onTap={onApprove} />
          <CardButton label="거절" background={CORAL_80} disabled={isProcessing} onTap={onReject} />
        </div>
      )}
    </div>
  );
};

/** 승인·거절 요청과 처리 중인 신청 id */
function useEnrollmentActions(status: AcademyEnrollmentStatus, confirmReject: () => Promise<boolean>) {
  const queryClient = useQueryClient();
  const runListAction = useRunListAction();
  const [processingIds, setProcessingIds] = useState<ReadonlySet<number>>(new Set());

  const process = async (enrollment: AcademyEnrollment, approve: boolean) => {
    if (processingIds.has(enrollment.id)) return;
    setProcessingIds((ids) => new Set([...ids, enrollment.id]));
    await runListAction({
      listQueryKey: academyMyKeys.enrollments(status),
      request: () => (approve ? approveAcademyEnrollment(enrollment.id) : rejectAcademyEnrollment(enrollment.id)),
      successMessage: approve ? "수강 신청을 승인했어요" : "수강 신청을 거절했어요",
    });
    // 처리된 신청은 승인·거절 탭으로 옮겨 가므로 그 탭도 다시 불러온다.
    void queryClient.invalidateQueries({ queryKey: academyMyKeys.enrollments(approve ? "APPROVED" : "REJECTED") });
    setProcessingIds((ids) => new Set([...ids].filter((id) => id !== enrollment.id)));
  };

  const approve = (enrollment: AcademyEnrollment) => process(enrollment, true);
  const reject = async (enrollment: AcademyEnrollment) => {
    if (await confirmReject()) await process(enrollment, false);
  };

  return { processingIds, approve, reject };
}

interface EnrollmentListProps {
  status: AcademyEnrollmentStatus;
  confirmReject: () => Promise<boolean>;
}

const EnrollmentList = ({ status, confirmReject }: EnrollmentListProps) => {
  const query = useQuery({
    queryKey: academyMyKeys.enrollments(status),
    queryFn: () => fetchAcademyEnrollments(status),
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });
  const actions = useEnrollmentActions(status, confirmReject);

  return (
    <AcademyAsync
      query={query}
      error={(error) => (
        <AcademyErrorRetryView
          message={apiErrorMessage(error, "수강 신청을 불러오지 못했어요.")}
          onRetry={() => void query.refetch()}
        />
      )}
    >
      {({ items, total }) => {
        if (items.length === 0) {
          return <AcademyEmptyMessage message={`${academyEnrollmentStatusLabel(status)} 신청이 없어요.`} />;
        }
        // 서버가 한 번에 100건까지 주므로 더 있으면 끝에 안내를 붙인다.
        const hasMore = (total ?? 0) > items.length;
        return (
          <ul className="flex flex-col gap-3 px-5 pb-6 pt-5">
            {items.map((item) => (
              <li key={item.id}>
                <EnrollmentCard
                  enrollment={item}
                  isProcessing={actions.processingIds.has(item.id)}
                  onApprove={() => void actions.approve(item)}
                  onReject={() => void actions.reject(item)}
                />
              </li>
            ))}
            {hasMore && (
              <li className="text-center" style={acaText(12, 400, AcademyPalette.textSub)}>
                {`최근 ${items.length}건만 보여요. (전체 ${total}건)`}
              </li>
            )}
          </ul>
        );
      }}
    </AcademyAsync>
  );
};

const ApiAcademyEnrollmentPage = () => {
  const [status, setStatus] = useState<AcademyEnrollmentStatus>("PENDING");
  const { overlays, showAcademyDeleteConfirm } = useAcademyOverlays();

  const confirmReject = () =>
    showAcademyDeleteConfirm({
      title: "수강 신청을 거절할까요?",
      message: "거절한 신청은 되돌릴 수 없어요.",
      confirmLabel: "거절",
    });

  return (
    <MySubPage title="수강 신청 관리">
      <StatusTabs value={status} onChange={setStatus} />
      {/* 탭마다 처리 중 상태를 따로 갖도록 key 로 나눈다(앱 TabBarView 의 탭별 State). */}
      <EnrollmentList key={status} status={status} confirmReject={confirmReject} />
      {overlays}
    </MySubPage>
  );
};

export default ApiAcademyEnrollmentPage;
