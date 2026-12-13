// 앱 AcademyHomeApi · AcademyBranchApi(지점·지역) 와 같은 호출.
//   GET   /api/academy/home                  학원 홈(조직·현재 지점·지점 목록·메뉴 권한·안 읽은 알림 수)
//   PATCH /api/academy/home/branch           현재 지점 전환 { branchId }
//   GET   /api/academy/branches              소속 지점 목록(연결된 지역 포함)
//   GET   /api/academy/branches/regions      지점 설정용 지역 목록(상위 지역 > 동)
//   PATCH /api/academy/branches/{id}/region  지점 지역 설정 { regionId } (null 이면 연결 해제, TEACHER 403)
// 수강 신청(`/api/academy/enrollments*`)은 마이 영역(academy_enrollment 모델)에서 다룬다.
import { z } from "zod";
import { apiRequest } from "./client";
import { count, flag, objectList, optionalCount, optionalText, text } from "./myModels";

export * from "./academyValueLabels";

/** 로그인한 학원 스태프. 소속이 없으면 role·greeting 이 null 이다. */
const homeUserSchema = z.object({
  name: text,
  /** `CEO` / `MASTER` / `TEACHER` 등 */
  role: optionalText,
  /** 역할별 인사말 (원장님/부원장님/선생님) */
  greeting: optionalText,
});
export type AcademyHomeUser = z.infer<typeof homeUserSchema>;

const organizationSchema = z.object({
  id: z.number(),
  name: text,
  /** 서비스 관리자 승인 여부. 응답에 없으면 소속이 확인된 것으로 보고 true. */
  isVerified: z.boolean().catch(true),
});
export type AcademyOrganization = z.infer<typeof organizationSchema>;

const branchSchema = z.object({ id: z.number(), name: text });
export type AcademyBranch = z.infer<typeof branchSchema>;

/** 지점 전환 목록용 지점 항목 */
const branchOptionSchema = branchSchema.extend({ isCurrent: flag });
export type AcademyBranchOption = z.infer<typeof branchOptionSchema>;

/** 역할별 메뉴 노출 여부 (`chat` 은 CEO/MASTER 만 true) */
const homeMenusSchema = z.object({ profile: flag, seminar: flag, consultation: flag, chat: flag });
export type AcademyHomeMenus = z.infer<typeof homeMenusSchema>;

export const EMPTY_ACADEMY_HOME_MENUS: AcademyHomeMenus = {
  profile: false,
  seminar: false,
  consultation: false,
  chat: false,
};

const EMPTY_HOME_USER: AcademyHomeUser = { name: "", role: null, greeting: null };

/**
 * `GET /api/academy/home` 응답.
 * 소속 학원이 없거나(온보딩 미완료) 승인 대기 중이면 organization 이 null 로 온다.
 */
const academyHomeSchema = z.object({
  user: homeUserSchema.nullish().transform((user) => user ?? EMPTY_HOME_USER),
  organization: organizationSchema.nullish().transform((organization) => organization ?? null),
  currentBranch: branchSchema.nullish().transform((branch) => branch ?? null),
  branches: z
    .array(branchOptionSchema)
    .nullish()
    .transform((branches) => branches ?? []),
  menus: homeMenusSchema.nullish().transform((menus) => menus ?? EMPTY_ACADEMY_HOME_MENUS),
  unreadNotificationCount: count,
});
export type AcademyHome = z.infer<typeof academyHomeSchema>;

export type AcademyRole = "CEO" | "MASTER" | "TEACHER";

/** 강사는 수강 신청 승인·지점 지역 설정을 할 수 없다(서버 403). */
export function isAcademyTeacher(user: AcademyHomeUser | null | undefined): boolean {
  return user?.role === "TEACHER";
}

const ROLE_LABELS: Readonly<Record<AcademyRole, string>> = { CEO: "원장", MASTER: "부원장", TEACHER: "강사" };

/** 화면에 보일 역할 이름. 모르는 역할이면 null (앱 AcademyHomeUser.roleLabel) */
export function academyRoleLabel(role: string | null | undefined): string | null {
  return role === "CEO" || role === "MASTER" || role === "TEACHER" ? ROLE_LABELS[role] : null;
}

/** `PATCH /api/academy/home/branch` 응답 */
const switchBranchResponseSchema = z.object({ branchId: z.number(), branchName: text });
export type SwitchBranchResponse = z.infer<typeof switchBranchResponseSchema>;

export async function fetchAcademyHome(): Promise<AcademyHome> {
  return academyHomeSchema.parse(await apiRequest("/api/academy/home"));
}

/** 홈 화면의 현재 지점을 바꾼다. 본인 소속 학원의 지점만 가능하다. */
export async function switchAcademyBranch(branchId: number): Promise<SwitchBranchResponse> {
  const data = await apiRequest("/api/academy/home/branch", { method: "PATCH", body: { branchId } });
  return switchBranchResponseSchema.parse(data);
}

/** 지점에 연결된 지역. parentId 가 있으면 동, 없으면 상위 지역이다. */
const branchRegionSchema = z.object({ id: z.number(), name: text, parentId: optionalCount });
export type AcademyBranchRegion = z.infer<typeof branchRegionSchema>;

/** 소속 지점. region 이 없으면 학부모 지역 필터 결과에서 빠진다. */
const branchInfoSchema = z.object({
  id: z.number(),
  name: text,
  address: optionalText,
  /** `ACTIVE` 등 */
  status: optionalText,
  region: branchRegionSchema.nullish().catch(null),
});
export type AcademyBranchInfo = z.infer<typeof branchInfoSchema>;

export function isAcademyBranchActive(branch: AcademyBranchInfo): boolean {
  return branch.status === null || branch.status === undefined || branch.status === "ACTIVE";
}

/** 동 (예: 산척동) */
const subRegionSchema = z.object({ id: z.number(), name: text });
export type AcademySubRegion = z.infer<typeof subRegionSchema>;

/** 상위 지역 (예: 동탄2신도시) */
const regionSchema = z.object({ id: z.number(), name: text, subRegions: objectList(subRegionSchema) });
export type AcademyRegion = z.infer<typeof regionSchema>;

export async function fetchAcademyBranches(): Promise<AcademyBranchInfo[]> {
  const data = await apiRequest("/api/academy/branches");
  return z.object({ branches: objectList(branchInfoSchema) }).parse(data).branches;
}

export async function fetchAcademyBranchRegions(): Promise<AcademyRegion[]> {
  const data = await apiRequest("/api/academy/branches/regions");
  return z.object({ regions: objectList(regionSchema) }).parse(data).regions;
}

/** regionId 는 상위 지역 또는 동 id. null 이면 지역 연결을 해제한다. */
export async function updateAcademyBranchRegion(branchId: number, regionId: number | null): Promise<void> {
  await apiRequest(`/api/academy/branches/${branchId}/region`, { method: "PATCH", body: { regionId } });
}
