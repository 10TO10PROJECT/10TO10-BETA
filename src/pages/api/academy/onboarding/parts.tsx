// 학원 온보딩 화면 공용 부품: 경로·가입 흐름 여부·첫 화면 다시 판단(앱 restartSessionRoute)·하단 버튼·입력창.
import { useCallback, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { fetchAcademyHome } from "@/lib/api/academyHome";
import { academyOnboardingConflictMessage } from "@/lib/api/academyOnboarding";
import { logError } from "@/lib/errorLogger";
import { signOutSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { academyKeys, academyPermissions } from "../shared";

export const ONBOARDING_PATHS = {
  choice: "/academy/onboarding",
  joinCode: "/academy/onboarding/join-code",
  info: "/academy/onboarding/info",
  documents: "/academy/onboarding/documents",
  complete: "/academy/onboarding/complete",
  notReady: "/academy/not-ready",
  academyHome: "/admin/home",
  loggedOut: "/",
} as const;

/** 가입 흐름(휴대폰 인증 직후)에서 열었는지 표시하는 쿼리. 앱 화면들의 inSignup 인자에 해당한다. */
const SIGNUP_QUERY_KEY = "signup";
const SIGNUP_QUERY_VALUE = "1";

/** 가입 진행 단계(앱 SignupProgress). StepFrame 이 7단계 기준이라 초대코드 경로(6/6)는 7로 넘긴다. */
export const ONBOARDING_PROGRESS = { choice: 5, info: 6, documents: 7, joinCode: 7 } as const;

/** 앱 appOutlinedInputDecoration: 높이 44 · radius 8 · gray100 테두리 · 포커스 main · 14px */
export const ONBOARDING_INPUT_CLASS =
  "h-11 w-full rounded-lg border border-app-gray-100 bg-white px-3 text-body-md text-app-text outline-none placeholder:text-app-gray-300 focus:border-app-main";

/** 입력창 오른쪽 94×44 버튼(확인·찾기) */
export const ONBOARDING_SIDE_BUTTON_CLASS =
  "flex h-11 w-[94px] shrink-0 items-center justify-center rounded-lg bg-app-gray-600 text-body-md font-medium text-white disabled:bg-app-gray-300";

/** 가입 흐름 여부와, 같은 여부를 유지한 채 다음 화면 주소를 만드는 함수. */
export function useOnboardingMode(): { inSignup: boolean; withMode: (path: string, extra?: Record<string, string>) => string } {
  const [searchParams] = useSearchParams();
  const inSignup = searchParams.get(SIGNUP_QUERY_KEY) === SIGNUP_QUERY_VALUE;
  const withMode = useCallback(
    (path: string, extra: Record<string, string> = {}) => {
      const query = new URLSearchParams({ ...extra, ...(inSignup ? { [SIGNUP_QUERY_KEY]: SIGNUP_QUERY_VALUE } : {}) });
      const queryString = query.toString();
      return queryString ? `${path}?${queryString}` : path;
    },
    [inSignup],
  );
  return { inSignup, withMode };
}

/**
 * 첫 화면을 다시 판단한다(앱 restartSessionRoute → AuthGate).
 * 학원 홈을 새로 받아 승인된 학원이면 학원 홈으로, 아니면(또는 못 받았으면) 안내 화면으로 보낸다.
 */
export function useRestartAcademyRoute(): () => Promise<void> {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return useCallback(async () => {
    let path: string = ONBOARDING_PATHS.notReady;
    try {
      const home = await queryClient.fetchQuery({ queryKey: academyKeys.home, queryFn: fetchAcademyHome });
      const permissions = academyPermissions(home);
      if (permissions.hasOrganization && permissions.isVerified) path = ONBOARDING_PATHS.academyHome;
    } catch (error) {
      // 못 받으면 안내 화면이 오류와 새로고침을 보여 준다.
      logError("academyOnboarding.restartRoute", error);
    }
    navigate(path, { replace: true });
  }, [navigate, queryClient]);
}

/** 409(이미 등록·신청했거나 소속)면 안내하고 첫 화면을 다시 판단한다. 처리했으면 true (앱 handleAcademyOnboardingConflict). */
export function useAcademyOnboardingConflict(): (error: unknown) => boolean {
  const restartRoute = useRestartAcademyRoute();
  return useCallback(
    (error: unknown) => {
      const message = academyOnboardingConflictMessage(error);
      if (message === null) return false;
      toast(message);
      void restartRoute();
      return true;
    },
    [restartRoute],
  );
}

/** 세션을 끝내고 첫 화면으로 보낸다(앱 endSession). 서버 로그아웃이 실패해도 토큰은 지워지므로 이동한다. */
export function useEndAcademySession(): () => Promise<void> {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return useCallback(async () => {
    try {
      await signOutSession();
    } catch (error) {
      logError("academyOnboarding.logout", error);
    } finally {
      queryClient.clear();
      navigate(ONBOARDING_PATHS.loggedOut, { replace: true });
    }
  }, [navigate, queryClient]);
}

interface OnboardingNextButtonProps {
  label?: string;
  /** 없으면 비활성(gray300) */
  onPressed?: () => void;
  isLoading?: boolean;
  /** 앱 borderRadius: 기본 6, 학원 화면은 8 */
  rounded?: "md" | "lg";
}

/** 앱 SignupNextButton: 하단 48px green2 버튼. 로딩 중에는 라벨 대신 흰 스피너. */
export const OnboardingNextButton = ({ label = "다음", onPressed, isLoading = false, rounded = "md" }: OnboardingNextButtonProps) => (
  <button
    type="button"
    disabled={!onPressed}
    onClick={onPressed}
    className={cn(
      "flex h-12 w-full shrink-0 items-center justify-center bg-app-green2 text-title-md font-medium text-white disabled:bg-app-gray-300",
      rounded === "lg" ? "rounded-lg" : "rounded-md",
    )}
  >
    {isLoading ? <Loader2 className="h-5 w-5 animate-spin" aria-label="처리 중" /> : label}
  </button>
);

/** 앱 SignupFieldLabel: 입력 항목 라벨. required 면 뒤에 빨간 `*`. */
export const OnboardingFieldLabel = ({ children, required = true, htmlFor }: { children: ReactNode; required?: boolean; htmlFor?: string }) => (
  <label htmlFor={htmlFor} className="block text-body-sm text-app-text">
    {children}
    {required && <span className="text-app-error"> *</span>}
  </label>
);
