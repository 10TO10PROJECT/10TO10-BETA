// 앱 AcademySeminarApi · AcademySeminarRepository 중 설명회 목록·단건·등록·수정·삭제·진행 종료·신청 설문 폼.
//   GET    /api/academy/seminars?branchId=      설명회 목록 (최신순)
//   GET    /api/academy/seminars/{id}           설명회 단건 (수정 화면 기존 값)
//   POST   /api/academy/seminars                설명회 등록
//   PATCH  /api/academy/seminars/{id}           설명회 수정 (부분 수정)
//   DELETE /api/academy/seminars/{id}           설명회 삭제
//   PATCH  /api/academy/seminars/{id}/close     설명회 진행 종료
//   GET    /api/academy/seminars/{id}/form      신청 설문 폼 조회
//   PATCH  /api/academy/seminars/{id}/form      신청 설문 폼 저장 (커스텀 항목 전체 교체)
// 쓰기는 TEACHER 403. 쓰기 응답 본문은 쓰지 않는다(성공 후 목록을 다시 불러온다).
// 신청자·설문 응답·혜택은 academySeminarApplicants.ts.
import { apiRequest } from "./client";
import {
  academySeminarDetailSchema,
  academySeminarFormSchema,
  academySeminarsResponseSchema,
  createSeminarRequestBody,
  saveSeminarFormBody,
  updateSeminarRequestBody,
  type AcademySeminar,
  type AcademySeminarDetail,
  type AcademySeminarForm,
  type AcademySeminarFormField,
  type CreateSeminarRequest,
  type UpdateSeminarRequest,
} from "./academySeminarModels";

export * from "./academySeminarModels";

const SEMINARS_PATH = "/api/academy/seminars";

/** 설명회 영역 쿼리 키 (앱 academySeminarsProvider · academySeminarFormProvider) */
export const academySeminarKeys = {
  /** 모든 지점의 설명회 목록 (앱 family 전체 무효화) */
  lists: ["academy", "seminars", "list"] as const,
  /** 지점별 설명회 목록. branchId 가 null 이면 지점 없이 조회한다. */
  list: (branchId: number | null) => ["academy", "seminars", "list", branchId] as const,
  /** 수정 화면을 새로고침했을 때 쓰는 단건 조회 */
  detail: (seminarId: number) => ["academy", "seminars", "detail", seminarId] as const,
  /** 설명회별 신청 설문 폼 */
  form: (seminarId: number) => ["academy", "seminars", "form", seminarId] as const,
};

export async function fetchAcademySeminars(branchId: number | null): Promise<AcademySeminar[]> {
  const data = await apiRequest(SEMINARS_PATH, { query: { branchId } });
  return academySeminarsResponseSchema.parse(data);
}

export async function fetchAcademySeminar(seminarId: number): Promise<AcademySeminarDetail> {
  const data = await apiRequest(`${SEMINARS_PATH}/${seminarId}`);
  return academySeminarDetailSchema.parse(data);
}

export async function createAcademySeminar(request: CreateSeminarRequest): Promise<void> {
  await apiRequest(SEMINARS_PATH, { method: "POST", body: createSeminarRequestBody(request) });
}

export async function updateAcademySeminar(seminarId: number, request: UpdateSeminarRequest): Promise<void> {
  await apiRequest(`${SEMINARS_PATH}/${seminarId}`, { method: "PATCH", body: updateSeminarRequestBody(request) });
}

export async function deleteAcademySeminar(seminarId: number): Promise<void> {
  await apiRequest(`${SEMINARS_PATH}/${seminarId}`, { method: "DELETE" });
}

export async function closeAcademySeminar(seminarId: number): Promise<void> {
  await apiRequest(`${SEMINARS_PATH}/${seminarId}/close`, { method: "PATCH" });
}

export async function fetchAcademySeminarForm(seminarId: number): Promise<AcademySeminarForm> {
  const data = await apiRequest(`${SEMINARS_PATH}/${seminarId}/form`);
  return academySeminarFormSchema.parse(data);
}

export async function saveAcademySeminarForm(
  seminarId: number,
  fields: readonly AcademySeminarFormField[],
): Promise<void> {
  await apiRequest(`${SEMINARS_PATH}/${seminarId}/form`, { method: "PATCH", body: saveSeminarFormBody(fields) });
}
