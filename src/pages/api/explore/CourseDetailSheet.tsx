// 강좌 카드를 눌렀을 때 뜨는 상세 시트 (앱 _CourseDetailBottomSheet).
import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, FileText, GraduationCap, Loader2, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import MaskIcon from "@/components/app/community/MaskIcon";
import { apiErrorMessage } from "@/lib/api/client";
import {
  courseRegisteredLabel,
  exploreKeys,
  getCourseDetail,
  registerCourse,
  type AcademyCourse,
  type CourseDetail,
} from "@/lib/api/explore";
import { getParentChildren, type ParentChild } from "@/lib/api/timetable";
import { APP_QUERY_OPTIONS, BottomSheet, ErrorRetryView, LoadingView } from "./common";
import { visitReservationPath } from "./routes";
import clockIcon from "@/assets/app/common/clock.png";

const PARENT_CHILDREN_KEY = ["parent", "children"] as const;
const SHEET_HEIGHT_CLASS = "h-[84vh]";
const BOTTOM_BUTTON_CLASS =
  "flex h-12 flex-1 items-center justify-center rounded-lg border border-app-green2 bg-app-mint text-title-md font-medium text-app-gray-700 disabled:opacity-50";

/** `350,000원`. 값이 없으면 `-`. */
export function formatTuitionFee(fee: number | null): string {
  return fee === null ? "-" : `${fee.toLocaleString("ko-KR")}원`;
}

/**
 * 자녀가 둘 이상이면 같은 강좌도 자녀별로 신청할 수 있다. 강좌의 신청 여부는
 * 자녀 중 한 명이라도 신청했는지라서, 이때는 신청 버튼을 막지 않는다.
 */
export function useCanRegisterAgain(): boolean {
  const children = useQuery({ queryKey: PARENT_CHILDREN_KEY, queryFn: getParentChildren, ...APP_QUERY_OPTIONS });
  return (children.data?.length ?? 0) > 1;
}

const SummaryTile = ({ label, value }: { label: string; value: string }) => (
  <div className="flex-1 rounded-lg bg-app-gray-50 p-3">
    <p className="text-body-sm text-app-gray-700">{label}</p>
    <p className="mt-2 text-body-md font-medium text-app-text">{value}</p>
  </div>
);

interface DetailSectionProps {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}

const DetailSection = ({ icon, label, children }: DetailSectionProps) => (
  <section className="pt-5">
    <div className="flex items-center text-body-md text-app-gray-600">
      <span className="flex w-4 justify-center">{icon}</span>
      <span className="ml-1">{label}</span>
    </div>
    <div className="mt-2 whitespace-pre-line text-body-md text-app-gray-900">{children}</div>
  </section>
);

const SECTION_ICON_CLASS = "h-4 w-4 text-app-gray-400";

const DetailBody = ({ detail }: { detail: CourseDetail }) => (
  <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-2">
    <div className="flex gap-3">
      {detail.subjectLabel && <SummaryTile label="과목" value={detail.subjectLabel} />}
      <SummaryTile label="수강료" value={`${formatTuitionFee(detail.tuitionFee)}/월`} />
    </div>
    {detail.gradeLabels.length > 0 && (
      <DetailSection icon={<GraduationCap className={SECTION_ICON_CLASS} />} label="대상 학년">
        {detail.gradeLabels.join(", ")}
      </DetailSection>
    )}
    {detail.scheduleText && (
      <DetailSection icon={<MaskIcon src={clockIcon} size={16} className="bg-app-gray-400" />} label="수업 일정">
        {detail.scheduleText}
      </DetailSection>
    )}
    {detail.description && (
      <DetailSection icon={<FileText className={SECTION_ICON_CLASS} />} label="강좌 소개">
        {detail.description}
      </DetailSection>
    )}
    {detail.curricula.length > 0 && (
      <DetailSection icon={<BookOpen className={SECTION_ICON_CLASS} />} label="커리큘럼">
        {detail.curricula.map((item, index) => (
          <div key={`${index}-${item.title}`} className="mb-3">
            <p className="font-medium">{item.title}</p>
            {item.description && <p className="mt-1 text-body-sm text-app-gray-700">{item.description}</p>}
          </div>
        ))}
      </DetailSection>
    )}
  </div>
);

interface ChildPickerProps {
  /** 고를 수 있는 자녀. null 이면 닫혀 있다. */
  options: ParentChild[] | null;
  onPick: (child: ParentChild) => void;
  onClose: () => void;
}

