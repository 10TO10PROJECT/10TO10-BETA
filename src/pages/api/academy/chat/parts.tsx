// 학원 채팅 화면들이 함께 쓰는 작은 부품 (앱 chat/widgets/academy_chat_room_avatar.dart ·
// core/ui/chat/chat_unread_badge.dart 의 점 표시).
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

interface AcademyChatProfileAvatarProps {
  imageUrl: string | null;
  size: number;
  /** 사진 대신 보여 줄 아바타(이니셜·기본 아바타) */
  fallback: ReactNode;
}

/** 학부모 프로필 사진 아바타. 주소가 없거나 사진을 불러오지 못하면(받는 동안에도) fallback 을 보여 준다. */
export const AcademyChatProfileAvatar = ({ imageUrl, size, fallback }: AcademyChatProfileAvatarProps) => {
  const url = imageUrl?.trim() ?? "";
  const [status, setStatus] = useState<"loading" | "loaded" | "failed">("loading");

  useEffect(() => {
    setStatus("loading");
  }, [url]);

  if (url.length === 0 || status === "failed") return <>{fallback}</>;
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      {status === "loading" && fallback}
      <img
        src={url}
        alt=""
        className="absolute inset-0 h-full w-full rounded-full object-cover"
        style={{ opacity: status === "loaded" ? 1 : 0 }}
        onLoad={() => setStatus("loaded")}
        onError={() => setStatus("failed")}
      />
    </span>
  );
};

interface ChatUnreadDotProps {
  /** 점 지름 */
  size?: number;
  /** 점 색(hex). 기본은 main */
  color?: string;
  /** 점 테두리 (아바타 위에 겹칠 때) */
  border?: string;
  className?: string;
}

const DEFAULT_DOT_SIZE = 8;
const DEFAULT_DOT_COLOR = "#50E3C2";

/** 개수 없이 점으로만 보여 주는 안읽음 표시 (앱 ChatUnreadBadge.dot) */
export const ChatUnreadDot = ({ size = DEFAULT_DOT_SIZE, color = DEFAULT_DOT_COLOR, border, className }: ChatUnreadDotProps) => {
  const style: CSSProperties = { width: size, height: size, backgroundColor: color, border, boxSizing: "border-box" };
  return <span role="img" aria-label="안 읽음" className={`inline-block shrink-0 rounded-full ${className ?? ""}`} style={style} />;
};
