// 앱(10TO10-FE) `features/event/data/parent_events_api.dart` 와 같은 호출.
//   GET /api/parent/events
//   GET /api/parent/events/{id}
import { z } from "zod";
import { apiRequest } from "./client";

// 앱 모델(json_serializable)과 같이 id·title·content·startAt·endAt 은 필수다.
const organizationSchema = z.object({
  id: z.number(),
  name: z.string(),
  logoUrl: z.string().nullish(),
});

const eventSchema = z.object({
  id: z.number(),
  title: z.string(),
  content: z.string(),
  thumbnailUrl: z.string().nullish(),
  startAt: z.string(),
  endAt: z.string(),
  organization: organizationSchema.nullish(),
});

const eventsResponseSchema = z.object({ events: z.array(eventSchema) });

export type ParentEvent = z.infer<typeof eventSchema>;

export async function getEvents(): Promise<ParentEvent[]> {
  const json = await apiRequest("/api/parent/events");
  return eventsResponseSchema.parse(json).events;
}

export async function getEventDetail(id: number): Promise<ParentEvent> {
  const json = await apiRequest(`/api/parent/events/${id}`);
  return eventSchema.parse(json);
}

/** 목록 썸네일. 이벤트 이미지가 없으면 기관 로고를 쓴다. */
export function eventListImageUrl(event: ParentEvent): string | null {
  if (event.thumbnailUrl) return event.thumbnailUrl;
  return event.organization?.logoUrl ?? null;
}

const BLANK_LINE_PATTERN = /\n\s*\n/;

/** 본문을 빈 줄 기준으로 문단 분리. 빈 줄이 없으면 전체를 한 문단으로 둔다. */
export function eventBodyParagraphs(content: string): string[] {
  const trimmed = content.trim();
  if (trimmed.length === 0) return [];
  const paragraphs = trimmed
    .split(BLANK_LINE_PATTERN)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0);
  return paragraphs.length > 1 ? paragraphs : [trimmed];
}

export const eventsQueryKey = ["api", "events"] as const;
export const eventDetailQueryKey = (id: number) => ["api", "events", id] as const;
