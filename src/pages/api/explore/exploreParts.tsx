// 탐색 화면(앱 explore_page.dart)의 표시용 부품.
import { useState } from "react";
import { ChevronDown, ChevronUp, GraduationCap } from "lucide-react";
import AppTag from "@/components/app/AppTag";
import MaskIcon from "@/components/app/community/MaskIcon";
import type { ExploreAcademy } from "@/lib/api/explore";
import { cn } from "@/lib/utils";
import { NetworkImage } from "./common";
import searchIcon from "@/assets/app/signup/search.png";
import likeIcon from "@/assets/app/community/like.png";
import likeFilledIcon from "@/assets/app/community/like-yes.png";
import brandLogo from "@/assets/app/common/mainlogo.png";
import listIcon from "@/assets/app/explore/menu.png";
import mapIcon from "@/assets/app/explore/map.png";

export const EXPLORE_CATEGORIES = ["전체", "국어", "수학", "영어", "과학", "코딩", "체육"] as const;
/** [EXPLORE_CATEGORIES] 와 같은 순서의 API 과목 값 */
export const EXPLORE_CATEGORY_SUBJECTS: readonly (string | null)[] = [
  null,
  "KOREAN",
  "MATH",
  "ENGLISH",
  "SCIENCE",
  "CODING",
  "ETC",
];

const TARGET_OPTIONS = ["유아", "초등학생", "중학생", "고등학생", "고3/N수", "기타"] as const;
export type TargetOption = (typeof TARGET_OPTIONS)[number];

const TARGET_GRADE_VALUES: Record<TargetOption, string> = {
  유아: "PRESCHOOL",
  초등학생: "ELEM_1",
  중학생: "MIDDLE_1",
  고등학생: "HIGH_1",
  "고3/N수": "N_YEAR",
  기타: "ETC",
};

export const targetGradeApiValue = (target: TargetOption | null): string | null =>
  target ? TARGET_GRADE_VALUES[target] : null;

interface SearchBarProps {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}

export const SearchBar = ({ value, placeholder, onChange }: SearchBarProps) => (
  <div className="mx-5 flex h-[50px] shrink-0 items-center rounded border border-app-gray-100 bg-white px-3">
    <MaskIcon src={searchIcon} size={24} className="bg-app-gray-400" />
    <input
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="ml-2 min-w-0 flex-1 bg-transparent text-body-md text-app-gray-900 outline-none placeholder:text-title-md placeholder:text-app-gray-400 [&::-webkit-search-cancel-button]:hidden"
    />
  </div>
);

interface CategoryChipsProps {
  selectedIndex: number;
  onChange: (index: number) => void;
}

/** 과목 밑줄 탭 (가로 스크롤) */
export const CategoryChips = ({ selectedIndex, onChange }: CategoryChipsProps) => (
  <div className="flex h-10 shrink-0 gap-3 overflow-x-auto border-b border-app-gray-200 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
    {EXPLORE_CATEGORIES.map((category, index) => {
      const selected = selectedIndex === index;
      return (
        <button
          key={category}
          type="button"
          onClick={() => onChange(index)}
          className={cn(
            "-mb-px shrink-0 border-b-2 px-[22px] text-body-md leading-[1.2] text-app-gray-900",
            selected ? "border-app-gray-900 font-semibold" : "border-transparent font-normal",
          )}
        >
          {category}
        </button>
      );
    })}
  </div>
);

export type AcademyView = "list" | "map";

const VIEW_ITEMS: readonly { view: AcademyView; label: string; icon: string }[] = [
  { view: "list", label: "목록", icon: listIcon },
  { view: "map", label: "지도", icon: mapIcon },
];

interface ViewToggleProps {
  value: AcademyView;
  onChange: (view: AcademyView) => void;
}

