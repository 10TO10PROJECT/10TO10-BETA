// 정보 수정하기 화면의 값 계산 (앱 academy_profile_edit_page.dart 의 _BasicFields · 저장·검증 로직).
import type { AcademyProfileOrganization, AcademySchedule, UpdateBasicRequest } from "@/lib/api/academyProfile";
import {
  academyDayCode,
  academyDayLabels,
  academyGradeCodesPreserving,
  academyGradeGroups,
  academyGradeGroupsFromCodes,
} from "@/lib/api/academyValueLabels";
import { groupAcademyDayTimeRows, isKnownAcademyDay, type AcademyDayTimeRow } from "@/pages/api/academy/shared";

export const FEATURE_PRESETS: readonly string[] = [
  "고등영어",
  "중등영어",
  "초등영어",
  "성인영어",
  "내신영어",
  "수능영어",
  "영어회화",
];
export const MAX_FEATURES = 3;

/** 빈 운영시간 한 줄 */
export const emptyBusinessHour = (): AcademyDayTimeRow => ({ days: new Set(), startTime: "00:00", endTime: "00:00" });

/** `PATCH /profile/basic` 으로 저장하는 값 묶음. 바뀐 필드를 고를 때 비교한다. */
export interface BasicFields {
  tags: string[];
  address: string;
  schedules: AcademySchedule[];
  /** 수강 대상 학년 코드 (불러온 코드를 보존한 결과) */
  targetGrades: string[];
  phone: string;
  websiteUrl: string;
  instagramUrl: string;
  blogUrl: string;
}

export interface ProfileEditState {
  featureOptions: readonly string[];
  selectedFeatures: ReadonlySet<string>;
  selectedTargets: ReadonlySet<string>;
  businessHours: readonly AcademyDayTimeRow[];
  address: string;
  addressDetail: string;
  phone: string;
  website: string;
  instagram: string;
  blog: string;
  intro: string;
  isChatEnabled: boolean;
  isConsultationEnabled: boolean;
}

const scheduleKey = (schedule: AcademySchedule): string =>
  `${schedule.dayOfWeek} ${schedule.startTime} ${schedule.endTime}`;

function isSameSet(a: readonly string[], b: readonly string[]): boolean {
  const left = new Set(a);
  const right = new Set(b);
  return left.size === right.size && [...left].every((value) => right.has(value));
}

export function initialProfileEditState(organization: AcademyProfileOrganization): ProfileEditState {
  const rows = groupAcademyDayTimeRows(organization.schedules.filter((s) => isKnownAcademyDay(s.dayOfWeek)));
  return {
    featureOptions: [...FEATURE_PRESETS, ...organization.tags.filter((tag) => !FEATURE_PRESETS.includes(tag))],
    selectedFeatures: new Set(organization.tags),
    selectedTargets: new Set(academyGradeGroupsFromCodes(organization.targetGrades)),
    businessHours: rows.length === 0 ? [emptyBusinessHour()] : rows,
    // 주소는 전체를 주소 칸에 두고, 상세 주소는 비워 둔다(저장 시 합친다).
    address: organization.address ?? "",
    addressDetail: "",
    phone: organization.phone ?? "",
    website: organization.websiteUrl ?? "",
    instagram: organization.instagramUrl ?? "",
    blog: organization.blogUrl ?? "",
    intro: organization.description ?? "",
    isChatEnabled: organization.ctaChatEnabled,
    isConsultationEnabled: organization.ctaConsultationEnabled,
  };
}

/** 화면에서 다루지 않는(알 수 없는 요일) 운영시간. 저장할 때 그대로 덧붙인다. */
export function unknownSchedulesOf(organization: AcademyProfileOrganization): AcademySchedule[] {
  return organization.schedules.filter((schedule) => !isKnownAcademyDay(schedule.dayOfWeek));
}

/** savedTargetGrades 는 불러온(또는 마지막으로 저장한) 수강 대상 코드로, 그룹 편집 시 보존 기준이다. */
export function currentBasicFields(
  state: ProfileEditState,
  unknownSchedules: readonly AcademySchedule[],
  savedTargetGrades: readonly string[],
): BasicFields {
  // 요일이 없는 묶음은 보내지 않고, 알 수 없는 요일 운영시간은 뒤에 붙인다.
  const knownSchedules = state.businessHours.flatMap((hour) =>
    academyDayLabels.flatMap((day) => {
      const code = academyDayCode(day);
      return code !== null && hour.days.has(day)
        ? [{ dayOfWeek: code, startTime: hour.startTime, endTime: hour.endTime }]
        : [];
    }),
  );
  return {
    tags: state.featureOptions.filter((feature) => state.selectedFeatures.has(feature)),
    address: [state.address.trim(), state.addressDetail.trim()].filter((part) => part !== "").join(" "),
    schedules: [...knownSchedules, ...unknownSchedules],
    targetGrades: academyGradeCodesPreserving(
      academyGradeGroups.filter((group) => state.selectedTargets.has(group)),
      savedTargetGrades,
    ),
    phone: state.phone.trim(),
    websiteUrl: state.website.trim(),
    instagramUrl: state.instagram.trim(),
    blogUrl: state.blog.trim(),
  };
}

/** saved 와 다른 필드만 담은 요청. 바뀐 게 없으면 null. */
export function basicChanges(current: BasicFields, saved: BasicFields): UpdateBasicRequest | null {
  // 요일·시간 조합이 같으면 순서가 달라도 바뀌지 않은 것으로 본다.
  const isSchedulesChanged = !isSameSet(current.schedules.map(scheduleKey), saved.schedules.map(scheduleKey));
  const request: UpdateBasicRequest = {
    ...(isSameSet(current.tags, saved.tags) ? {} : { tags: current.tags }),
    ...(current.address === saved.address ? {} : { address: current.address }),
    ...(isSchedulesChanged ? { schedules: current.schedules } : {}),
    ...(isSameSet(current.targetGrades, saved.targetGrades) ? {} : { targetGrades: current.targetGrades }),
    ...(current.phone === saved.phone ? {} : { phone: current.phone }),
    ...(current.websiteUrl === saved.websiteUrl ? {} : { websiteUrl: current.websiteUrl }),
    ...(current.instagramUrl === saved.instagramUrl ? {} : { instagramUrl: current.instagramUrl }),
    ...(current.blogUrl === saved.blogUrl ? {} : { blogUrl: current.blogUrl }),
  };
  return Object.keys(request).length === 0 ? null : request;
}

/**
 * 요일을 고른 줄 중 종료가 시작보다 늦지 않은 줄이 있으면 true.
 * 불러온 그대로인 줄(예: 자정을 넘기는 22:00 - 02:00)은 다른 값 저장을 막지 않도록 검사에서 뺀다.
 */
export function hasInvalidBusinessHours(state: ProfileEditState, saved: BasicFields): boolean {
  const savedKeys = new Set(saved.schedules.map(scheduleKey));
  return state.businessHours.some((hour) => {
    if (hour.days.size === 0 || hour.endTime > hour.startTime) return false;
    return [...hour.days].some((day) => {
      const code = academyDayCode(day);
      // 알 수 없는 요일은 줄에 들어오지 않지만, 들어와도 검사하지 않는다.
      if (code === null) return false;
      return !savedKeys.has(scheduleKey({ dayOfWeek: code, startTime: hour.startTime, endTime: hour.endTime }));
    });
  });
}
