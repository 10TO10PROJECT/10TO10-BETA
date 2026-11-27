import { supabase } from "@/integrations/supabase/client";

const DEFAULT_HOME_PATH = "/p/home";

/** 로그인한 사용자의 역할에 맞는 홈 경로. 역할을 알 수 없으면 학부모 홈. */
export async function getHomePathForUser(userId: string): Promise<string> {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role, is_super_admin")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) return DEFAULT_HOME_PATH;
  if (data.is_super_admin) return "/super/home";
  if (data.role === "admin") return "/admin/home";
  if (data.role === "student") return "/s/home";
  return DEFAULT_HOME_PATH;
}
