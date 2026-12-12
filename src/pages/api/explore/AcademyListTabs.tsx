// 학원 상세 > 소식 · 강사진 · 개설강좌 탭 (앱 _NewsTabContent, _FacultyTabContent, _CourseTabContent).
import { useState, type ReactNode } from "react";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { User } from "lucide-react";
import AppTag from "@/components/app/AppTag";
import MaskIcon from "@/components/app/community/MaskIcon";
import { apiErrorMessage } from "@/lib/api/client";
import {
  courseRegisteredLabel,
  exploreKeys,
  getAcademyCourses,
  getAcademyNews,
  getAcademyTeachers,
  type AcademyCourse,
  type AcademyNewsItem,
  type AcademyTeacher,
} from "@/lib/api/explore";
import { formatTimeAgo } from "@/lib/researchFeed/format";
import { APP_QUERY_OPTIONS, EmptyMessageText, ErrorRetryView, LoadingView, NetworkImage } from "./common";
import CourseDetailSheet, { formatTuitionFee, useCanRegisterAgain } from "./CourseDetailSheet";
import clockIcon from "@/assets/app/common/clock.png";

const SMALL_TAG_CLASS = "px-2 py-[3px] text-caption-ss";

interface TabListProps<T> {
  query: UseQueryResult<T[]>;
  errorMessage: string;
  emptyMessage: string;
  children: (items: T[]) => ReactNode;
}

/** 탭 목록의 로딩 · 오류 안내 · 빈 안내 공통 처리 */
const TabList = <T,>({ query, errorMessage, emptyMessage, children }: TabListProps<T>) => {
  if (query.isPending) return <LoadingView />;
  if (query.isError) return <ErrorRetryView message={apiErrorMessage(query.error, errorMessage)} />;
  if (query.data.length === 0) return <EmptyMessageText>{emptyMessage}</EmptyMessageText>;
  return <>{children(query.data)}</>;
};

interface AcademyTabProps {
  academyId: number;
  academyName: string;
}

const NewsItem = ({ item, academyName }: { item: AcademyNewsItem; academyName: string }) => {
  const timeAgo = formatTimeAgo(item.createdAt);
  return (
    <li className="px-5 py-4">
      <AppTag className={`${SMALL_TAG_CLASS} text-app-gray-700`}>소식</AppTag>
      <p className="mt-2 line-clamp-2 text-title-md font-semibold text-app-gray-900">{item.title}</p>
      {item.content && <p className="mt-1.5 line-clamp-2 text-body-md text-app-gray-600">{item.content}</p>}
      <p className="mt-2.5 truncate whitespace-pre text-body-sm text-app-gray-500">
        {timeAgo === "" ? academyName : `${academyName}  |  ${timeAgo}`}
      </p>
    </li>
  );
};

export const AcademyNewsTab = ({ academyId, academyName }: AcademyTabProps) => {
  const query = useQuery({
    queryKey: exploreKeys.news(academyId),
    queryFn: () => getAcademyNews(academyId),
    ...APP_QUERY_OPTIONS,
  });
  return (
    <TabList query={query} errorMessage="소식을 불러오지 못했어요." emptyMessage="등록된 소식이 없습니다.">
      {(items) => (
        <ul className="divide-y divide-app-gray-100 pb-4">
          {items.map((item) => (
            <NewsItem key={item.id} item={item} academyName={academyName} />
          ))}
        </ul>
      )}
    </TabList>
  );
};

const TeacherItem = ({ teacher }: { teacher: AcademyTeacher }) => (
  <li className="flex items-start px-5 py-4">
    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-app-gray-200 bg-app-gray-100">
      <NetworkImage url={teacher.profileImageUrl} placeholder={<User className="h-7 w-7 text-app-gray-400" />} />
    </div>
    <div className="ml-4 min-w-0 flex-1">
      <div className="flex items-center">
        <span className="min-w-0 text-title-md font-medium text-app-gray-900">{teacher.name}</span>
        {teacher.roleLabel && (
          <AppTag className="ml-2 shrink-0 bg-app-gray-100 text-caption-ss font-medium text-app-gray-800">
            {teacher.roleLabel}
          </AppTag>
        )}
      </div>
      {teacher.bio && <p className="mt-2 whitespace-pre-line text-body-md text-app-gray-800">{teacher.bio}</p>}
      {teacher.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1 text-body-md text-app-gray-800">
          {teacher.tags.map((tag) => (
            <span key={tag}>• {tag}</span>
          ))}
        </div>
      )}
    </div>
  </li>
);