/** 목록 / 지도 뷰 토글 (아이콘 + 라벨 필) */
export const ViewToggle = ({ value, onChange }: ViewToggleProps) => (
  <div className="flex gap-1.5">
    {VIEW_ITEMS.map((item) => {
      const selected = item.view === value;
      return (
        <button
          key={item.view}
          type="button"
          aria-pressed={selected}
          onClick={() => onChange(item.view)}
          className={cn(
            "flex items-center gap-1 rounded-full px-3 py-0.5 text-body-md font-semibold",
            selected ? "bg-app-mint text-app-green2" : "bg-app-gray-50 text-app-gray-600",
          )}
        >
          <MaskIcon src={item.icon} size={16} className={selected ? "bg-app-green2" : "bg-app-gray-600"} />
          {item.label}
        </button>
      );
    })}
  </div>
);

interface TargetDropdownProps {
  selected: TargetOption | null;
  onChange: (target: TargetOption) => void;
}

/** 대상 필터 드롭다운 (유아·초등·중등·고등·고3/N수·기타) */
export const TargetDropdown = ({ selected, onChange }: TargetDropdownProps) => {
  const [open, setOpen] = useState(false);
  const Arrow = open ? ChevronUp : ChevronDown;

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((previous) => !previous)}
        className="flex items-center gap-0.5 text-body-sm font-medium text-app-gray-900"
      >
        {selected ?? "대상"}
        <Arrow className="h-[18px] w-[18px]" />
      </button>
      {open && (
        <>
          <button type="button" aria-label="닫기" className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} />
          <ul className="absolute right-0 top-full z-50 mt-1.5 w-[66px] divide-y divide-app-gray-100 overflow-hidden rounded-2xl bg-white shadow-[0_4px_16px_rgba(0,0,0,0.12)]">
            {TARGET_OPTIONS.map((option) => (
              <li key={option}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(option);
                    setOpen(false);
                  }}
                  className={cn(
                    "w-full whitespace-nowrap p-3 text-left text-body-sm text-app-gray-900",
                    selected === option ? "font-semibold" : "font-medium",
                  )}
                >
                  {option}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

interface PartnerBadgeProps {
  label: string;
  explanation: string | null;
}

/** 직접 가입 학원 배지. 설명은 툴팁으로 보여 준다. */
export const PartnerBadge = ({ label, explanation }: PartnerBadgeProps) => (
  <span
    title={explanation ?? undefined}
    className="inline-flex items-center gap-[3px] rounded border-[0.5px] border-app-primary-dark bg-app-mint px-[5px] py-0.5 text-body-sm font-medium text-app-gray-800"
  >
    <img src={brandLogo} alt="" className="h-3 w-3" />
    {label}
  </span>
);

interface BookmarkHeartProps {
  bookmarked: boolean;
  /** 찜하지 않았을 때의 색 (배경 클래스) */
  inactiveClassName: string;
}

/** 학원 찜 하트. 찜했으면 채워진 하트 에셋을 원래 색 그대로, 아니면 빈 하트를 지정한 색으로 그린다. */
export const BookmarkHeart = ({ bookmarked, inactiveClassName }: BookmarkHeartProps) =>
  bookmarked ? (
    <img src={likeFilledIcon} alt="" className="h-6 w-6" />
  ) : (
    <MaskIcon src={likeIcon} size={24} className={inactiveClassName} />
  );

interface AcademyListTileProps {
  item: ExploreAcademy;
  isBookmarked: boolean;
  onOpen: () => void;
  onBookmark: () => void;
}

export const AcademyListTile = ({ item, isBookmarked, onOpen, onBookmark }: AcademyListTileProps) => (
  // 글자 사이 빈 곳을 눌러도 상세로 가도록 카드 전체를 터치 영역으로 잡는다.
  <div
    role="button"
    tabIndex={0}
    onClick={onOpen}
    onKeyDown={(event) => {
      if (event.key === "Enter") onOpen();
    }}
    className="flex cursor-pointer items-start px-5 py-4"
  >
    <div className="flex h-[69px] w-[69px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-app-gray-100">
      <NetworkImage url={item.logoUrl} placeholder={<GraduationCap className="h-8 w-8 text-app-gray-400" />} />
    </div>
    <div className="ml-3 min-w-0 flex-1">
      <div className="flex items-center">
        <span className="truncate text-title-md font-medium text-app-text">{item.name}</span>
        {item.subjectLabel && (
          <span className="ml-1.5 shrink-0 text-body-sm text-app-gray-600">{item.subjectLabel}</span>
        )}
      </div>
      {(item.tags.length > 0 || item.badgeLabel) && (
        <div className="mt-[5px] flex flex-wrap gap-1">
          {item.badgeLabel && <PartnerBadge label={item.badgeLabel} explanation={item.badgeExplanation} />}
          {item.tags.map((tag) => (
            <AppTag key={tag} className="text-body-sm text-app-gray-800">
              {tag}
            </AppTag>
          ))}
        </div>
      )}
      <p className="mt-1.5 truncate text-body-sm text-app-gray-600">{item.address ?? ""}</p>
    </div>
    <button
      type="button"
      aria-label={isBookmarked ? "찜 해제" : "찜하기"}
      aria-pressed={isBookmarked}
      onClick={(event) => {
        event.stopPropagation();
        onBookmark();
      }}
      className="ml-1 shrink-0 p-1"
    >
      <BookmarkHeart bookmarked={isBookmarked} inactiveClassName="bg-app-gray-400" />
    </button>
  </div>
);

interface ConsultButtonProps {
  label: string;
  mint: boolean;
  onClick: (() => void) | null;
}

const ConsultButton = ({ label, mint, onClick }: ConsultButtonProps) => (
  <button
    type="button"
    disabled={!onClick}
    onClick={onClick ?? undefined}
    className={cn(
      "h-12 flex-1 rounded-lg border-[0.5px] text-title-md font-semibold",
      !onClick && "border-app-gray-100 bg-app-gray-50 text-app-gray-300",
      onClick && mint && "border-app-primary-dark bg-app-mint text-app-gray-700",
      onClick && !mint && "border-app-gray-300 bg-app-gray-50 text-app-gray-700",
    )}
  >
    {label}
  </button>
);

interface AcademyMapCardProps {
  academy: ExploreAcademy;
  isBookmarked: boolean;
  onDetail: () => void;
  onBookmark: () => void;
  /** null 이면 버튼을 막는다 (앱 상담을 제공하지 않는 학원) */
  onChat: (() => void) | null;
  onVisit: (() => void) | null;
}

/** 지도에서 마커를 눌렀을 때 아래에 뜨는 학원 카드 */
export const AcademyMapCard = ({ academy, isBookmarked, onDetail, onBookmark, onChat, onVisit }: AcademyMapCardProps) => (
  <div className="rounded-xl border border-app-gray-100 bg-white px-5 pb-4 pt-[22px] shadow-[0_2px_6px_rgba(0,0,0,0.12)]">
    <div className="flex items-start">
      <button type="button" onClick={onDetail} className="flex min-w-0 flex-1 items-start text-left">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-app-gray-50">
          <NetworkImage url={academy.logoUrl} placeholder={<img src={brandLogo} alt="" className="h-7 w-7" />} />
        </span>
        <span className="ml-2.5 min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <span className="text-title-lg font-semibold text-app-text">{academy.name}</span>
            {academy.badgeLabel && <PartnerBadge label={academy.badgeLabel} explanation={academy.badgeExplanation} />}
          </span>
          <span className="mt-2 block text-body-sm text-app-gray-600">{academy.address ?? ""}</span>
        </span>
      </button>
      <button
        type="button"
        aria-label={isBookmarked ? "찜 해제" : "찜하기"}
        aria-pressed={isBookmarked}
        onClick={onBookmark}
        className="ml-2 shrink-0"
      >
        <BookmarkHeart bookmarked={isBookmarked} inactiveClassName="bg-app-gray-500" />
      </button>
    </div>
    <div className="mt-5 flex gap-3">
      <ConsultButton label="채팅 상담" mint={false} onClick={onChat} />
      <ConsultButton label="방문 상담" mint onClick={onVisit} />
    </div>
  </div>
);
