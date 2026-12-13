// 탐색 영역의 경로와, 화면 사이에 `navigate(path, { state })` 로 넘기는 값.
// state 는 먼저 보여 줄 값일 뿐이라, 없으면(새로고침·직접 진입) 각 화면이 id 로 다시 조회한다.
import { z } from "zod";

export const academyDetailPath = (academyId: number): string => `/p/academy/${academyId}`;
export const chatConsultationPath = (academyId: number): string => `/p/academy/${academyId}/chat-consultation`;
export const visitReservationPath = (academyId: number): string => `/p/academy/${academyId}/visit-reservation`;
export const chatRoomPath = (roomId: number): string => `/p/chats/${roomId}`;

const academyRouteStateSchema = z
  .object({
    academyName: z.string().catch(""),
    subject: z.string().catch(""),
    tags: z.array(z.string()).catch([]),
    address: z.string().catch(""),
    /** 방문 상담을 마치고 돌아가면 접수 안내를 띄울지 (학원 상세의 하단 버튼에서 열었을 때만) */
    announceSubmit: z.boolean().catch(false),
  })
  .catch({ academyName: "", subject: "", tags: [], address: "", announceSubmit: false });

export type AcademyRouteState = z.infer<typeof academyRouteStateSchema>;

/** `useLocation().state` 를 읽는다. 없거나 모양이 다르면 빈 값이다. */
export const readAcademyRouteState = (state: unknown): AcademyRouteState => academyRouteStateSchema.parse(state);

/** `:id` 경로 값을 양의 정수로 읽는다. 아니면 null. */
export function parseRouteId(value: string | undefined): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const id = Number.parseInt(value, 10);
  return id > 0 ? id : null;
}
