// 학원 프로필 관리 > 홈 탭 (앱 _HomeTabContent · OperatingHoursInfo · core/ui/academy_profile/academy_home_sections.dart).
import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import MaskIcon from "@/components/app/community/MaskIcon";
import type { AcademyProfileOrganization, AcademySchedule } from "@/lib/api/academyProfile";
import {
  academyDayCode,
  academyDayLabels,
  academyGradeGroupsFromCodes,
  weekdayCodes,
} from "@/lib/api/academyValueLabels";
import { formatHourMinute } from "@/pages/api/academy/shared";
import { AcademyLocationMap } from "@/pages/api/explore/maps";
import callIcon from "@/assets/app/common/call.png";
import clockIcon from "@/assets/app/common/clock.png";
import linkIcon from "@/assets/app/common/link.png";
import locationIcon from "@/assets/app/common/location.png";
import studentIcon from "@/assets/app/common/ph-student.png";
import websiteIcon from "@/assets/app/common/website.png";

/** 앱 AppPalette.secondary30 */
const LINK_TEXT_CLASS = "text-[#0A84B5]";
const DAYS_PER_WEEK = 7;
const CLOSED_DAY_LABEL = "정기 휴무";

export interface OperatingSummary {
  status: string;
  endText: string;
}

/**
 * now 기준 운영 상태와 안내 문구 (앱 academyOperatingSummary).
 * 종료가 시작보다 이르거나 같으면(예: 22:00 - 02:00) 다음 날 종료로 본다.
 * 그래서 전날 밤부터 이어지는 운영시간도 새벽에 운영 중으로 본다.
 */
