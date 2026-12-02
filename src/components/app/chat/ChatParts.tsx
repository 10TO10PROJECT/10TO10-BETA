import type { CSSProperties, ReactNode } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import personIcon from "@/assets/app/common/person.png";
import { chatAvatarColorFor, firstChar } from "./chatFormat";

// cn()(tailwind-merge) 안에서는 text-title-md 같은 커스텀 글자 크기가 글자색 클래스와 충돌해 지워지므로
// cn() 을 거치는 글자 크기는 text-[16px] 처럼 임의 값으로 쓴다.

interface TintedIconProps {
  src: string;
  size: number;
  /** 색은 bg-* 클래스로 준다 */
  className?: string;
}

/** 앱의 색 입힌 PNG 아이콘(Image.asset color:)과 같은 표현 */
export const TintedIcon = ({ src, size, className }: TintedIconProps) => {
  const mask = `url(${src}) center / contain no-repeat`;
  const style: CSSProperties = { width: size, height: size, WebkitMask: mask, mask };
  return <span aria-hidden className={cn("inline-block shrink-0", className)} style={style} />;
};

interface ChatAvatarProps {
  /** 색과 이니셜을 정하는 이름(학원명) */
  name: string;
  imageUrl?: string | null;
  size?: number;
  /** 1px 회색 테두리(선택 화면용) */
  bordered?: boolean;
  /** 이니셜 글자 크기 */
  fontSize?: number;
}

/** 학부모 채팅 목록 아바타: 로고가 없으면 이름 색 원 + 흰 이니셜 */
export const ChatAvatar = ({ name, imageUrl, size = 48, bordered, fontSize = 18 }: ChatAvatarProps) => (
  <div
    className={cn(
      "flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold text-white",
      bordered && "box-content border border-app-gray-100",
    )}
    style={{ width: size, height: size, fontSize, backgroundColor: chatAvatarColorFor(name) }}
  >
    {imageUrl ? (
      <img src={imageUrl} alt={name} className="h-full w-full object-cover" />
    ) : (
      firstChar(name)
    )}
  </div>
);

interface AcademyParentAvatarProps {
  name?: string | null;
  size?: number;
}

/** 학원 채팅 탭 아바타: 흰 원 + 회색 테두리 + 이니셜(없으면 사람 아이콘) */
export const AcademyParentAvatar = ({ name, size = 48 }: AcademyParentAvatarProps) => {
  const initial = firstChar(name, "");
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full border border-app-gray-100 bg-white text-title-md font-semibold text-app-gray-700"
      style={{ width: size, height: size }}
    >
      {initial || <TintedIcon src={personIcon} size={size * 0.54} className="bg-app-gray-300" />}
    </div>
  );
};

interface AcademyInitialAvatarProps {
  name?: string | null;
  size: number;
  fontSize: number;
}

/** 학원 화면의 민트 원 이니셜 아바타 */
export const AcademyInitialAvatar = ({ name, size, fontSize }: AcademyInitialAvatarProps) => (
  <div
    className="flex shrink-0 items-center justify-center rounded-full bg-app-mint font-bold text-app-primary-dark"
    style={{ width: size, height: size, fontSize }}
  >
    {firstChar(name, "")}
  </div>
);

/** 안 읽은 개수 알약 */
export const ChatUnreadBadge = ({ count }: { count: number }) => (
  <span className="inline-flex min-w-[22px] shrink-0 items-center justify-center rounded-[11px] bg-app-main px-[7px] py-0.5 text-[12px] font-semibold leading-[1.2] text-white">
    {count}
  </span>
);

interface ChatRoomRowProps {
  avatar: ReactNode;
  title: string;
  time: string;
  preview: string;
  unreadCount?: number;
  onClick: () => void;
  /** 아바타를 위쪽에 맞춘다(학부모 목록) */
  alignTop?: boolean;
  titleClassName?: string;
}

/** 앱 ChatRoomListTile: 아바타 · 제목 · 시각 · 미리보기 · 안 읽음 배지 */
export const ChatRoomRow = ({
  avatar,
  title,
  time,
  preview,
  unreadCount = 0,
  onClick,
  alignTop,
  titleClassName,
}: ChatRoomRowProps) => (
  <button
    type="button"
    onClick={onClick}
    className={cn("flex w-full gap-3.5 px-5 py-3 text-left", alignTop ? "items-start" : "items-center")}
  >
    {avatar}
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-2">
        <p className={cn("min-w-0 flex-1 truncate text-[16px] font-medium leading-[21px] text-app-text", titleClassName)}>
          {title}
        </p>
        <span className="shrink-0 text-body-sm text-app-gray-600">{time}</span>
      </div>
      <div className="mt-0.5 flex items-center gap-2">
        <p className="min-w-0 flex-1 truncate text-body-sm font-medium text-app-gray-600">{preview}</p>
        {unreadCount > 0 && <ChatUnreadBadge count={unreadCount} />}
      </div>
    </div>
  </button>
);

/** 앱 SelectionCheckBox: 22px 사각 체크박스 */
export const SelectionCheckBox = ({ selected }: { selected: boolean }) => (
  <span
    className={cn(
      "flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-md border-[1.5px] transition-colors",
      selected ? "border-app-main bg-app-main" : "border-app-gray-200 bg-white",
    )}
  >
    {selected && <Check className="h-4 w-4 text-white" strokeWidth={2.5} />}
  </span>
);

interface OutlinedPillButtonProps {
  label: string;
  onClick: () => void;
}

/** 앱 OutlinedPillButton: 테두리만 있는 작은 알약 버튼 */
export const OutlinedPillButton = ({ label, onClick }: OutlinedPillButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    className="shrink-0 rounded-[14px] border border-app-gray-200 px-3 py-1 text-body-sm font-medium text-app-gray-600"
  >
    {label}
  </button>
);

/** 화면 가운데 로딩 표시 */
export const ChatLoading = ({ className }: { className?: string }) => (
  <div className={cn("flex min-h-screen items-center justify-center bg-app-shell", className)}>
    <div className="h-7 w-7 animate-spin rounded-full border-2 border-app-gray-100 border-t-app-green2" />
  </div>
);
