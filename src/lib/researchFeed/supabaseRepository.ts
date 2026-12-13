// 현재 웹 백엔드(Supabase)의 글·설명회를 앱의 글 목록 모양으로 맞춰 돌려준다.
//   입시뉴스  → feed_posts.type = 'admission'
//   학원소식  → feed_posts.type in ('notice', 'seminar', 'event')
//   설명회    → seminars (모집 중이고 아직 열리지 않은 것)
import { supabase } from "@/integrations/supabase/client";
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

const REGION_ALL = "all";
const DEFAULT_PUBLISHER = "10to10";

const POST_TYPES: Record<FeedCategory, string[]> = {
  ADMISSIONS_NEWS: ["admission"],
  ACADEMY_NEWS: ["notice", "seminar", "event"],
};

interface AcademyRef {
  name: string;
  profile_image?: string | null;
  target_regions?: string[] | null;
}

interface PostRow {
  id: string;
  title: string;
  body: string | null;
  image_url: string | null;
  created_at: string;
  like_count: number | null;
  target_regions: string[] | null;
  academy: AcademyRef | null;
}

interface SeminarRow {
  id: string;
  title: string;
  date: string;
  image_url: string | null;
  subject: string | null;
  capacity: number | null;
  academy: AcademyRef | null;
}

const hasRegion = (regionId: string | null): regionId is string =>
  Boolean(regionId) && regionId !== REGION_ALL;

/** cursor 는 다음에 읽을 시작 위치(offset)를 문자열로 담는다. */
function offsetFromCursor(cursor: string | null): number {
  const offset = Number(cursor);
  return Number.isInteger(offset) && offset > 0 ? offset : 0;
}

function nextCursor(offset: number, fetched: number): string | null {
  return fetched > RESEARCH_PAGE_SIZE ? String(offset + RESEARCH_PAGE_SIZE) : null;
}

/** image_url 은 단일 URL 이거나 URL 배열을 담은 JSON 문자열이다. 첫 장만 쓴다. */
function firstImageUrl(imageUrl: string | null): string | null {
  if (!imageUrl) return null;
  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) return imageUrl;
  try {
    const parsed: unknown = JSON.parse(imageUrl);
    if (Array.isArray(parsed) && typeof parsed[0] === "string") return parsed[0];
  } catch {
    return imageUrl;
  }
  return imageUrl;
}

async function fetchCommentCounts(postIds: string[]): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  if (postIds.length === 0) return counts;
  const { data, error } = await supabase.from("post_comments").select("post_id").in("post_id", postIds);
  if (error) throw error;
  for (const row of data ?? []) {
    counts.set(row.post_id, (counts.get(row.post_id) ?? 0) + 1);
  }
  return counts;
}

function toArticle(
  row: PostRow,
  category: FeedCategory,
  commentCount: number,
  routePrefix: string,
): FeedArticle {
  const publisher = row.academy?.name ?? DEFAULT_PUBLISHER;
  return {
    id: row.id,
    category,
    title: row.title,
    summary: row.body ?? "",
    thumbnailUrl: firstImageUrl(row.image_url),
    aiRecommended: false,
    recommendationReason: null,
    sources: [{ publisher, iconUrl: row.academy?.profile_image ?? null }],
    bylineLabel: publisher,
    publishedAt: row.created_at,
    likeCount: row.like_count ?? 0,
    commentCount,
    detailPath: `${routePrefix}/community/post/${row.id}`,
  };
}

function toSeminar(row: SeminarRow, routePrefix: string): SeminarCatalogItem {
  return {
    key: row.id,
    title: row.title,
    thumbnailUrl: firstImageUrl(row.image_url),
    subjectLabel: row.subject,
    organizerName: row.academy?.name ?? DEFAULT_PUBLISHER,
    organizerBadgeLabel: null,
    scheduledAt: row.date,
    capacity: row.capacity,
    detailPath: `${routePrefix}/seminar/${row.id}`,
  };
}

export const supabaseResearchFeedRepository: ResearchFeedRepository = {
  async feed(query: FeedQuery): Promise<ResearchPage<FeedArticle>> {
    const offset = offsetFromCursor(query.cursor);
    let request = supabase
      .from("feed_posts")
      .select(
        "id, title, body, image_url, created_at, like_count, target_regions, academy:academies (name, profile_image)",
      )
      .in("type", POST_TYPES[query.category])
      .order("created_at", { ascending: false })
      // 다음 쪽이 있는지 알기 위해 한 건 더 읽는다.
      .range(offset, offset + RESEARCH_PAGE_SIZE);
    // 입시뉴스는 지역과 무관한 공통 소식이라 학원소식에만 지역을 적용한다.
    if (query.category === "ACADEMY_NEWS" && hasRegion(query.regionId)) {
      request = request.contains("target_regions", [query.regionId]);
    }

    const { data, error } = await request;
    if (error) throw error;

    const rows = (data ?? []) as unknown as PostRow[];
    const pageRows = rows.slice(0, RESEARCH_PAGE_SIZE);
    const commentCounts = await fetchCommentCounts(pageRows.map((row) => row.id));

    return {
      items: pageRows.map((row) =>
        toArticle(row, query.category, commentCounts.get(row.id) ?? 0, query.routePrefix),
      ),
      nextCursor: nextCursor(offset, rows.length),
    };
  },

  async seminars(query: SeminarQuery): Promise<ResearchPage<SeminarCatalogItem>> {
    const offset = offsetFromCursor(query.cursor);
    const { data, error } = await supabase
      .from("seminars")
      .select("id, title, date, image_url, subject, capacity, academy:academies (name, target_regions)")
      .eq("status", "recruiting")
      .gte("date", new Date().toISOString())
      .order("date", { ascending: true })
      .range(offset, offset + RESEARCH_PAGE_SIZE);
    if (error) throw error;

    const rows = (data ?? []) as unknown as SeminarRow[];
    const pageRows = rows.slice(0, RESEARCH_PAGE_SIZE);
    // 학원이 없는(운영자 등록) 설명회는 지역과 무관하게 보여 준다. 기존 홈과 같은 규칙이다.
    const visibleRows = hasRegion(query.regionId)
      ? pageRows.filter(
          (row) => !row.academy || (row.academy.target_regions ?? []).includes(query.regionId as string),
        )
      : pageRows;

    return {
      items: visibleRows.map((row) => toSeminar(row, query.routePrefix)),
      nextCursor: nextCursor(offset, rows.length),
    };
  },
};
