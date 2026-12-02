import type { ReactNode } from "react";
import { User } from "lucide-react";
import { cn } from "@/lib/utils";
import studentIcon from "@/assets/app/common/ph-student.png";
import clockIcon from "@/assets/app/common/clock.png";

/** 학원 프로필 탭바(Radix TabsList): 밑줄 탭, 하단 1px #ECEEF0 선 */
export const ACADEMY_TABS_LIST_CLASS =
  "flex h-auto w-full items-stretch justify-start rounded-none border-b border-app-gray-100 bg-white p-0 text-app-gray-900";

/** 학원 프로필 탭(Radix TabsTrigger): 14px · 선택 시 1.5px #1A1A1A 밑줄 */
export const ACADEMY_TABS_TRIGGER_CLASS =
  "-mb-px h-12 flex-1 gap-0 rounded-none border-b-[1.5px] border-transparent bg-transparent px-0 text-body-md font-normal text-app-gray-900 shadow-none " +
  "data-[state=active]:border-app-gray-900 data-[state=active]:bg-transparent data-[state=active]:font-medium data-[state=active]:text-app-gray-900 data-[state=active]:shadow-none";

interface AppMaskIconProps {
  src: string;
  className?: string;
}

/** 단색 PNG 아이콘을 현재 글자색으로 칠한다(앱 Image.asset color 와 같은 효과). */
export const AppMaskIcon = ({ src, className }: AppMaskIconProps) => (
  <span
    aria-hidden
    className={cn("inline-block shrink-0 bg-current", className)}
    style={{
      WebkitMaskImage: `url(${src})`,
      maskImage: `url(${src})`,
      WebkitMaskSize: "contain",
      maskSize: "contain",
      WebkitMaskRepeat: "no-repeat",
      maskRepeat: "no-repeat",
      WebkitMaskPosition: "center",
      maskPosition: "center",
    }}
  />
);

interface AcademyInfoRowProps {
  /** 앱 에셋 아이콘 경로 또는 임의 노드 */
  icon: string | ReactNode;
  children: ReactNode;
}

/** 앱 AcademyInfoRow: 20px 회색 아이콘 + 14px 본문, 좌우 20px·상하 4px */
export const AcademyInfoRow = ({ icon, children }: AcademyInfoRowProps) => (
  <div className="flex items-start px-5 py-1">
    <span className="flex h-5 w-5 shrink-0 items-center justify-center text-app-gray-500">
      {typeof icon === "string" ? <AppMaskIcon src={icon} className="h-5 w-5" /> : icon}
    </span>
    <div className="ml-2 min-w-0 flex-1 text-body-md text-app-gray-900">{children}</div>
  </div>
);

/** 앱 EmptyMessageText: 가운데 정렬 16px #6F7173 안내 */
export const AcademyEmptyMessage = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn("flex flex-1 items-center justify-center px-5 py-20 text-center", className)}>
    <p className="text-title-md text-app-gray-600">{children}</p>
  </div>
);

/** 이력·약력 문자열을 줄 단위 목록으로 나눈다(빈 줄 제외). */
export const splitBioLines = (bio: string | null | undefined): string[] =>
  (bio ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

interface AcademyTeacherItemProps {
  imageUrl?: string | null;
  name: string;
  /** 이름 옆 회색 태그(직책·등급) */
  role?: string | null;
  /** 이름 아래 한 줄 보조 문구(담당 과목) */
  caption?: string | null;
  /** `• ` 를 붙여 나열하는 이력 줄 */
  bullets?: string[];
  /** 오른쪽 끝 액션(수정·삭제·드래그 핸들) */
  trailing?: ReactNode;
  className?: string;
}

/** 앱 AcademyTeacherListItem: 48px 원형 사진 · 이름 · 직책 태그 · `•` 이력 줄 */
export const AcademyTeacherItem = ({
  imageUrl,
  name,
  role,
  caption,
  bullets = [],
  trailing,
  className,
}: AcademyTeacherItemProps) => (
  <div className={cn("flex items-start bg-white py-4 pl-5", trailing ? "pr-2" : "pr-5", className)}>
    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-app-gray-200 bg-app-gray-100">
      {imageUrl ? (
        <img src={imageUrl} alt={name} className="h-full w-full object-cover" />
      ) : (
        <User className="h-7 w-7 text-app-gray-400" strokeWidth={1.5} />
      )}
    </div>
    <div className="ml-4 min-w-0 flex-1">
      <div className="flex items-center">
        <h4 className="min-w-0 truncate text-title-md font-medium text-app-gray-900">{name}</h4>
        {role && (
          <span className="ml-2 shrink-0 rounded bg-app-gray-100 px-2 py-0.5 text-caption-ss font-medium text-app-gray-800">
            {role}
          </span>
        )}
      </div>
      {caption && <p className="mt-1 text-body-sm text-app-gray-600">{caption}</p>}
      {bullets.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {bullets.map((bullet, index) => (
            <span key={index} className="break-words text-body-md text-app-gray-800">
              • {bullet}
            </span>
          ))}
        </div>
      )}
    </div>
    {trailing && <div className="ml-1 flex shrink-0 items-center">{trailing}</div>}
  </div>
);