/** 수강할 자녀를 고르는 시트 */
const ChildPicker = ({ options, onPick, onClose }: ChildPickerProps) => (
  <BottomSheet open={options !== null} onClose={onClose} title="수강할 학생 선택" className="px-5 pb-2 pt-5">
    <p className="text-title-lg font-semibold text-app-gray-900">수강할 학생을 선택해주세요</p>
    <ul className="mt-2 max-h-[50vh] overflow-y-auto">
      {(options ?? []).map((child) => (
        <li key={child.id}>
          <button type="button" onClick={() => onPick(child)} className="flex h-14 w-full items-center justify-between">
            <span className="text-title-md font-medium text-app-gray-900">{child.displayName}</span>
            {child.gradeLabel && <span className="text-body-md text-app-gray-500">{child.gradeLabel}</span>}
          </button>
        </li>
      ))}
    </ul>
  </BottomSheet>
);

interface CourseDetailSheetProps {
  /** 목록에서 누른 강좌. 상세를 받기 전까지 이름·신청 상태를 보여 준다. */
  course: AcademyCourse;
  academyId: number;
  academyName: string;
  onClose: () => void;
}

const CourseDetailSheet = ({ course, academyId, academyName, onClose }: CourseDetailSheetProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const canRegisterAgain = useCanRegisterAgain();
  const detailQuery = useQuery({
    queryKey: exploreKeys.course(course.id),
    queryFn: () => getCourseDetail(course.id),
    ...APP_QUERY_OPTIONS,
  });
  const detail = detailQuery.data;
  const [isRegistering, setIsRegistering] = useState(false);
  const [pickerChildren, setPickerChildren] = useState<ParentChild[] | null>(null);

  const isRegistered = (detail?.isRegistered ?? course.isRegistered) && !canRegisterAgain;
  const registeredLabel = courseRegisteredLabel(detail ? detail.enrollmentStatus : course.enrollmentStatus);

  const submit = async (childId: number | null) => {
    setIsRegistering(true);
    try {
      await registerCourse(course.id, childId);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: exploreKeys.courses(academyId) }),
        queryClient.invalidateQueries({ queryKey: exploreKeys.course(course.id) }),
      ]);
      onClose();
      toast("수강을 신청했어요. 학원이 승인하면 MY CLASS에 추가돼요.");
    } catch (error) {
      toast(apiErrorMessage(error, "강좌 등록에 실패했어요. 다시 시도해주세요."));
    } finally {
      setIsRegistering(false);
    }
  };

  /** 자녀가 둘 이상이면 수강할 자녀를 고른다. 하나뿐이면 그 자녀, 없으면 자녀 미지정. */
  const startRegister = async () => {
    if (isRegistered || isRegistering) return;
    setIsRegistering(true);
    try {
      const children = await queryClient.fetchQuery({ queryKey: PARENT_CHILDREN_KEY, queryFn: getParentChildren });
      if (children.length > 1) {
        setPickerChildren(children);
        setIsRegistering(false);
        return;
      }
      await submit(children[0]?.id ?? null);
    } catch (error) {
      toast(apiErrorMessage(error, "강좌 등록에 실패했어요. 다시 시도해주세요."));
      setIsRegistering(false);
    }
  };

  const openVisitReservation = () => {
    onClose();
    navigate(visitReservationPath(academyId), { state: { academyName } });
  };

  return (
    <BottomSheet open onClose={onClose} title="강좌 상세" className={SHEET_HEIGHT_CLASS}>
      <div className="flex shrink-0 items-center px-5 pb-3 pt-5">
        <p className="min-w-0 flex-1 text-title-lg font-semibold text-app-text">{detail?.name ?? course.name}</p>
        <button type="button" aria-label="닫기" onClick={onClose} className="shrink-0 text-app-gray-600">
          <X className="h-5 w-5" />
        </button>
      </div>
      {detailQuery.isPending && <LoadingView className="flex-1" />}
      {detailQuery.isError && (
        <div className="flex-1">
          <ErrorRetryView message={apiErrorMessage(detailQuery.error, "강좌 정보를 불러오지 못했어요.")} />
        </div>
      )}
      {detail && (
        <>
          <DetailBody detail={detail} />
          <div className="flex shrink-0 gap-2 px-5 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-5">
            <button
              type="button"
              disabled={isRegistered || isRegistering}
              onClick={() => void startRegister()}
              className={BOTTOM_BUTTON_CLASS}
            >
              {isRegistering ? (
                <Loader2 className="h-5 w-5 animate-spin text-app-green2" />
              ) : isRegistered ? (
                registeredLabel
              ) : (
                "MY CLASS 등록"
              )}
            </button>
            <button type="button" onClick={openVisitReservation} className={BOTTOM_BUTTON_CLASS}>
              방문 상담 예약
            </button>
          </div>
        </>
      )}
      <ChildPicker
        options={pickerChildren}
        onClose={() => setPickerChildren(null)}
        onPick={(child) => {
          setPickerChildren(null);
          void submit(child.id);
        }}
      />
    </BottomSheet>
  );
};

export default CourseDetailSheet;
