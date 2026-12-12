// 앱 features/academy/presentation/theme/academy_tokens.dart: 학원(관리자) 화면 계열 전용 디자인 토큰.
// Tailwind 클래스로 쓸 때는 각 줄 주석의 `app-*` 이름을 쓴다(예: text-app-primary-dark, bg-app-mint).
// 대응 클래스가 없는 값은 `text-[#F07178]` 처럼 hex 로 쓰거나 style 에 이 상수를 넣는다.
import type { CSSProperties } from "react";

export const AcademyPalette = {
  /** 강조 텍스트/아이콘 — app-primary-dark */
  accent: "#2CC4A8",
  /** 강조 배경(연한 민트) — app-mint */
  accentBg: "#E6FAF5",
  /** 구분선/테두리 — app-gray-100 */
  line: "#ECEEF0",
  /** 기본 텍스트 — app-text */
  text: "#242628",
  /** 보조 텍스트 — app-gray-600 */
  textSub: "#6F7173",
  /** 흐린 텍스트(라벨) — app-gray-500 */
  textMuted: "#9B9B9B",
  /** 탭 인디케이터 — app-gray-900 */
  indicator: "#1A1A1A",
  /** 지도 플레이스홀더 배경 — app-blue-bg */
  mapBg: "#DFF5FF",
  /** 드래그 핸들 / 비활성 칩 테두리 — app-gray-300 */
  dragHandle: "#BABCBE",
  /** 원장 배지 배경 — app-coral-bg */
  ownerBadgeBg: "#FFF0EC",
  /** 원장 배지 텍스트 · 마감 임박 강조 — app-error-strong */
  ownerBadgeText: "#D12525",
  /** 마감 임박 등 주의 강조 (= ownerBadgeText) — app-error-strong */
  urgent: "#D12525",
  /** 모집중 배지 배경 — app-primary-70 */
  openBadgeBg: "#BDF5EA",
  /** 모집중 배지 텍스트 — app-primary-deep */
  openBadgeText: "#167D68",
  /** 대기 배지 배경 — app-yellow-bg */
  waitingBadgeBg: "#FFF9E5",
  /** 대기 배지 텍스트 — app-coral */
  waitingBadgeText: "#B94636",
  /** 예정 배지 배경 — app-blue-bg */
  upcomingBadgeBg: "#DFF5FF",
  /** 예정 배지 텍스트 — app-purple */
  upcomingBadgeText: "#6C43D0",
  /** 안읽음 배지·점 — app-favorite */
  unread: "#E52E2E",
  /** 안읽음 시각 텍스트 — app-error */
  unreadTime: "#EF4444",
  /** 파괴적 동작(삭제 등) 강조 — app-error */
  danger: "#EF4444",
  /** 바텀시트 드래그 핸들 — app-gray-100 */
  sheetHandle: "#ECEEF0",
  /** 바텀시트 메뉴 구분선 — app-gray-50 */
  sheetDivider: "#F5F5F5",
  /** 지점 태그 배경 — app-purple-bg */
  branchTagBg: "#F7F4FF",
  /** 지점 태그 텍스트 — app-purple */
  branchTagText: "#6C43D0",
  /** 집계 바 배경 — app-gray-50 */
  statsBg: "#F5F5F5",
  /** 좋아요 누른 하트. 앱 팔레트에 대응 단계가 없다 — text-[#F07178] */
  liked: "#F07178",
} as const;

/** 앱 AppColors 중 학원 화면이 자주 쓰는 값 (style 에 넣을 때). 클래스는 `app-*` 를 쓴다. */
export const AppColors = {
  white: "#FFFFFF",
  main: "#50E3C2",
  green2: "#4CCFB2",
  mint: "#E6FAF5",
  error: "#EF4444",
  gray50: "#F5F5F5",
  gray100: "#ECEEF0",
  gray200: "#D6D6D6",
  gray300: "#BABCBE",
  gray500: "#9B9B9B",
  gray600: "#6F7173",
  gray700: "#56585A",
  gray800: "#4A4A4A",
  gray900: "#1A1A1A",
} as const;

/** 사용자 아바타(이름 첫 글자) 배경·글자색 조합. 시안이 작성자마다 다른 색을 돌려 쓴다. */
export interface AcademyAvatarColor {
  background: string;
  foreground: string;
}

export const AcademyAvatarColors = {
  /** 민트. 학원 계정 기본색이다. */
  mint: { background: AcademyPalette.accentBg, foreground: AcademyPalette.accent },
  pink: { background: "#FCE7F3", foreground: "#9D174D" },
  blue: { background: "#DBEAFE", foreground: "#1D4ED8" },
  /** 보라 (= Purple/80 + Purple/30) */
  purple: { background: "#EEE8FE", foreground: "#5330A4" },
} as const satisfies Record<string, AcademyAvatarColor>;

const WIDE_TRACKING_SIZES: readonly number[] = [18, 28];
const WIDE_TRACKING_PX = -0.4;
const DEFAULT_TRACKING_PX = -0.2;

/** 앱 AppTextStyles.letterSpacingFor: 18·28px 만 -0.4, 나머지는 -0.2 */
export function letterSpacingFor(fontSize: number): number {
  return WIDE_TRACKING_SIZES.includes(fontSize) ? WIDE_TRACKING_PX : DEFAULT_TRACKING_PX;
}

/** Flutter FontWeight(w400~w700) 숫자 */
export type AcaFontWeight = 400 | 500 | 600 | 700;

/**
 * 앱 acaText(size, weight, color, {height}) 와 같은 글자 스타일을 style 객체로 돌려준다.
 * height 는 px 이 아니라 배율(줄 높이 = size × height)이다. 생략하면 글꼴 기본 줄 높이.
 * 예: `<span style={acaText(13, 600, AcademyPalette.text)}>`
 */
export function acaText(
  size: number,
  weight: AcaFontWeight,
  color: string,
  options: { height?: number } = {},
): CSSProperties {
  return {
    fontSize: size,
    fontWeight: weight,
    color,
    letterSpacing: letterSpacingFor(size),
    lineHeight: options.height ?? "normal",
  };
}
