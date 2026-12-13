// 학원 프로필 관리 화면 (앱 academy_profile_page.dart).
// 학부모 학원 상세 레이아웃(배너·과목·이름·태그·탭)을 따르고, `canEdit` 이 false(TEACHER)면 하단 수정·추가 버튼을 숨긴다.
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AppHeader from "@/components/app/AppHeader";
import AppTag from "@/components/app/AppTag";
import type { AcademyProfile, AcademyProfileOrganization } from "@/lib/api/academyProfile";
import { academySubjectLabel } from "@/lib/api/academyValueLabels";
import { apiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { AcademyAsync, AcademyErrorRetryView } from "@/pages/api/academy/shared";
import { NetworkImage } from "@/pages/api/explore/common";
import ProfileHomeTab from "./ProfileHomeTab";
import { ProfileCoursesTab, ProfileNewsTab } from "./ProfileListTabs";
import { academyProfilePaths, useAcademyProfileQuery } from "./profileQueries";
import ProfileTeachersTab from "./ProfileTeachersTab";

/** 폼에서 돌아왔을 때 보던 탭이 유지되도록 `?tab=teachers` 처럼 주소에 둔다. */
const TAB_PARAM = "tab";
const PROFILE_TABS = [
  { value: "home", label: "홈" },
  { value: "news", label: "소식" },
  { value: "teachers", label: "강사진" },
  { value: "courses", label: "개설 강좌" },
] as const;
type ProfileTab = (typeof PROFILE_TABS)[number]["value"];

const toProfileTab = (value: string | null): ProfileTab =>
  PROFILE_TABS.find((tab) => tab.value === value)?.value ?? "home";

/** 앱 AcademyProfileHeader: 9:4 배너 · 과목 라벨 · 학원명 · 태그. 배너 편집 API 가 없어 편집 아이콘은 두지 않는다. */
const ProfileHeader = ({ organization }: { organization: AcademyProfileOrganization }) => {
  const subjects = organization.subjects.map(academySubjectLabel).join(" · ");
  return (
    <div className="shrink-0">
      <div className="aspect-[9/4] w-full overflow-hidden bg-app-gray-100">
        <NetworkImage url={organization.bannerUrl ?? null} placeholder={null} />
      </div>
      <div className="px-5 py-3">
        {subjects !== "" && <p className="mb-2 text-body-sm font-medium text-app-gray-600">{subjects}</p>}
        <p className="text-title-lg font-semibold text-app-text">{organization.name}</p>
        <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1">
          {organization.tags.map((tag, index) => (
            <AppTag key={`${index}-${tag}`} className="text-body-sm font-normal text-app-gray-800">
              {tag}
            </AppTag>
          ))}
        </div>
      </div>
    </div>
  );
};

interface ProfileTabBarProps {
  value: ProfileTab;
  onChange: (tab: ProfileTab) => void;
}

/** 앱 AcademyProfileTabBar (홈 · 소식 · 강사진 · 개설 강좌) */
const ProfileTabBar = ({ value, onChange }: ProfileTabBarProps) => (
  <div role="tablist" className="flex shrink-0 border-b border-app-gray-100">
    {PROFILE_TABS.map((tab) => (
      <button
        key={tab.value}
        type="button"
        role="tab"
        aria-selected={tab.value === value}
        onClick={() => onChange(tab.value)}
        className={cn(
          "-mb-px h-12 flex-1 border-b-[1.5px] text-body-md text-app-gray-900",
          tab.value === value ? "border-app-gray-900" : "border-transparent",
        )}
      >
        {tab.label}
      </button>
    ))}
  </div>
);

interface BottomAction {
  label: string;
  path: string;
}

/** 탭마다 다른 하단 버튼. 강사진 탭은 순서 편집 중에 숨긴다. */
function bottomActionFor(tab: ProfileTab, isReorderingTeachers: boolean): BottomAction | null {
  if (tab === "home") return { label: "정보 수정하기", path: academyProfilePaths.edit };
  if (tab === "news") return { label: "글 작성하기", path: academyProfilePaths.newsWrite };
  if (tab === "teachers") {
    return isReorderingTeachers ? null : { label: "강사 추가하기", path: academyProfilePaths.teacherNew };
  }
  return { label: "강좌 추가하기", path: academyProfilePaths.courseNew };
}

const ProfileBody = ({ profile }: { profile: AcademyProfile }) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = toProfileTab(searchParams.get(TAB_PARAM));
  /** 강사진 탭 순서 편집 중이면 true. 편집 중에는 강사 추가 버튼을 숨긴다. */
  const [isReorderingTeachers, setIsReorderingTeachers] = useState(false);
  const { organization, canEdit } = profile;

  const selectTab = (next: ProfileTab) => {
    // 다른 탭으로 가면 강사진 탭 상태가 사라지므로 편집 모드도 끝낸다.
    if (next !== "teachers") setIsReorderingTeachers(false);
    setSearchParams(next === "home" ? {} : { [TAB_PARAM]: next }, { replace: true });
  };
  const bottomAction = canEdit ? bottomActionFor(tab, isReorderingTeachers) : null;

  return (
    <>
      <ProfileHeader organization={organization} />
      <ProfileTabBar value={tab} onChange={selectTab} />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {tab === "home" && <ProfileHomeTab organization={organization} />}
        {tab === "news" && <ProfileNewsTab academyName={organization.name} />}
        {tab === "teachers" && (
          <ProfileTeachersTab canEdit={canEdit} onReorderingChanged={setIsReorderingTeachers} />
        )}
        {tab === "courses" && <ProfileCoursesTab canEdit={canEdit} />}
      </div>
      {bottomAction && (
        <div className="shrink-0 border-t border-app-gray-100 bg-white px-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3">
          <button
            type="button"
            onClick={() => navigate(bottomAction.path)}
            className="h-12 w-full rounded-lg border border-app-green2 bg-app-mint text-title-md font-medium text-app-gray-700"
          >
            {bottomAction.label}
          </button>
        </div>
      )}
    </>
  );
};

const ApiAcademyProfilePage = () => {
  const profileQuery = useAcademyProfileQuery();

  return (
    <div className="min-h-screen bg-app-shell">
      <div className="mx-auto flex h-dvh max-w-lg flex-col bg-white">
        <AppHeader title="학원 프로필 관리" divider={false} className="shrink-0 [&_h1]:font-medium" />
        <AcademyAsync
          query={profileQuery}
          error={(error) => (
            <AcademyErrorRetryView
              message={apiErrorMessage(error, "학원 정보를 불러오지 못했어요.")}
              onRetry={() => void profileQuery.refetch()}
            />
          )}
        >
          {(profile) => <ProfileBody profile={profile} />}
        </AcademyAsync>
      </div>
    </div>
  );
};

export default ApiAcademyProfilePage;
