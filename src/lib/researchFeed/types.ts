// 홈 글 목록(입시뉴스·학원소식·설명회)의 화면용 데이터 모양.
// 앱(10TO10-FE) `features/research/data/research_models.dart` 의 FeedArticle / SeminarCatalogItem 중
// 목록 화면이 쓰는 값만 옮긴 것이다.

export type FeedCategory = "ADMISSIONS_NEWS" | "ACADEMY_NEWS";

export interface FeedSource {
  publisher: string;
  iconUrl: string | null;
}

export interface FeedArticle {
  id: string;
  category: FeedCategory;
  title: string;
  summary: string;
  thumbnailUrl: string | null;
  /** 앱 백엔드의 AI 리서치가 고른 글인지. true 일 때만 "10to10 AI 추천" 표시를 붙인다. */
  aiRecommended: boolean;
  /** 제목 위 민트 칩에 보여 줄 추천 사유. 없으면 칩을 숨긴다. */
  recommendationReason: string | null;
  sources: FeedSource[];
  /** 출처 아바타 옆 문구. 예: "출처 3곳", 학원 이름 */
  bylineLabel: string;
  publishedAt: string | null;
  likeCount: number;
  commentCount: number;
  /** 눌렀을 때 이동할 웹 경로. 상세 화면이 없으면 null. */
  detailPath: string | null;
}

export interface SeminarCatalogItem {
  key: string;
  title: string;
  thumbnailUrl: string | null;
  /** 화면에 그대로 보여 줄 과목 이름 */
  subjectLabel: string | null;
  organizerName: string;
  /** 직접 가입 학원 등 주최자 배지. 없으면 숨긴다. */
  organizerBadgeLabel: string | null;
  scheduledAt: string | null;
  capacity: number | null;
  detailPath: string | null;
}

export interface ResearchPage<T> {
  items: T[];
  nextCursor: string | null;
}

export interface FeedQuery {
  category: FeedCategory;
  /** 웹에서 고른 지역 id. "all" 이나 빈 값이면 전체. */
  regionId: string | null;
  cursor: string | null;
  /** 목록에서 누른 글의 상세 경로를 만들 때 쓰는 역할 접두사 ("/p", "/s") */
  routePrefix: string;
}

export type SeminarQuery = Omit<FeedQuery, "category">;

export interface ResearchFeedRepository {
  feed(query: FeedQuery): Promise<ResearchPage<FeedArticle>>;
  seminars(query: SeminarQuery): Promise<ResearchPage<SeminarCatalogItem>>;
}

export const RESEARCH_PAGE_SIZE = 20;
