// 학원 상세 화면 (앱 academy_detail_page.dart). 탭: 홈 · 소식 · 강사진 · 개설강좌,
// 하단 고정 채팅 상담 / 방문 상담 버튼.
import { useQuery } from "@tanstack/react-query";
import { GraduationCap } from "lucide-react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import AppHeader from "@/components/app/AppHeader";
import AppTag from "@/components/app/AppTag";
import { apiErrorMessage } from "@/lib/api/client";
import { exploreKeys, getAcademyProfile, type AcademyProfile } from "@/lib/api/explore";
import { cn } from "@/lib/utils";
import AcademyHomeTab from "./AcademyHomeTab";
import { AcademyCoursesTab, AcademyNewsTab, AcademyTeachersTab } from "./AcademyListTabs";
import { APP_QUERY_OPTIONS, ErrorRetryView, LoadingView, NetworkImage, orNull } from "./common";
import { chatConsultationPath, parseRouteId, readAcademyRouteState, visitReservationPath } from "./routes";
import brandLogo from "@/assets/app/common/mainlogo.png";

/** 처음 열 탭은 `?tab=news` 처럼 정한다 (앱 initialTabIndex). */
const TAB_PARAM = "tab";
const DETAIL_TABS = [
  { value: "home", label: "홈" },
  { value: "news", label: "소식" },
  { value: "teachers", label: "강사진" },
  { value: "courses", label: "개설강좌" },
] as const;
type DetailTab = (typeof DETAIL_TABS)[number]["value"];

const toDetailTab = (value: string | null): DetailTab =>
  DETAIL_TABS.find((tab) => tab.value === value)?.value ?? "home";

interface ProfileHeaderProps {
  bannerUrl: string | null;
  subjects: string | null;
  name: string;
  tags: string[];
  badgeLabel: string | null;
  badgeExplanation: string | null;
}

/** 375:176 배너 · 과목 라벨 · 학원명 · 배지와 태그 */
const ProfileHeader = ({ bannerUrl, subjects, name, tags, badgeLabel, badgeExplanation }: ProfileHeaderProps) => (
  <div className="shrink-0">
    <div className="flex aspect-[375/176] w-full items-center justify-center overflow-hidden bg-app-gray-100">
      <NetworkImage url={bannerUrl} placeholder={<GraduationCap className="h-12 w-12 text-app-gray-400" />} />
    </div>
    <div className="px-5 py-3">
      {subjects && <p className="mb-2 text-body-sm font-medium text-app-gray-600">{subjects}</p>}
      <p className="text-title-lg font-semibold text-app-text">{name}</p>
      <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1">
        {badgeLabel && (
          <span
            title={badgeExplanation ?? undefined}
            className="inline-flex h-5 items-center gap-[3px] rounded border border-app-green2 bg-app-mint px-1 text-body-md text-app-gray-800"
          >
            <img src={brandLogo} alt="" className="h-3 w-3" />
            {badgeLabel}
          </span>
        )}
        {tags.map((tag) => (
          <AppTag key={tag} className="text-body-sm font-normal text-app-gray-800">
            {tag}
          </AppTag>
        ))}
      </div>
    </div>
  </div>
);

interface DetailTabBarProps {
  value: DetailTab;
  onChange: (tab: DetailTab) => void;
}

