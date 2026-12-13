// 학원 상세 > 홈 탭: 학원 정보 행 + 학원 소개 + 위치 (앱 _HomeTabContent, academy_home_sections.dart).
// API 가 주는 값만 보여 주고, 값이 없는 행·섹션은 숨긴다.
import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import MaskIcon from "@/components/app/community/MaskIcon";
import {
  WEEKDAY_CODES,
  academyTargetLabel,
  scheduleDayLabel,
  type AcademyOperatingSchedule,
  type AcademyProfile,
} from "@/lib/api/explore";
import { logError } from "@/lib/errorLogger";
import { EmptyMessageText, orNull } from "./common";
import { AcademyLocationMap } from "./maps";
import locationIcon from "@/assets/app/common/location.png";
import studentIcon from "@/assets/app/common/ph-student.png";
import callIcon from "@/assets/app/common/call.png";
import websiteIcon from "@/assets/app/common/website.png";
import linkIcon from "@/assets/app/common/link.png";
import clockIcon from "@/assets/app/common/clock.png";

const LINK_COLOR_CLASS = "text-[#008cba]";
const COPIED_TOAST_MS = 1000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const HTTPS_PORT = "443";
const NAVER_CAFE_HOST = "cafe.naver.com";

/** 앱 validatedPublicUri: https 공개 주소만 연다. 아니면 null. */
function validatedPublicUrl(value: string): URL | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  const unsafe =
    url.protocol !== "https:" ||
    host === "" ||
    url.username !== "" ||
    url.password !== "" ||
    (url.port !== "" && url.port !== HTTPS_PORT) ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.includes(":") ||
    /^\d+(\.\d+)*$/.test(host);
  return unsafe ? null : url;
}

function openAcademyLink(value: string): void {
  const url = validatedPublicUrl(value);
  if (!url) {
    toast("확인할 수 없는 외부 주소예요.");
    return;
  }
  // noopener 로 열면 성공해도 null 이 와서 팝업 차단 여부는 알 수 없다(앱의 '열지 못했어요' 안내는 생략).
  window.open(url.toString(), "_blank", "noopener,noreferrer");
}

interface InfoRowProps {
  icon: string;
  children: ReactNode;
}

/** 20px 아이콘 + 본문 한 줄 */
const InfoRow = ({ icon, children }: InfoRowProps) => (
  <div className="flex items-start px-5 py-1">
    <MaskIcon src={icon} size={20} className="bg-app-gray-500" />
    <div className="ml-2 flex min-w-0 flex-1 items-center text-body-md">{children}</div>
  </div>
);

const AddressText = ({ address }: { address: string }) => (
  <>
    <span className="line-clamp-2 text-app-gray-900">{address}</span>
    <ChevronDown className="ml-1 h-5 w-5 shrink-0 text-app-gray-700" />
  </>
);

/** 전화번호 첫 줄만 보여 주고 옆의 `복사`로 클립보드에 담는다. */
const CopyablePhone = ({ phone }: { phone: string }) => {
  const displayText = phone.split("\n")[0];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(displayText);
      toast("복사되었습니다", { duration: COPIED_TOAST_MS });
    } catch (error) {
      logError("AcademyHomeTab.copy", error);
      toast("복사하지 못했어요.");
    }
  };
  return (
    <>
      <span className="truncate text-app-gray-900">{displayText}</span>
      <button type="button" onClick={() => void copy()} className="ml-1 shrink-0 text-[#0A84B5]">
        복사
      </button>
    </>
  );
};

interface SocialLinksProps {
  blogUrl: string | null;
  instagramUrl: string | null;
}

function blogLabel(blogUrl: string): string {
  try {
    return new URL(blogUrl).hostname === NAVER_CAFE_HOST ? "네이버 카페" : "블로그";
  } catch {
    return "블로그";
  }
}

const SocialLinks = ({ blogUrl, instagramUrl }: SocialLinksProps) => (
  <InfoRow icon={linkIcon}>
    <span className="flex flex-wrap gap-x-2">
      {instagramUrl && (
        <button type="button" onClick={() => openAcademyLink(instagramUrl)} className={LINK_COLOR_CLASS}>
          인스타그램
        </button>
      )}
      {instagramUrl && blogUrl && <span className="text-app-gray-300">·</span>}
      {blogUrl && (
        <button type="button" onClick={() => openAcademyLink(blogUrl)} className={LINK_COLOR_CLASS}>
          {blogLabel(blogUrl)}
        </button>
      )}
    </span>
  </InfoRow>
);

/** 한국 시각 기준 오늘 요일 코드와 `HH:mm` */
function koreanNow(): { day: string; clock: string } {
  const kst = new Date(Date.now() + KST_OFFSET_MS);
  const mondayFirstIndex = (kst.getUTCDay() + 6) % 7;
  const clock = `${String(kst.getUTCHours()).padStart(2, "0")}:${String(kst.getUTCMinutes()).padStart(2, "0")}`;
  return { day: WEEKDAY_CODES[mondayFirstIndex], clock };
}

