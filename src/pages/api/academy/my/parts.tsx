// 학원 마이 영역 화면이 함께 쓰는 부품.
// 앱 core/ui/settings_card.dart · settings_section_label.dart · empty_state_view.dart(EmptyMessageText) ·
// core/utils/phone.dart(formatPhoneDisplay) · features/auth/application/end_session.dart
import { useCallback, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Switch } from "@/components/ui/switch";
import { tokenStorage } from "@/lib/api/tokenStorage";
import { logError } from "@/lib/errorLogger";
import { signOutSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { academyKeys } from "../shared";

/** 학원 마이 영역 쿼리 키 */
export const academyMyKeys = {
  /** GET /api/users/me (학부모 마이와 같은 키) */
  me: ["api", "users", "me"] as const,
  enrollments: (status: string) => [...academyKeys.all, "my", "enrollments", status] as const,
  notificationsAll: [...academyKeys.all, "my", "notifications"] as const,
  notifications: (unreadOnly: boolean) => [...academyKeys.all, "my", "notifications", unreadOnly] as const,
  /** 연락처 수정 화면이 내 정보 화면에 돌려주는 번호(앱 Navigator.pop 결과) */
  contactEditResult: [...academyKeys.all, "my", "contactEditResult"] as const,
};

export const ACADEMY_MY_PATHS = {
  my: "/admin/my",
  info: "/admin/my/info",
  contact: "/admin/my/contact",
  branches: "/admin/my/branches",
  enrollments: "/admin/my/enrollments",
  settings: "/admin/settings",
  withdraw: "/admin/my/withdraw",
} as const;

const PHONE_LENGTH_MOBILE = 11;
const PHONE_LENGTH_SHORT = 10;

/** 표시용 번호 형식. 11자리는 3-4-4, 10자리는 3-3-4, 그 외는 그대로 돌려준다. */
export function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === PHONE_LENGTH_MOBILE) return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
  if (digits.length === PHONE_LENGTH_SHORT) return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  return phone;
}

/**
 * 세션을 끝내고 첫 화면으로 보낸다(앱 endSession).
 * callServer 가 false 면 로그아웃 API 없이 이 기기의 토큰만 지운다(탈퇴 후).
 * 서버 로그아웃이 실패해도 토큰은 지워지므로 항상 첫 화면으로 보낸다.
 */
export function useEndSession(): (options?: { callServer?: boolean }) => Promise<void> {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useCallback(
    async ({ callServer = true }: { callServer?: boolean } = {}) => {
      try {
        if (callServer) await signOutSession();
        else tokenStorage.clear();
      } catch (error) {
        logError("academyMy.endSession", error);
      } finally {
        queryClient.clear();
        navigate("/", { replace: true });
      }
    },
    [navigate, queryClient],
  );
}

/** 앱 EmptyMessageText: 남은 높이 가운데 한 줄 안내 */
export const AcademyEmptyMessage = ({ message, className }: { message: string; className?: string }) => (
  <div className="flex flex-1 items-center justify-center px-5 py-10">
    <p className={cn("text-center text-body-md text-app-gray-600", className)}>{message}</p>
  </div>
);

/** 앱 SettingsSectionLabel: 설정 화면 섹션 제목 */
export const SettingsSectionLabel = ({ children }: { children: ReactNode }) => (
  <p className="px-1 text-body-md text-app-gray-600">{children}</p>
);

/** 앱 SettingsCard: 흰 테두리 카드. 행 위젯을 세로로 담는다. */
export const SettingsCard = ({ children }: { children: ReactNode }) => (
  <div className="w-full overflow-hidden rounded-xl border border-app-gray-100 bg-white">{children}</div>
);

const ROW_LABEL_CLASS = "text-title-md font-medium text-app-gray-900";

/** 앱 InsetDivider(inset: 16) */
const RowDivider = () => <div className="mx-4 h-px bg-app-gray-100" />;

interface SettingsToggleRowProps {
  label: string;
  value: boolean;
  onChanged: (value: boolean) => void;
  showDivider: boolean;
}

/** 라벨 + ON/OFF 토글 행 */
export const SettingsToggleRow = ({ label, value, onChanged, showDivider }: SettingsToggleRowProps) => (
  <>
    <label className="flex items-center px-4 py-3.5">
      <span className={cn("min-w-0 flex-1", ROW_LABEL_CLASS)}>{label}</span>
      <Switch checked={value} onCheckedChange={onChanged} className="data-[state=checked]:bg-app-green2" />
    </label>
    {showDivider && <RowDivider />}
  </>
);

interface SettingsNavRowProps {
  label: string;
  onTap: () => void;
  showDivider: boolean;
}

/** 라벨 + 오른쪽 화살표. 누르면 다른 화면으로 이동하는 행 */
export const SettingsNavRow = ({ label, onTap, showDivider }: SettingsNavRowProps) => (
  <>
    <button type="button" onClick={onTap} className="flex w-full items-center p-4 text-left">
      <span className={cn("min-w-0 flex-1", ROW_LABEL_CLASS)}>{label}</span>
      <ChevronRight className="h-5 w-5 shrink-0 text-app-gray-400" />
    </button>
    {showDivider && <RowDivider />}
  </>
);

interface SettingsValueRowProps {
  label: string;
  value: string;
  showDivider: boolean;
  /** true 면 값이 남은 폭을 차지하고 오른쪽 정렬로 줄바꿈된다(긴 안내 문구용). */
  wrapValue?: boolean;
}

/** 라벨 + 오른쪽 회색 값 행 (예: 앱 버전) */
export const SettingsValueRow = ({ label, value, showDivider, wrapValue = false }: SettingsValueRowProps) => (
  <>
    <div className="flex items-center p-4">
      <span className={cn(ROW_LABEL_CLASS, wrapValue ? "shrink-0" : "min-w-0 flex-1")}>{label}</span>
      <span className={cn("text-body-md text-app-gray-500", wrapValue && "ml-3 min-w-0 flex-1 text-right")}>{value}</span>
    </div>
    {showDivider && <RowDivider />}
  </>
);
