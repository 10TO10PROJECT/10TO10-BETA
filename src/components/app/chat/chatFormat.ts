// 앱 core/chat/chat_message.dart 의 시각 표기와 chat_avatar_color.dart 의 아바타 색을 옮긴 것.

const WEEKDAYS = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"] as const;
const DAY_MS = 24 * 60 * 60 * 1000;
const DAYS_IN_WEEK = 7;

const AVATAR_COLORS = ["#167D68", "#D12525", "#8661F2", "#6C43D0", "#EA580C", "#2CC4A8"] as const;

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** `오전 9:05` 형식 */
const formatMeridiemTime = (date: Date) => {
  const hour = date.getHours();
  const minute = String(date.getMinutes()).padStart(2, "0");
  const period = hour < 12 ? "오전" : "오후";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${period} ${hour12}:${minute}`;
};

/** 채팅 목록 시각: 오늘은 `오전 9:05`, 어제, 요일, 그 이전은 `M월 D일` */
export const formatChatListTime = (date: Date | null | undefined): string => {
  if (!date || Number.isNaN(date.getTime())) return "";
  const diffDays = Math.round(
    (startOfDay(new Date()).getTime() - startOfDay(date).getTime()) / DAY_MS,
  );
  if (diffDays === 0) return formatMeridiemTime(date);
  if (diffDays === 1) return "어제";
  if (diffDays > 1 && diffDays < DAYS_IN_WEEK) return WEEKDAYS[date.getDay()];
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
};

/** 말풍선 옆 시각. 규칙은 목록과 같다. */
export const formatChatBubbleTime = (dateStr: string | null | undefined): string =>
  dateStr ? formatChatListTime(new Date(dateStr)) : "";

/** 기관 이름으로 고르는 아바타 배경색 */
export const chatAvatarColorFor = (seed: string): string => {
  if (!seed) return AVATAR_COLORS[0];
  let hash = 0;
  for (const char of seed) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 2147483647;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
};

/** 이름 첫 글자. 비어 있으면 fallback */
export const firstChar = (text: string | null | undefined, fallback = "?"): string => {
  const trimmed = text?.trim() ?? "";
  return trimmed ? Array.from(trimmed)[0] : fallback;
};

interface StaffLabelSource {
  staff_profile?: { user_name?: string | null } | null;
  staff_role_label?: string | null;
}

/** 담당자 표기(`이름 직책`). 둘 다 없으면 빈 문자열 */
export const chatStaffLabel = (room: StaffLabelSource): string =>
  [room.staff_profile?.user_name, room.staff_role_label].filter(Boolean).join(" ");

/** 앱 채팅 목록 제목: `[학원명] 담당자`, 담당자가 없으면 학원명만 */
export const chatRoomTitle = (academyName: string, staffLabel: string): string =>
  staffLabel ? `[${academyName}] ${staffLabel}` : academyName;
