// 앱(10TO10-FE) `features/research/data/research_repository.dart` 와 같은 REST 호출.
//   GET /api/v2/feed?category=&regionId=&cursor=&limit=20
//   GET /api/v2/seminars?regionId=&cursor=&limit=20
// 두 엔드포인트 모두 앱 백엔드의 로그인 토큰(Bearer)이 있어야 응답한다. 토큰 처리는 apiRequest 가 한다.
import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import {
  RESEARCH_PAGE_SIZE,
  type FeedArticle,
  type FeedCategory,
  type FeedQuery,
  type ResearchFeedRepository,
  type ResearchPage,
  type SeminarCatalogItem,
  type SeminarQuery,
} from "./types";

const SUBJECT_LABELS: Record<string, string> = {
  KOREAN: "국어",
  MATH: "수학",
  ENGLISH: "영어",
  SCIENCE: "과학",
  CODING: "코딩",
  ETC: "기타",
};

const DIRECT_JOINED = "DIRECT_JOINED";

const sourceSchema = z
  .object({ publisher: z.string().catch(""), iconUrl: z.string().nullish().catch(null) })
  .passthrough();

const claimSchema = z.object({ id: z.coerce.string(), text: z.string().catch("") }).passthrough();

const articleSchema = z
  .object({
    // 서버가 숫자 id 를 주더라도 받아들인다.
    id: z.coerce.string().min(1),
    title: z.string().catch(""),
    category: z.string().catch(""),
    thumbnailUrl: z.string().nullish().catch(null),
    summaryClaimIds: z.array(z.string()).catch([]),
    recommendationReasons: z.array(z.string()).catch([]),
    claims: z.array(claimSchema).catch([]),
    sources: z.array(sourceSchema).catch([]),
    publishedAt: z.string().nullish().catch(null),
    interaction: z
      .object({ likeCount: z.number().catch(0), commentCount: z.number().catch(0) })
      .partial()
      .nullish(),
  })
  .passthrough();

const seminarSchema = z
  .object({
    ref: z.object({ kind: z.string(), id: z.union([z.number(), z.string()]) }),
    title: z.string().catch(""),
    thumbnailUrl: z.string().nullish(),
    subject: z.string().nullish(),
    organizer: z
      .object({
        displayName: z.string().catch(""),
        registrationState: z.string().nullish(),
        badge: z.object({ label: z.string().nullish() }).partial().nullish(),
      })
      .partial()
      .nullish(),
    capacity: z.number().nullish(),
    scheduledAt: z.string().nullish(),
  })
  .passthrough();

/**
 * 목록 응답. 앱처럼 관대하게 읽는다: 항목 하나의 모양이 어긋나도 그 항목만 건너뛰고
 * 나머지는 보여 준다 (전체를 빈 목록으로 만들지 않는다).
 */
function parsePage<T extends z.ZodTypeAny>(json: unknown, item: T): { items: z.infer<T>[]; nextCursor: string | null } {
  const page = z
    .object({ items: z.array(z.unknown()).catch([]), nextCursor: z.string().nullish().catch(null) })
    .passthrough()
    .parse(json);
  const items = page.items.flatMap((raw) => {
    const parsed = item.safeParse(raw);
    return parsed.success ? [parsed.data as z.infer<T>] : [];
  });
  return { items, nextCursor: page.nextCursor ?? null };
}

type ApiArticle = z.infer<typeof articleSchema>;
type ApiSeminar = z.infer<typeof seminarSchema>;

/** https 공개 주소만 아이콘으로 쓴다 (앱 validatedPublicUri 와 같은 취지). */
function safeIconUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.toString() : null;
  } catch {
    return null;
  }
}

function toArticle(raw: ApiArticle, category: FeedCategory, routePrefix: string): FeedArticle {
  const claimTextById = new Map(raw.claims.map((claim) => [claim.id, claim.text]));
  const summary = raw.summaryClaimIds
    .map((id) => claimTextById.get(id) ?? "")
    .filter((text) => text.length > 0)
    .join("\n");

  return {
    id: raw.id,
    category: raw.category === "ACADEMY_NEWS" ? "ACADEMY_NEWS" : category,
    title: raw.title,
    summary,
    thumbnailUrl: raw.thumbnailUrl ?? null,
    aiRecommended: true,
    recommendationReason: raw.recommendationReasons[0] ?? null,
    sources: raw.sources.map((source) => ({
      publisher: source.publisher,
      iconUrl: safeIconUrl(source.iconUrl),
    })),
    bylineLabel: `출처 ${raw.sources.length}곳`,
    publishedAt: raw.publishedAt ?? null,
    likeCount: raw.interaction?.likeCount ?? 0,
    commentCount: raw.interaction?.commentCount ?? 0,
    detailPath: `${routePrefix}/feed/${encodeURIComponent(raw.id)}`,
  };
}

function toSeminar(raw: ApiSeminar, routePrefix: string): SeminarCatalogItem {
  const isNative = raw.ref.kind === "NATIVE";
  return {
    key: `${raw.ref.kind}/${raw.ref.id}`,
    title: raw.title,
    thumbnailUrl: raw.thumbnailUrl ?? null,
    subjectLabel: raw.subject ? (SUBJECT_LABELS[raw.subject] ?? raw.subject) : null,
    organizerName: raw.organizer?.displayName ?? "",
    organizerBadgeLabel:
      raw.organizer?.registrationState === DIRECT_JOINED ? (raw.organizer.badge?.label ?? null) : null,
    scheduledAt: raw.scheduledAt ?? null,
    capacity: raw.capacity ?? null,
    detailPath: isNative
      ? `${routePrefix}/seminar/${raw.ref.id}`
      : `${routePrefix}/research-seminars/${raw.ref.kind}/${encodeURIComponent(String(raw.ref.id))}`,
  };
}

/** 앱 백엔드의 지역 id 는 숫자다. 웹의 문자열 지역 id 는 보낼 수 없어 생략한다. */
function numericRegionId(regionId: string | null): string | null {
  return regionId && /^\d+$/.test(regionId) ? regionId : null;
}

const pageParams = (query: SeminarQuery) => ({
  regionId: numericRegionId(query.regionId),
  cursor: query.cursor,
  limit: RESEARCH_PAGE_SIZE,
});

export const apiResearchFeedRepository: ResearchFeedRepository = {
  async feed(query: FeedQuery): Promise<ResearchPage<FeedArticle>> {
    const json = await apiRequest("/api/v2/feed", { query: { category: query.category, ...pageParams(query) } });
    const page = parsePage(json, articleSchema);
    return {
      items: page.items.map((item) => toArticle(item, query.category, query.routePrefix)),
      nextCursor: page.nextCursor,
    };
  },

  async seminars(query: SeminarQuery): Promise<ResearchPage<SeminarCatalogItem>> {
    const json = await apiRequest("/api/v2/seminars", { query: pageParams(query) });
    const page = parsePage(json, seminarSchema);
    return {
      items: page.items.map((item) => toSeminar(item, query.routePrefix)),
      nextCursor: page.nextCursor,
    };
  },
};
