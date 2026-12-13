// 앱 widgets/academy_branch_selection.dart(AcademyBranchSelector) · academy_branch_dropdown_list.dart ·
// academy_branch_selector_section.dart · home/widgets/academy_dropdown_item.dart
// 선택 상태(앱 AcademyBranchSelection mixin)는 academySession.tsx 의 useAcademyBranchSelection.
import type { MouseEvent, ReactNode } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

/** 화면 아무 곳이나 누르면 드롭다운을 닫는 화면 쪽 처리(AcademyPageFrame onClick)에 걸리지 않게 한다. */
const stopPropagation = (event: MouseEvent) => event.stopPropagation();

interface AcademyBranchSelectorProps {
  label: string;
  /** false 면 화살표를 숨긴다. 탭은 그대로 onTap 으로 넘기므로 드롭다운을 열지 말지는 화면이 정한다. */
  canSwitch: boolean;
  isOpen: boolean;
  onTap: () => void;
}

/** 47px 지점 선택기 (radius 14 · gray100 테두리 · 16px Medium) */
export const AcademyBranchSelector = ({ label, canSwitch, isOpen, onTap }: AcademyBranchSelectorProps) => (
  <button
    type="button"
    aria-expanded={canSwitch ? isOpen : undefined}
    onClick={(event) => {
      event.stopPropagation();
      onTap();
    }}
    className={cn(
      "box-border flex h-[47px] w-full shrink-0 items-center rounded-[14px] border border-app-gray-100 bg-white px-[18px] text-left",
      isOpen && "shadow-[0_4px_14px_rgba(0,0,0,0.08)]",
    )}
  >
    <span className="min-w-0 flex-1 truncate text-title-md font-medium text-app-gray-900">{label}</span>
    {canSwitch &&
      (isOpen ? (
        <ChevronUp size={22} className="shrink-0 text-app-gray-700" />
      ) : (
        <ChevronDown size={22} className="shrink-0 text-app-gray-700" />
      ))}
  </button>
);

interface AcademyDropdownItemProps {
  label: string;
  isSelected: boolean;
  onTap: () => void;
}

/** 드롭다운 목록 한 줄 (높이 47 · 선택된 항목에 강조색 체크) */
export const AcademyDropdownItem = ({ label, isSelected, onTap }: AcademyDropdownItemProps) => (
  <button
    type="button"
    role="option"
    aria-selected={isSelected}
    onClick={(event) => {
      event.stopPropagation();
      onTap();
    }}
    className="flex h-[47px] w-full items-center px-[18px] text-left"
  >
    <span className="min-w-0 flex-1 truncate text-title-md font-medium text-app-gray-900">{label}</span>
    <Check size={20} className={cn("shrink-0", isSelected ? "text-app-primary-dark" : "text-app-gray-200")} />
  </button>
);

interface AcademyBranchDropdownListProps {
  branches: readonly string[];
  selected: string;
  onSelect: (branch: string) => void;
}

/** 지점 선택 드롭다운 목록 (radius 14 · 그림자, 선택된 지점에 체크 표시) */
export const AcademyBranchDropdownList = ({ branches, selected, onSelect }: AcademyBranchDropdownListProps) => (
  <div
    role="listbox"
    onClick={stopPropagation}
    className="overflow-hidden rounded-[14px] bg-white shadow-[0_4px_16px_rgba(0,0,0,0.12)]"
  >
    {branches.map((branch) => (
      <AcademyDropdownItem key={branch} label={branch} isSelected={branch === selected} onTap={() => onSelect(branch)} />
    ))}
  </div>
);

interface AcademyBranchSelectorSectionProps {
  /** 선택기에 보일 문구이자 드롭다운에서 체크할 항목 */
  selected: string;
  branches: readonly string[];
  canSwitch: boolean;
  /** 드롭다운이 열려 있는지. 지점을 바꿀 수 없으면 열려 있어도 목록은 띄우지 않는다. */
  isOpen: boolean;
  /** 선택기를 눌렀을 때. 드롭다운을 열지 말지는 화면이 정한다. */
  onToggle: () => void;
  onSelect: (branch: string) => void;
  children: ReactNode;
}

/** 47px 지점 선택기 + 그 아래 children. 열려 있으면 지점 드롭다운을 선택기 8px 아래에 내용 위로 겹쳐 띄운다. */
export const AcademyBranchSelectorSection = ({
  selected,
  branches,
  canSwitch,
  isOpen,
  onToggle,
  onSelect,
  children,
}: AcademyBranchSelectorSectionProps) => (
  <div className="relative flex flex-col items-stretch">
    <AcademyBranchSelector label={selected} canSwitch={canSwitch} isOpen={isOpen} onTap={onToggle} />
    {children}
    {isOpen && canSwitch && (
      <div className="absolute inset-x-0 top-[55px] z-20">
        <AcademyBranchDropdownList branches={branches} selected={selected} onSelect={onSelect} />
      </div>
    )}
  </div>
);
