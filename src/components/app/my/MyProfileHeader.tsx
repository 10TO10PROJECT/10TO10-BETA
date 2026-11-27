import type { ReactNode } from "react";
import { ChevronRight, Pencil } from "lucide-react";
import personIcon from "@/assets/app/common/person.png";
import { cn } from "@/lib/utils";

interface MyProfileHeaderProps {
  imageUrl?: string | null;
  name: string;
  /** 이름 옆 회색 보조 문구(회원 유형, 이메일 등) */
  detail?: string;
  /** 사진이 없을 때 자리 표시 색. 학원 계정은 mint. */
  tone?: "gray" | "mint";
  /** 머리글을 눌렀을 때. 없으면 오른쪽 화살표를 숨긴다. */
  onClick?: () => void;
  /** 닉네임 수정 버튼. 없으면 숨긴다. */
  onEditName?: () => void;
  /** 화살표 왼쪽에 놓이는 요소(로그인 버튼, 라벨 등) */
  trailing?: ReactNode;
}

const personMaskStyle = {
  maskImage: `url(${personIcon})`,
  WebkitMaskImage: `url(${personIcon})`,
  maskSize: "contain",
  WebkitMaskSize: "contain",
  maskRepeat: "no-repeat",
  WebkitMaskRepeat: "no-repeat",
  maskPosition: "center",
  WebkitMaskPosition: "center",
} as const;

/** 앱 마이 탭 머리글: 54px 원형 사진 + 이름(18px SemiBold) + 보조 문구 + 화살표 */
const MyProfileHeader = ({
  imageUrl,
  name,
  detail,
  tone = "gray",
  onClick,
  onEditName,
  trailing,
}: MyProfileHeaderProps) => (
  <div
    role={onClick ? "button" : undefined}
    tabIndex={onClick ? 0 : undefined}
    onClick={onClick}
    onKeyDown={(event) => {
      if (onClick && event.target === event.currentTarget && event.key === "Enter") onClick();
    }}
    className={cn("flex items-center pb-2 pl-5 pr-4 pt-4", onClick && "cursor-pointer")}
  >
    <span
      className={cn(
        "flex h-[54px] w-[54px] shrink-0 items-center justify-center overflow-hidden rounded-full",
        tone === "mint" ? "bg-app-mint-light" : "bg-app-gray-100",
      )}
    >
      {imageUrl ? (
        <img src={imageUrl} alt="프로필 사진" className="h-full w-full object-cover" />
      ) : (
        <span
          aria-hidden
          className={cn("h-7 w-7", tone === "mint" ? "bg-app-mint" : "bg-app-gray-400")}
          style={personMaskStyle}
        />
      )}
    </span>
    <div className="ml-3.5 flex min-w-0 flex-1 items-center">
      <p className="min-w-0 truncate">
        <span className="text-title-lg font-semibold text-app-text">{name}</span>
        {detail && <span className="text-body-md text-app-gray-600">{`  ${detail}`}</span>}
      </p>
      {onEditName && (
        <button
          type="button"
          aria-label="닉네임 수정"
          onClick={(event) => {
            event.stopPropagation();
            onEditName();
          }}
          className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center text-app-gray-500"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
    {trailing && <div className="ml-2 shrink-0">{trailing}</div>}
    {onClick && <ChevronRight className="h-7 w-7 shrink-0 text-app-gray-800" strokeWidth={1.75} />}
  </div>
);

export default MyProfileHeader;
