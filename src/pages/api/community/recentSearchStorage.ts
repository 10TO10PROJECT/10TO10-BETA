// 커뮤니티 최근 검색어를 이 브라우저(localStorage)에 저장한다. 앱 CommunityRecentSearchStorage 와 같은 규칙이다.
import { z } from "zod";
import { logError } from "@/lib/errorLogger";

const STORAGE_KEY = "community.recentSearches";
const MAX_COUNT = 20;

const storedSchema = z.array(z.unknown()).transform((items) => items.map((item) => String(item)));

export function loadRecentSearches(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = storedSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch (error) {
    logError("community.recentSearches.load", error);
    return [];
  }
}

function save(items: string[]): string[] {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    // 저장소를 쓸 수 없어도(사생활 보호 모드 등) 화면의 목록은 유지한다.
    logError("community.recentSearches.save", error);
  }
  return items;
}

/** query 를 맨 앞에 추가한다. 중복이면 기존 항목을 앞으로 옮긴다. */
export function addRecentSearch(query: string): string[] {
  const trimmed = query.trim();
  const current = loadRecentSearches();
  if (trimmed.length === 0) return current;
  return save([trimmed, ...current.filter((item) => item !== trimmed)].slice(0, MAX_COUNT));
}

export function removeRecentSearch(query: string): string[] {
  return save(loadRecentSearches().filter((item) => item !== query));
}

export function clearRecentSearches(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    logError("community.recentSearches.clear", error);
  }
}
