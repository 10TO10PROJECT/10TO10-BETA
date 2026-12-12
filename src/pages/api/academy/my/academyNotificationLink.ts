// 앱 features/academy/presentation/notification/academy_notification_link.dart: 알림 deepLink 해석.

/** 알림 deepLink 가 가리키는 학원 화면 */
export type AcademyNotificationTarget =
  | { kind: "consultations" }
  | { kind: "seminars" }
  | { kind: "seminarApplicants"; seminarId: number }
  | { kind: "chatRoom"; roomId: number };

const SCHEME_WITH_AUTHORITY = /^([a-z][a-z0-9+.-]*):\/\/([^/?#]*)([^?#]*)/i;
const SCHEME_ONLY = /^[a-z][a-z0-9+.-]*:/i;
const QUERY_OR_FRAGMENT = /[?#]/;
const INTEGER = /^[+-]?\d+$/;
const WEB_SCHEMES: readonly string[] = ["http", "https"];
const API_PREFIX: readonly string[] = ["api", "academy"];

function positiveId(segment: string | undefined): number | null {
  if (segment === undefined || !INTEGER.test(segment)) return null;
  const id = Number.parseInt(segment, 10);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

/** authority(`user@host:port`)에서 host 만 꺼낸다. */
function hostOf(authority: string): string {
  const withoutUser = authority.slice(authority.lastIndexOf("@") + 1);
  return withoutUser.replace(/:\d*$/, "");
}

/** 경로 조각들. http(s) 외 스킴(`tenten://chat/rooms/5`)은 host 를 첫 경로로 본다. */
function rawSegments(raw: string): string[] {
  const withAuthority = SCHEME_WITH_AUTHORITY.exec(raw);
  if (withAuthority) {
    const [, scheme, authority, path] = withAuthority;
    const host = hostOf(authority);
    const isWeb = WEB_SCHEMES.includes(scheme.toLowerCase());
    return [...(!isWeb && host !== "" ? [host] : []), ...path.split("/")];
  }
  const withoutScheme = raw.replace(SCHEME_ONLY, "");
  const cut = withoutScheme.search(QUERY_OR_FRAGMENT);
  return (cut >= 0 ? withoutScheme.slice(0, cut) : withoutScheme).split("/");
}

/**
 * deepLink 를 해석한다. 쿼리·프래그먼트·끝 슬래시·앞의 `/api/academy`·대소문자는 무시한다.
 * 알 수 없는 경로면 null.
 */
export function parseAcademyNotificationLink(deepLink: string | null | undefined): AcademyNotificationTarget | null {
  if (deepLink == null) return null;
  const lowered = rawSegments(deepLink.trim())
    .filter((segment) => segment !== "")
    .map((segment) => segment.toLowerCase());
  const hasApiPrefix = lowered.length >= 2 && lowered[0] === API_PREFIX[0] && lowered[1] === API_PREFIX[1];
  const segments = hasApiPrefix ? lowered.slice(API_PREFIX.length) : lowered;

  switch (segments[0]) {
    case "consultations":
      return { kind: "consultations" };
    case "seminars": {
      const seminarId = positiveId(segments[1]);
      return seminarId === null ? { kind: "seminars" } : { kind: "seminarApplicants", seminarId };
    }
    case "chat": {
      const roomId = segments[1] === "rooms" ? positiveId(segments[2]) : null;
      return roomId === null ? null : { kind: "chatRoom", roomId };
    }
    default:
      return null;
  }
}

/** 대상 화면의 웹 경로 (academy-brief 경로표) */
export function academyNotificationTargetPath(target: AcademyNotificationTarget): string {
  switch (target.kind) {
    case "consultations":
      return "/admin/reservations";
    case "seminars":
      return "/admin/seminars";
    case "seminarApplicants":
      return `/admin/seminars/${target.seminarId}/applicants`;
    case "chatRoom":
      return `/admin/chats/${target.roomId}`;
  }
}
