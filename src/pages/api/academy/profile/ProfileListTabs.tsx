// 학원 프로필 관리 > 소식 · 개설 강좌 탭 (앱 _NewsTabContent · _CourseTabContent).
import { useNavigate } from "react-router-dom";
import type { AcademySchedule } from "@/lib/api/academyProfile";
import {
  academyCourseStatusLabel,
  academyCourseTargetLabel,
  academyDayLabel,
  academyDayLabels,
  academyTuitionFeeLabel,
} from "@/lib/api/academyValueLabels";
import { formatTimeAgo } from "@/lib/researchFeed/format";
import { AcademyCourseCard, AcademyNewsListItem, ProfileTabList } from "./profileParts";
import { academyProfilePaths, useAcademyCoursesQuery, useAcademyProfilePostsQuery } from "./profileQueries";

/** 학원 소식 목록. 누르면 소식 상세로 간다. */
export const ProfileNewsTab = ({ academyName }: { academyName: string }) => {
  const navigate = useNavigate();
  const query = useAcademyProfilePostsQuery();

  return (
    <ProfileTabList query={query} errorMessage="소식을 불러오지 못했어요." emptyMessage="아직 작성한 소식이 없어요">
      {(posts) => (
        <ul className="divide-y divide-app-gray-100 pb-4">
          {posts.map((post) => {
            // 좋아요·댓글 수는 응답에 둘 다 있을 때만 보여 준다.
            const hasCounts = post.likeCount !== null && post.commentCount !== null;
            return (
              <li key={post.id}>
                <AcademyNewsListItem
                  badge={post.isPinned ? "고정" : null}
                  title={post.title}
                  body={post.content}
                  meta={[academyName, formatTimeAgo(post.createdAt)].filter((part) => part !== "").join("  |  ")}
                  likeCount={hasCounts ? post.likeCount : null}
                  commentCount={post.commentCount ?? 0}
                  isLiked={post.isLiked ?? false}
                  onTap={() => navigate(academyProfilePaths.newsDetail(post.id))}
                />
              </li>
            );
          })}
        </ul>
      )}
    </ProfileTabList>
  );
};

/** 요일 순서(월~일, 알 수 없는 요일은 뒤)·시작 시간 순으로 정렬한 사본 */
function sortedByDay(schedules: readonly AcademySchedule[]): AcademySchedule[] {
  const dayIndex = (schedule: AcademySchedule): number => {
    const index = academyDayLabels.indexOf(academyDayLabel(schedule.dayOfWeek));
    return index < 0 ? academyDayLabels.length : index;
  };
  return [...schedules].sort((a, b) => dayIndex(a) - dayIndex(b) || a.startTime.localeCompare(b.startTime));
}

function courseScheduleText(schedules: readonly AcademySchedule[]): string {
  return sortedByDay(schedules)
    .map((schedule) => `${academyDayLabel(schedule.dayOfWeek)} ${schedule.startTime} - ${schedule.endTime}`)
    .join(" | ");
}

/** 강좌 목록. 편집 권한이 있으면 카드를 눌러 수정 화면을 연다. */
export const ProfileCoursesTab = ({ canEdit }: { canEdit: boolean }) => {
  const navigate = useNavigate();
  const query = useAcademyCoursesQuery();

  return (
    <ProfileTabList query={query} errorMessage="강좌 목록을 불러오지 못했어요." emptyMessage="등록된 강좌가 없어요">
      {(courses) => (
        <ul className="space-y-4 p-5">
          {courses.map((course) => (
            <li key={course.id}>
              <AcademyCourseCard
                status={academyCourseStatusLabel(course.status)}
                tags={course.tags}
                title={course.name}
                target={course.gradeTargets.map(academyCourseTargetLabel).join(", ")}
                schedule={courseScheduleText(course.schedules)}
                price={course.tuitionFee === null ? null : academyTuitionFeeLabel(course.tuitionFee)}
                onTap={canEdit ? () => navigate(academyProfilePaths.courseEdit(course.id)) : undefined}
              />
            </li>
          ))}
        </ul>
      )}
    </ProfileTabList>
  );
};
