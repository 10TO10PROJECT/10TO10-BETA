// 앱 AcademyNotificationApi · AcademyNotificationRepository · models/academy_notification.dart.
//   GET   /api/academy/notifications?unreadOnly=true   알림 목록 (최신순 최대 50개)
//   PATCH /api/academy/notifications/read-all          전체 읽음 처리
//   PATCH /api/academy/notifications/{id}/read         단건 읽음 처리
import { z } from "zod";
import { apiRequest } from "./client";
import { flag, objectList, text } from "./myModels";

const notificationSchema = z
  .object({
    id: z.number(),
    /** `RESERVATION` · `CONSULTATION` · `SEMINAR` · `CHAT` 등 */
    type: text,
    title: text,
    body: text,
    deepLink: z.unknown(),
    isRead: flag,
    createdAt: z.unknown(),
  })
  .transform((raw) => ({
    ...raw,
    id: Math.trunc(raw.id),
    /** 이동할 화면 경로. 없을 수 있다. */
    deepLink: typeof raw.deepLink === "string" ? raw.deepLink : null,
    /** ISO 시각 문자열. 없으면 null */
    createdAt: raw.createdAt == null ? null : String(raw.createdAt),
  }));
/** 학원 알림 한 건 */
export type AcademyNotification = z.infer<typeof notificationSchema>;

const notificationsResponseSchema = z.object({ notifications: objectList(notificationSchema) });

/** 알림 목록. unreadOnly 가 false 면 파라미터를 보내지 않는다. */
export async function fetchAcademyNotifications(unreadOnly = false): Promise<AcademyNotification[]> {
  const data = await apiRequest("/api/academy/notifications", {
    query: { unreadOnly: unreadOnly ? "true" : undefined },
  });
  return notificationsResponseSchema.parse(data).notifications;
}

export async function markAcademyNotificationRead(id: number): Promise<void> {
  await apiRequest(`/api/academy/notifications/${id}/read`, { method: "PATCH" });
}

export async function markAllAcademyNotificationsRead(): Promise<void> {
  await apiRequest("/api/academy/notifications/read-all", { method: "PATCH" });
}