interface AcademyCourseCardProps {
  /** 하늘색 첫 칩 문구(모집중·마감) */
  status: string;
  tags?: string[];
  title: string;
  /** false면 회색으로 흐리게 표시(학부모 미노출 강좌) */
  active?: boolean;
  target?: string | null;
  schedule?: string | null;
  /** 대상·일정 줄 아래에 붙는 추가 정보 */
  extra?: ReactNode;
  /** 수강료 문구(예: 350,000원). 없으면 가격 줄을 숨긴다. */
  price?: string | null;
  /** 가격 줄 오른쪽 액션 */
  priceAction?: ReactNode;
  /** 제목 줄 오른쪽 액션(수정·더보기·드래그 핸들) */
  actions?: ReactNode;
  /** 카드 맨 아래(구분선 포함은 호출부가 정한다) */
  footer?: ReactNode;
}

const CourseInfoLine = ({ icon, text }: { icon: string; text: string }) => (
  <div className="flex items-start text-app-gray-500">
    <AppMaskIcon src={icon} className="mt-px h-4 w-4" />
    <p className="ml-1 min-w-0 flex-1 text-body-sm text-app-gray-700">{text}</p>
  </div>
);

/** 앱 AcademyCourseCard: 상태·태그 칩 · 강좌명 · 대상/일정 줄 · 월 수강료 */
export const AcademyCourseCard = ({
  status,
  tags = [],
  title,
  active = true,
  target,
  schedule,
  extra,
  price,
  priceAction,
  actions,
  footer,
}: AcademyCourseCardProps) => (
  <div
    className={cn(
      "rounded-lg border border-app-gray-100 p-4",
      active ? "bg-white" : "bg-app-gray-50",
    )}
  >
    <div className="flex items-start gap-2">
      <div className={cn("min-w-0 flex-1", !active && "opacity-60")}>
        <div className="flex flex-wrap gap-2">
          <span className="rounded bg-[#AEEAFF] px-2 py-[3px] text-caption-ss font-medium text-app-gray-800">
            {status}
          </span>
          {!active && (
            <span className="rounded bg-app-gray-200 px-2 py-[3px] text-caption-ss font-medium text-app-gray-800">
              비활성
            </span>
          )}
          {tags.map((tag, index) => (
            <span
              key={`${index}-${tag}`}
              className="rounded bg-app-gray-50 px-2 py-[3px] text-caption-ss font-medium text-app-gray-800"
            >
              {tag}
            </span>
          ))}
        </div>
        <h4 className="mt-2 break-words text-title-md font-semibold text-app-text">{title}</h4>
      </div>
      {actions && <div className="-mr-2 -mt-2 flex shrink-0 items-center">{actions}</div>}
    </div>
    <div className={cn(!active && "opacity-60")}>
      {target && (
        <div className="mt-2">
          <CourseInfoLine icon={studentIcon} text={target} />
        </div>
      )}
      {schedule && (
        <div className={target ? "mt-1" : "mt-2"}>
          <CourseInfoLine icon={clockIcon} text={schedule} />
        </div>
      )}
      {extra}
      {price && (
        <div className="mt-3 flex items-center justify-between border-t border-app-gray-100 pt-3">
          <p className="flex items-baseline">
            <span className="text-title-lg font-semibold text-app-gray-800">{price}</span>
            <span className="ml-1 text-body-sm text-app-gray-600">/월</span>
          </p>
          {priceAction}
        </div>
      )}
    </div>
    {footer}
  </div>
);
