import { isApiAuthEnabled } from "@/lib/api/config";
import { tokenStorage } from "@/lib/api/tokenStorage";
import { apiResearchFeedRepository } from "./apiRepository";
import { supabaseResearchFeedRepository } from "./supabaseRepository";
import type { ResearchFeedRepository } from "./types";

export * from "./types";

/**
 * 글 목록을 어디서 읽을지 고른다.
 * 앱 백엔드로 로그인한 상태면 앱과 같은 REST API 를, 아니면 현재 웹 백엔드(Supabase)를 쓴다.
 */
export function getResearchFeedRepository(): ResearchFeedRepository {
  if (isApiAuthEnabled && tokenStorage.accessToken) return apiResearchFeedRepository;
  return supabaseResearchFeedRepository;
}