function hoursSummary(schedules: AcademyOperatingSchedule[]): string {
  const { day, clock } = koreanNow();
  const today = schedules.filter((schedule) => schedule.dayOfWeek === day);
  const open = today.find((schedule) => schedule.startTime <= clock && schedule.endTime > clock);
  if (open) return `운영 중 · ${open.endTime}에 운영 종료`;
  if (today.length > 0) {
    return `오늘 운영 시간 ${today.map((schedule) => `${schedule.startTime}~${schedule.endTime}`).join(", ")}`;
  }
  return "운영 시간 확인";
}

/** 운영 시간 요약. 누르면 요일별 시간이 펼쳐진다. */
const AcademyHours = ({ schedules }: { schedules: AcademyOperatingSchedule[] }) => {
  const [expanded, setExpanded] = useState(false);
  const Arrow = expanded ? ChevronUp : ChevronDown;
  return (
    <div>
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((previous) => !previous)}
        className="flex w-full items-center px-5 py-1 text-left"
      >
        <MaskIcon src={clockIcon} size={20} className="bg-app-gray-500" />
        <span className="ml-2 min-w-0 flex-1 text-body-md text-app-text">{hoursSummary(schedules)}</span>
        <Arrow className="h-5 w-5 shrink-0 text-app-gray-700" />
      </button>
      {expanded &&
        schedules.map((schedule) => (
          <p
            key={`${schedule.dayOfWeek}-${schedule.startTime}-${schedule.endTime}`}
            className="py-0.5 pl-12 pr-5 text-body-sm text-app-text"
          >
            {scheduleDayLabel(schedule)} {schedule.startTime}~{schedule.endTime}
          </p>
        ))}
    </div>
  );
};

const SectionTitle = ({ children }: { children: ReactNode }) => (
  <h2 className="text-title-lg font-semibold text-app-text">{children}</h2>
);

interface AcademyHomeTabProps {
  profile: AcademyProfile;
  /** 목록에서 넘겨받은 주소 (프로필에 주소가 없을 때) */
  fallbackAddress: string;
}

const AcademyHomeTab = ({ profile, fallbackAddress }: AcademyHomeTabProps) => {
  const address = orNull(profile.address) ?? orNull(fallbackAddress);
  const phone = orNull(profile.phone);
  const intro = orNull(profile.description);
  const websiteUrl = orNull(profile.websiteUrl);
  const blogUrl = orNull(profile.blogUrl);
  const instagramUrl = orNull(profile.instagramUrl);
  const mapCenter = profile.lat !== null && profile.lng !== null ? { lat: profile.lat, lng: profile.lng } : null;

  const hasInfoRows =
    address !== null ||
    phone !== null ||
    profile.schedules.length > 0 ||
    profile.targetGrades.length > 0 ||
    profile.websiteUrl !== null ||
    profile.blogUrl !== null ||
    profile.instagramUrl !== null;
  const showLocation = mapCenter !== null && address !== null;
  const hasDetails = intro !== null || showLocation;

  if (!hasInfoRows && !hasDetails) return <EmptyMessageText>등록된 학원 정보가 없어요.</EmptyMessageText>;

  return (
    <div className="py-4">
      {address && (
        <InfoRow icon={locationIcon}>
          <AddressText address={address} />
        </InfoRow>
      )}
      {profile.schedules.length > 0 && <AcademyHours schedules={profile.schedules} />}
      {profile.targetGrades.length > 0 && (
        <InfoRow icon={studentIcon}>
          <span className="line-clamp-2 text-app-gray-900">{academyTargetLabel(profile.targetGrades)}</span>
        </InfoRow>
      )}
      {phone && (
        <InfoRow icon={callIcon}>
          <CopyablePhone phone={phone} />
        </InfoRow>
      )}
      {websiteUrl && (
        <InfoRow icon={websiteIcon}>
          <button
            type="button"
            onClick={() => openAcademyLink(websiteUrl)}
            className={`line-clamp-2 break-all text-left ${LINK_COLOR_CLASS}`}
          >
            {websiteUrl}
          </button>
        </InfoRow>
      )}
      {(blogUrl || instagramUrl) && <SocialLinks blogUrl={blogUrl} instagramUrl={instagramUrl} />}
      {hasInfoRows && hasDetails && <div className="mb-6 mt-4 h-3 w-full bg-app-gray-50" />}
      {intro && (
        <section className="mb-8 px-5">
          <SectionTitle>학원 소개</SectionTitle>
          <p className="mt-2 whitespace-pre-line text-body-md text-app-gray-700">{intro}</p>
        </section>
      )}
      {showLocation && (
        <section className="px-5">
          <SectionTitle>위치</SectionTitle>
          <div className="mt-2">
            <AcademyLocationMap center={mapCenter} />
          </div>
          <div className="mt-3 flex items-start">
            <MaskIcon src={locationIcon} size={20} className="bg-app-gray-500" />
            <div className="ml-2 flex min-w-0 flex-1 items-center text-body-md">
              <AddressText address={address} />
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default AcademyHomeTab;
