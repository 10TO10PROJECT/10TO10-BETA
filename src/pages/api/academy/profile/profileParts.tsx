// 학원 프로필 관리 탭들이 같이 쓰는 표시 부품
// (앱 core/ui/academy_profile 의 강사 행·강좌 카드·소식 행, EmptyMessageText, whenKeepingData).
import type { ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { User } from "lucide-react";
import AppTag from "@/components/app/AppTag";
import MaskIcon from "@/components/app/community/MaskIcon";
import { PostMetaRow } from "@/components/app/community/PostListTile";
import { apiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { AcademyAsync, AcademyErrorRetryView } from "@/pages/api/academy/shared";
import { NetworkImage } from "@/pages/api/explore/common";
import clockIcon from "@/assets/app/common/clock.png";
import studentIcon from "@/assets/app/common/ph-student.png";

/** 앱 AppTag(padding 8×3) + caption */
const SMALL_TAG_CLASS = "px-2 py-[3px] text-caption-ss font-medium";

/** 탭 가운데에 놓는 빈 상태 문구 (body1 · gray600) */
export const ProfileEmptyMessage = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-1 items-center justify-center px-5 py-10 text-center text-title-md text-app-gray-600">
    {children}
  </div>
);

interface ProfileTabListProps<T> {
  query: UseQueryResult<T[]>;
  errorMessage: string;
  emptyMessage: string;
  children: (items: T[]) => ReactNode;
}

/** 탭 목록의 로딩 · 오류(다시 시도) · 빈 안내 공통 처리. 다시 불러오는 동안에는 이전 목록을 유지한다. */
export function ProfileTabList<T>({ query, errorMessage, emptyMessage, children }: ProfileTabListProps<T>): ReactNode {
  return (
    <AcademyAsync
      query={query}
      error={(error) => (
        <AcademyErrorRetryView message={apiErrorMessage(error, errorMessage)} onRetry={() => void query.refetch()} />
      )}
    >
      {(items) => (items.length === 0 ? <ProfileEmptyMessage>{emptyMessage}</ProfileEmptyMessage> : children(items))}
    </AcademyAsync>
  );
}

interface AcademyNewsListItemProps {
  /** 제목 위 배지 문구. null 이면 숨긴다. */
  badge: string | null;
  title: string;
  body: string;
  /** 하단 메타 줄 (예: `학원명  |  3시간 전`) */
  meta: string;
  /** 좋아요 수. 있으면 메타 줄 뒤에 좋아요·댓글 수를 붙인다. */
  likeCount: number | null;
  commentCount: number;
  isLiked: boolean;
  onTap: () => void;
}

/** 앱 AcademyNewsListItem: 배지 · 제목(2줄) · 본문(2줄) · 메타 줄 */
export const AcademyNewsListItem = ({
  badge,
  title,
  body,
  meta,
  likeCount,
  commentCount,
  isLiked,
  onTap,
}: AcademyNewsListItemProps) => (
  // 메타 줄(PostMetaRow)에 버튼이 들어 있어 바깥을 button 으로 둘 수 없다(button 안의 button).
  <div
    role="button"
    tabIndex={0}
    onClick={onTap}
    onKeyDown={(event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      onTap();
    }}
    className="block w-full cursor-pointer px-5 py-4 text-left"
  >
    {badge !== null && <AppTag className={cn(SMALL_TAG_CLASS, "mb-2 text-app-gray-700")}>{badge}</AppTag>}
    <p className="line-clamp-2 break-words text-title-md font-semibold text-app-gray-900">{title}</p>
    {body !== "" && <p className="mt-1.5 line-clamp-2 break-words text-body-md text-app-gray-600">{body}</p>}
    {/* 좋아요·댓글 수는 표시만 한다. 눌러도 줄 전체 탭으로 넘어가게 포인터 이벤트를 끈다. */}
    <div className="pointer-events-none mt-2.5">
      {likeCount === null ? (
        <p className="truncate whitespace-pre text-body-sm text-app-gray-500">{meta}</p>
      ) : (
        <PostMetaRow texts={[meta]} likeCount={likeCount} commentCount={commentCount} isLiked={isLiked} />
      )}
    </div>
  </div>
);

interface AcademyTeacherListItemProps {
  imageUrl: string | null;
  name: string;
  /** 이름 옆 직책 태그. null 이면 숨긴다. */
  role: string | null;
  /** `• ` 를 붙여 나열할 이력 줄 */
  bullets: readonly string[];
  /** 없으면 눌리지 않는다. */
  onTap?: () => void;
}

/** 앱 AcademyTeacherListItem: 원형 사진(없으면 기본 아이콘) · 이름 · 직책 태그 · `•` 이력 줄 */
export const AcademyTeacherListItem = ({ imageUrl, name, role, bullets, onTap }: AcademyTeacherListItemProps) => {
  const content = (
    <>
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-app-gray-200 bg-app-gray-100">
        <NetworkImage url={imageUrl} placeholder={<User className="h-7 w-7 text-app-gray-400" />} />
      </div>
      <div className="ml-4 min-w-0 flex-1">
        <div className="flex items-center">
          <span className="min-w-0 break-words text-title-md font-medium text-app-gray-900">{name}</span>
          {role !== null && (
            <AppTag className="ml-2 shrink-0 bg-app-gray-100 text-caption-ss font-medium text-app-gray-800">
              {role}
            </AppTag>
          )}
        </div>
        {bullets.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1 text-body-md text-app-gray-800">
            {bullets.map((bullet, index) => (
              <span key={`${index}-${bullet}`}>• {bullet}</span>
            ))}
          </div>
        )}
      </div>
    </>
  );
  const className = "flex w-full items-start px-5 py-4 text-left";
  return onTap ? (
    <button type="button" onClick={onTap} className={className}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
};

/** 16px 아이콘 + body3 한 줄 */
const CourseInfoLine = ({ icon, text, className }: { icon: string; text: string; className: string }) => (
  <div className={cn("flex items-center", className)}>
    <MaskIcon src={icon} size={16} className="bg-app-gray-500" />
    <span className="ml-1 min-w-0 flex-1 text-body-sm text-app-gray-700">{text}</span>
  </div>
);

interface AcademyCourseCardProps {
  /** 강조 배경의 첫 칩 문구 (예: `모집중`) */
  status: string;
  tags: readonly string[];
  title: string;
  target: string;
  schedule: string;
  /** 수강료 문구. null 이면 구분선과 가격 줄을 숨긴다. */
  price: string | null;
  /** 없으면 눌리지 않는다. */
  onTap?: () => void;
}

/** 앱 AcademyCourseCard: 상태·태그 칩 · 강좌명 · 대상/일정 줄 · 월 수강료 */
export const AcademyCourseCard = ({ status, tags, title, target, schedule, price, onTap }: AcademyCourseCardProps) => {
  const content = (
    <>
      <div className="flex flex-wrap gap-2">
        <AppTag className={cn(SMALL_TAG_CLASS, "bg-[#AEEAFF] text-app-gray-800")}>{status}</AppTag>
        {tags.map((tag, index) => (
          <AppTag key={`${index}-${tag}`} className={cn(SMALL_TAG_CLASS, "text-app-gray-800")}>
            {tag}
          </AppTag>
        ))}
      </div>
      <p className="mt-2 break-words text-title-md font-semibold text-app-text">{title}</p>
      <CourseInfoLine icon={studentIcon} text={target} className="mt-2" />
      <CourseInfoLine icon={clockIcon} text={schedule} className="mt-1" />
      {price !== null && (
        <div className="mt-3 flex items-baseline border-t border-app-gray-100 pt-3">
          <span className="text-title-lg font-semibold text-app-gray-800">{price}</span>
          <span className="ml-1 text-body-sm text-app-gray-600">/월</span>
        </div>
      )}
    </>
  );
  const className = "block w-full rounded-lg border border-app-gray-100 bg-white p-4 text-left";
  return onTap ? (
    <button type="button" onClick={onTap} className={className}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
};