export function academyOperatingSummary(schedules: readonly AcademySchedule[], now: Date): OperatingSummary {
  // Date.getDay 는 일요일이 0, weekdayCodes 는 월요일부터다.
  const todayIndex = (now.getDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
  const todayCode = weekdayCodes[todayIndex];
  const yesterdayCode = weekdayCodes[(todayIndex + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK];
  const isOvernight = (schedule: AcademySchedule): boolean => schedule.endTime <= schedule.startTime;
  const time = formatHourMinute({ hour: now.getHours(), minute: now.getMinutes() });

  // 전날 시작해 자정을 넘긴 운영시간
  const carriedOver = schedules.find(
    (schedule) => schedule.dayOfWeek === yesterdayCode && isOvernight(schedule) && time < schedule.endTime,
  );
  if (carriedOver) return { status: "운영 중", endText: `${carriedOver.endTime}에 운영 종료` };

  const today = schedules
    .filter((schedule) => schedule.dayOfWeek === todayCode)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  if (today.length === 0) return { status: "휴무", endText: "오늘은 운영하지 않아요" };

  for (const schedule of today) {
    if (time < schedule.startTime) return { status: "운영 전", endText: `${schedule.startTime}에 운영 시작` };
    if (isOvernight(schedule) || time < schedule.endTime) {
      return { status: "운영 중", endText: `${schedule.endTime}에 운영 종료` };
    }
  }
  return { status: "운영 종료", endText: `${today[today.length - 1].endTime}에 운영 종료` };
}

/** 해당 요일 운영시간. 없으면 `정기 휴무`. */
function hoursOfDay(schedules: readonly AcademySchedule[], dayLabel: string): string {
  const code = academyDayCode(dayLabel);
  const hours = schedules
    .filter((schedule) => schedule.dayOfWeek === code)
    .map((schedule) => `${schedule.startTime} - ${schedule.endTime}`)
    .join(", ");
  return hours === "" ? CLOSED_DAY_LABEL : hours;
}

interface InfoRowProps {
  icon: string;
  children: ReactNode;
}

/** 앱 AcademyInfoRow: 20px 아이콘 + 본문(최대 2줄) */
const InfoRow = ({ icon, children }: InfoRowProps) => (
  <div className="flex items-start px-5 py-1">
    <MaskIcon src={icon} size={20} className="bg-app-gray-500" />
    <div className="ml-2 flex min-w-0 flex-1 items-center text-body-md">{children}</div>
  </div>
);

/** 운영 상태 요약 한 줄. 누르면 요일별 운영시간을 펼친다. */
const OperatingHoursInfo = ({ schedules }: { schedules: readonly AcademySchedule[] }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const { status, endText } = academyOperatingSummary(schedules, new Date());
  const Arrow = isExpanded ? ChevronUp : ChevronDown;

  return (
    <div className="px-5 py-1">
      <div className="flex items-center">
        <MaskIcon src={clockIcon} size={20} className="bg-app-gray-500" />
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((previous) => !previous)}
          className="ml-2 flex min-w-0 flex-1 items-center text-left"
        >
          <span className="truncate text-body-md text-app-gray-900">
            {status} · {endText}
          </span>
          <Arrow className="ml-1 h-5 w-5 shrink-0 text-app-gray-700" />
        </button>
      </div>
      {isExpanded && (
        <div className="mt-2.5 pl-7">
          {academyDayLabels.map((day) => (
            <div key={day} className="flex pb-2 text-body-md text-app-gray-900">
              <span className="w-5 shrink-0">{day}</span>
              <span className="ml-4">{hoursOfDay(schedules, day)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/** 인스타그램·블로그 이름만 나열한다(앱과 같이 누를 수 없다). */
const SocialLinksRow = ({ links }: { links: readonly string[] }) => (
  <InfoRow icon={linkIcon}>
    <span className="flex flex-wrap items-center">
      {links.map((link, index) => (
        <span key={link} className="whitespace-pre">
          {index > 0 && <span className="text-app-gray-400"> · </span>}
          <span className={LINK_TEXT_CLASS}>{link}</span>
        </span>
      ))}
    </span>
  </InfoRow>
);

const SectionTitle = ({ children }: { children: ReactNode }) => (
  <h2 className="text-title-lg font-semibold text-app-text">{children}</h2>
);

const AddressText = ({ address, arrowClassName }: { address: string; arrowClassName: string }) => (
  <>
    <span className="line-clamp-2 text-app-gray-900">{address}</span>
    <ChevronDown className={`ml-1 h-5 w-5 shrink-0 ${arrowClassName}`} />
  </>
);

const ProfileHomeTab = ({ organization }: { organization: AcademyProfileOrganization }) => {
  const address = organization.address ?? "";
  const phone = organization.phone ?? "";
  const website = organization.websiteUrl ?? "";
  const intro = organization.description ?? "";
  const targets = academyGradeGroupsFromCodes(organization.targetGrades);
  const socialLinks = [
    ...((organization.instagramUrl ?? "") === "" ? [] : ["인스타그램"]),
    ...((organization.blogUrl ?? "") === "" ? [] : ["블로그"]),
  ];
  // 좌표가 없거나 읽지 못했으면 지도를 그리지 않는다.
  const { lat, lng } = organization;
  const mapCenter = lat !== null && lng !== null ? { lat, lng } : null;

  return (
    <div className="py-4">
      {address !== "" && (
        <InfoRow icon={locationIcon}>
          <AddressText address={address} arrowClassName="text-app-gray-700" />
        </InfoRow>
      )}
      {organization.schedules.length > 0 && <OperatingHoursInfo schedules={organization.schedules} />}
      {targets.length > 0 && (
        <InfoRow icon={studentIcon}>
          <span className="line-clamp-2 text-app-gray-900">{targets.join(", ")}</span>
        </InfoRow>
      )}
      {phone !== "" && (
        <InfoRow icon={callIcon}>
          <span className="line-clamp-2 text-app-gray-900">{phone}</span>
        </InfoRow>
      )}
      {website !== "" && (
        <InfoRow icon={websiteIcon}>
          <span className={`line-clamp-2 break-all ${LINK_TEXT_CLASS}`}>{website}</span>
        </InfoRow>
      )}
      {socialLinks.length > 0 && <SocialLinksRow links={socialLinks} />}
      <div className="mb-6 mt-4 h-3 w-full bg-app-gray-50" />
      {intro !== "" && (
        <section className="mb-8 px-5">
          <SectionTitle>학원 소개</SectionTitle>
          <p className="mt-2 whitespace-pre-line text-body-md text-app-gray-700">{intro}</p>
        </section>
      )}
      {mapCenter && (
        <section className="px-5">
          <SectionTitle>위치</SectionTitle>
          <div className="mt-2">
            <AcademyLocationMap center={mapCenter} />
          </div>
          <div className="mt-3 flex items-start">
            <MaskIcon src={locationIcon} size={20} className="bg-app-gray-500" />
            <div className="ml-2 flex min-w-0 flex-1 items-center text-body-md">
              <AddressText address={address} arrowClassName="text-app-gray-800" />
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default ProfileHomeTab;
