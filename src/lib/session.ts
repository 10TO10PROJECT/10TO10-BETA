// 로그인 상태를 한곳에서 다룬다. 로그인 방식(앱 백엔드 / Supabase)에 따라 구현이 갈린다.
import { supabase } from "@/integrations/supabase/client";
import { fetchMe, signOutApi } from "@/lib/api/auth";
import { isApiAuthEnabled } from "@/lib/api/config";
import { tokenStorage } from "@/lib/api/tokenStorage";
import { getHomePathForUser } from "@/lib/roleHome";

/** 앱 백엔드 계정 중 웹이 아직 화면을 제공하지 않는 유형이 가는 안내 화면 */
export const UNSUPPORTED_ACCOUNT_PATH = "/auth?notice=unsupported";

const PARENT_HOME_PATH = "/p/home";

export async function hasSession(): Promise<boolean> {
  if (isApiAuthEnabled) return tokenStorage.accessToken !== null;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session !== null;
}

/**
 * 로그인한 사용자가 처음 볼 화면. 로그인하지 않았으면 null.
 * 앱처럼 학부모·학생은 학부모 화면으로 보낸다. 학원·서비스 관리자 화면은
 * 아직 앱 백엔드로 옮기지 않아 안내 화면으로 보낸다.
 */
export async function resolveHomePath(): Promise<string | null> {
  if (isApiAuthEnabled) {
    if (!tokenStorage.accessToken) return null;
    const me = await fetchMe();
    return me.userType === "PARENT" || me.userType === "STUDENT" ? PARENT_HOME_PATH : UNSUPPORTED_ACCOUNT_PATH;
  }
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session ? getHomePathForUser(session.user.id) : null;
}

export async function signOutSession(): Promise<void> {
  if (isApiAuthEnabled) {
    await signOutApi();
    return;
  }
  await supabase.auth.signOut();
}