const DetailTabBar = ({ value, onChange }: DetailTabBarProps) => (
  <div role="tablist" className="flex shrink-0 border-b border-app-gray-100">
    {DETAIL_TABS.map((tab) => (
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

interface ConsultButtonProps {
  label: string;
  enabled: boolean;
  /** 방문 상담은 민트 바탕, 채팅 상담은 회색 바탕이다. */
  mint: boolean;
  onClick: () => void;
}

const ConsultButton = ({ label, enabled, mint, onClick }: ConsultButtonProps) => (
  <button
    type="button"
    disabled={!enabled}
    onClick={onClick}
    className={cn(
      "flex-1 rounded-lg border py-3.5 text-title-md font-medium",
      mint ? "border-app-green2 bg-app-mint" : "border-app-gray-200 bg-app-gray-50",
      enabled ? "text-app-gray-700" : "text-app-gray-400 opacity-60",
    )}
  >
    {label}
  </button>
);

/** 상담 버튼 중 막힌 것이 있을 때 그 이유 */
function consultationNotice(profile: AcademyProfile | undefined): string {
  if (!profile) return "상담 가능 여부를 확인하고 있어요.";
  if (!profile.directlyJoined) return "직접 가입 전 학원은 앱 상담을 이용할 수 없어요.";
  return "현재 제공하지 않는 앱 상담은 선택할 수 없어요.";
}

const InvalidAcademy = () => (
  <div className="min-h-screen bg-app-shell">
    <div className="mx-auto min-h-screen max-w-lg bg-white">
      <AppHeader title="" />
      <ErrorRetryView message="학원 정보를 불러오지 못했어요." />
    </div>
  </div>
);

const AcademyDetail = ({ academyId }: { academyId: number }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = toDetailTab(searchParams.get(TAB_PARAM));
  // 프로필을 받기 전에는 목록에서 넘겨받은 값을 보여 준다.
  const passed = readAcademyRouteState(location.state);

  const profileQuery = useQuery({
    queryKey: exploreKeys.profile(academyId),
    queryFn: () => getAcademyProfile(academyId),
    ...APP_QUERY_OPTIONS,
  });
  const profile = profileQuery.data;
  const academyName = orNull(profile?.name) ?? passed.academyName;
  const chatEnabled = profile?.ctaChatEnabled ?? false;
  const visitEnabled = profile?.ctaConsultationEnabled ?? false;

  const selectTab = (next: DetailTab) =>
    setSearchParams(next === "home" ? {} : { [TAB_PARAM]: next }, { replace: true, state: location.state });

  return (
    <div className="min-h-screen bg-app-shell">
      <div className="mx-auto flex h-dvh max-w-lg flex-col bg-white">
        <AppHeader title={academyName} className="shrink-0 [&_h1]:font-medium" />
        <ProfileHeader
          bannerUrl={orNull(profile?.bannerUrl) ?? orNull(profile?.logoUrl)}
          subjects={orNull(profile?.subjectLabel) ?? orNull(passed.subject)}
          name={academyName}
          tags={profile && profile.tags.length > 0 ? profile.tags : passed.tags}
          badgeLabel={profile?.badgeLabel ?? null}
          badgeExplanation={profile?.badgeExplanation ?? null}
        />
        <DetailTabBar value={tab} onChange={selectTab} />
        <div className="min-h-0 flex-1 overflow-y-auto">
          {tab === "home" && profileQuery.isPending && <LoadingView />}
          {tab === "home" && profileQuery.isError && (
            <ErrorRetryView
              message={apiErrorMessage(profileQuery.error, "학원 정보를 불러오지 못했어요.")}
              onRetry={() => void profileQuery.refetch()}
            />
          )}
          {tab === "home" && profile && <AcademyHomeTab profile={profile} fallbackAddress={passed.address} />}
          {tab === "news" && <AcademyNewsTab academyId={academyId} academyName={academyName} />}
          {tab === "teachers" && <AcademyTeachersTab academyId={academyId} />}
          {tab === "courses" && <AcademyCoursesTab academyId={academyId} academyName={academyName} />}
        </div>
        <div className="shrink-0 border-t border-app-gray-100 px-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3">
          <div className="flex gap-2">
            <ConsultButton
              label="채팅 상담"
              enabled={chatEnabled}
              mint={false}
              onClick={() => navigate(chatConsultationPath(academyId), { state: { academyName } })}
            />
            <ConsultButton
              label="방문 상담"
              enabled={visitEnabled}
              mint
              onClick={() =>
                navigate(visitReservationPath(academyId), { state: { academyName, announceSubmit: true } })
              }
            />
          </div>
          {(!chatEnabled || !visitEnabled) && (
            <p className="mt-1.5 text-center text-caption-ss font-medium text-app-gray-600">
              {consultationNotice(profile)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

const ApiAcademyDetailPage = () => {
  const academyId = parseRouteId(useParams().id);
  return academyId === null ? <InvalidAcademy /> : <AcademyDetail key={academyId} academyId={academyId} />;
};

export default ApiAcademyDetailPage;