export const AcademyTeachersTab = ({ academyId }: { academyId: number }) => {
  const query = useQuery({
    queryKey: exploreKeys.teachers(academyId),
    queryFn: () => getAcademyTeachers(academyId),
    ...APP_QUERY_OPTIONS,
  });
  return (
    <TabList query={query} errorMessage="강사진을 불러오지 못했어요." emptyMessage="등록된 강사진이 없습니다.">
      {(teachers) => (
        <ul className="divide-y divide-app-gray-100">
          {teachers.map((teacher) => (
            <TeacherItem key={teacher.id} teacher={teacher} />
          ))}
        </ul>
      )}
    </TabList>
  );
};

interface CourseCardProps {
  course: AcademyCourse;
  /** 이미 신청해 더 신청할 수 없는 강좌인지 */
  blocked: boolean;
  onOpen: () => void;
}

/** 개설 강좌 카드: 상태·과목 칩 · 강좌명 · 일정 줄 · 월 수강료 + 등록 버튼 */
const CourseCard = ({ course, blocked, onOpen }: CourseCardProps) => {
  const registeredLabel = courseRegisteredLabel(course.enrollmentStatus);
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter") onOpen();
      }}
      className="cursor-pointer rounded-lg border border-app-gray-100 bg-white p-4"
    >
      <div className="flex flex-wrap gap-2">
        <AppTag className={`${SMALL_TAG_CLASS} bg-[#AEEAFF] text-app-gray-800`}>
          {course.isRegistered ? registeredLabel : "모집 중"}
        </AppTag>
        {course.subjectLabel && (
          <AppTag className={`${SMALL_TAG_CLASS} text-app-gray-800`}>{course.subjectLabel}</AppTag>
        )}
      </div>
      <p className="mt-1 text-title-md font-medium text-app-text">{course.name}</p>
      {course.scheduleText && (
        <div className="mt-1 flex items-center">
          <MaskIcon src={clockIcon} size={16} className="bg-app-gray-500" />
          <span className="ml-1 min-w-0 flex-1 text-body-sm text-app-gray-700">{course.scheduleText}</span>
        </div>
      )}
      <div className="mt-3 flex items-center justify-between border-t border-app-gray-100 pt-3">
        <span className="flex items-baseline">
          <span className="text-title-lg font-semibold text-app-gray-800">{formatTuitionFee(course.tuitionFee)}</span>
          <span className="ml-1 text-body-sm text-app-gray-600">/월</span>
        </span>
        {/* 등록은 상세 시트의 'MY CLASS 등록'에서 강좌 정보를 확인한 뒤 한다. */}
        <button
          type="button"
          disabled={blocked}
          onClick={(event) => {
            event.stopPropagation();
            onOpen();
          }}
          className="h-7 rounded-lg border border-app-gray-800 px-3.5 text-body-md font-medium text-app-gray-800 disabled:border-app-gray-200 disabled:opacity-50"
        >
          {blocked ? registeredLabel : "등록하기"}
        </button>
      </div>
    </div>
  );
};

export const AcademyCoursesTab = ({ academyId, academyName }: AcademyTabProps) => {
  const query = useQuery({
    queryKey: exploreKeys.courses(academyId),
    queryFn: () => getAcademyCourses(academyId),
    ...APP_QUERY_OPTIONS,
  });
  const canRegisterAgain = useCanRegisterAgain();
  const [openCourse, setOpenCourse] = useState<AcademyCourse | null>(null);

  return (
    <>
      <TabList query={query} errorMessage="강좌를 불러오지 못했어요." emptyMessage="등록된 강좌가 없습니다.">
        {(courses) => (
          <ul className="space-y-4 p-5">
            {courses.map((course) => (
              <li key={course.id}>
                <CourseCard
                  course={course}
                  blocked={course.isRegistered && !canRegisterAgain}
                  onOpen={() => setOpenCourse(course)}
                />
              </li>
            ))}
          </ul>
        )}
      </TabList>
      {openCourse && (
        <CourseDetailSheet
          course={openCourse}
          academyId={academyId}
          academyName={academyName}
          onClose={() => setOpenCourse(null)}
        />
      )}
    </>
  );
};
