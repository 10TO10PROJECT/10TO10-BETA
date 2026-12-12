// 앱 widgets/academy_form_widgets.dart 중 요일·시간 입력 부품.
import type { CSSProperties } from "react";
import { ChevronDown, Trash2, X } from "lucide-react";
import { weekdayLabels } from "@/lib/api/academyValueLabels";
import { cn } from "@/lib/utils";
import { AcademyPalette, AppColors, acaText } from "./tokens";

interface AcademyDayCircleProps {
  label: string;
  isSelected: boolean;
  onTap: () => void;
}

/** 요일 원형 토글 (34px · 선택 시 메인색 채움) */
export const AcademyDayCircle = ({ label, isSelected, onTap }: AcademyDayCircleProps) => (
  <button
    type="button"
    aria-pressed={isSelected}
    onClick={onTap}
    className={cn(
      "flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border text-[13px] leading-none",
      isSelected
        ? "border-app-main bg-app-main font-bold text-white"
        : "border-app-gray-300 bg-white font-medium text-app-gray-600",
    )}
  >
    {label}
  </button>
);

interface AcademyMintDayCircleProps extends AcademyDayCircleProps {
  /** 없으면 부모 너비에 맞춘 정사각형, 있으면 그 크기(px)로 고정 */
  size?: number;
  /** 웹 전용: 눌리지 않게 한다(AcademyMintDayRow 의 비활성 요일) */
  disabled?: boolean;
}

/** 요일 원형 토글 (민트 강조형: 선택 시 민트 배경 + 초록 테두리). 흰 배경·메인색 채움형은 AcademyDayCircle. */
export const AcademyMintDayCircle = ({ label, isSelected, onTap, size, disabled }: AcademyMintDayCircleProps) => (
  <button
    type="button"
    aria-pressed={isSelected}
    disabled={disabled}
    onClick={onTap}
    className={cn(
      "flex items-center justify-center rounded-full border text-body-sm font-semibold",
      size === undefined && "aspect-square w-full",
      isSelected ? "border-app-green2 bg-app-mint text-app-green2" : "border-transparent bg-app-gray-50 text-app-gray-500",
    )}
    style={size === undefined ? undefined : { width: size, height: size }}
  >
    {label}
  </button>
);

interface AcademyTimeFieldProps {
  label: string;
  value: string;
  onTap?: () => void;
  /** 테두리 색(hex). 기본 AcademyPalette.dragHandle */
  borderColor?: string;
  /** 값 글자 스타일. 생략하면 기본(14 · w500). 값이 비어 안내 문구를 보일 때 바꾼다. */
  valueStyle?: CSSProperties;
}

/** 시작/종료 시간 선택 필드 (라벨 12px + 높이 44 · radius 4 상자) */
export const AcademyTimeField = ({
  label,
  value,
  onTap,
  borderColor = AcademyPalette.dragHandle,
  valueStyle,
}: AcademyTimeFieldProps) => (
  <div className="flex min-w-0 flex-col items-start">
    <span style={acaText(12, 500, AcademyPalette.textSub)}>{label}</span>
    <button
      type="button"
      onClick={onTap}
      className="mt-1.5 flex h-11 w-full items-center rounded border bg-white pl-3.5 pr-3 text-left"
      style={{ borderColor }}
    >
      <span className="min-w-0 flex-1" style={valueStyle ?? acaText(14, 500, AcademyPalette.text)}>
        {value}
      </span>
      <ChevronDown size={16} color={AcademyPalette.textMuted} />
    </button>
  </div>
);

interface AcademyDayTimeBoxProps {
  selectedDays: ReadonlySet<string>;
  startTime: string;
  endTime: string;
  /** 요일 원을 누르면 해당 요일을 넘겨준다. 선택/해제는 호출부가 정한다. */
  onToggleDay: (day: string) => void;
  /** 없으면 삭제 아이콘은 자리만 지키고 눌리지 않는다(항목이 하나뿐이라 지울 수 없는 경우). */
  onDelete?: () => void;
  onPickStart?: () => void;
  onPickEnd?: () => void;
}

/** 요일 원 7개 + 시작/종료 시간 필드를 담은 박스. 운영시간·예약 가능 시간·강좌 시간표가 같은 규격을 쓴다. */
export const AcademyDayTimeBox = ({
  selectedDays,
  startTime,
  endTime,
  onToggleDay,
  onDelete,
  onPickStart,
  onPickEnd,
}: AcademyDayTimeBoxProps) => (
  <div className="w-full rounded-[10px] border border-app-gray-100 p-2.5">
    <div className="flex items-center">
      <span className="flex-1" style={acaText(12, 500, AcademyPalette.textSub)}>
        요일
      </span>
      <button
        type="button"
        aria-label="삭제"
        onClick={onDelete}
        disabled={!onDelete}
        className="flex h-6 w-6 items-center justify-center text-app-gray-500"
      >
        <Trash2 size={18} />
      </button>
    </div>
    <div className="mt-2.5 flex justify-between">
      {weekdayLabels.map((day) => (
        <AcademyDayCircle key={day} label={day} isSelected={selectedDays.has(day)} onTap={() => onToggleDay(day)} />
      ))}
    </div>
    <div className="mt-2.5 flex items-start gap-2.5">
      <div className="min-w-0 flex-1">
        <AcademyTimeField label="시작 시간" value={startTime} onTap={onPickStart} />
      </div>
      <div className="min-w-0 flex-1">
        <AcademyTimeField label="종료 시간" value={endTime} onTap={onPickEnd} />
      </div>
    </div>
  </div>
);

const DISABLED_DAY_OPACITY = 0.3;

interface AcademyMintDayRowProps {
  isSelected: (day: string) => boolean;
  onToggle: (day: string) => void;
  /** true 인 요일은 흐리게 두고 눌리지 않는다(다른 줄에서 이미 고른 요일 등). */
  isDisabled?: (day: string) => boolean;
}

/** 폭을 7등분한 민트 요일 원 한 줄 (원 사이 6px) */
export const AcademyMintDayRow = ({ isSelected, onToggle, isDisabled }: AcademyMintDayRowProps) => (
  <div className="flex gap-1.5">
    {weekdayLabels.map((day) => {
      const isOff = isDisabled?.(day) ?? false;
      return (
        <div key={day} className="min-w-0 flex-1" style={isOff ? { opacity: DISABLED_DAY_OPACITY } : undefined}>
          <AcademyMintDayCircle label={day} isSelected={isSelected(day)} disabled={isOff} onTap={() => onToggle(day)} />
        </div>
      );
    })}
  </div>
);

interface AcademyTimeRangeRowProps {
  startTime: string;
  endTime: string;
  onPickStart: () => void;
  onPickEnd: () => void;
  /** 있으면 오른쪽에 줄 삭제(X) 버튼을 둔다. */
  onDelete?: () => void;
}

/** 시작/종료 시간 필드 한 줄 (회색 테두리) */
export const AcademyTimeRangeRow = ({ startTime, endTime, onPickStart, onPickEnd, onDelete }: AcademyTimeRangeRowProps) => (
  <div className="flex items-center">
    <div className="min-w-0 flex-1">
      <AcademyTimeField borderColor={AppColors.gray100} label="시작 시간" value={startTime} onTap={onPickStart} />
    </div>
    <div className="ml-2.5 min-w-0 flex-1">
      <AcademyTimeField borderColor={AppColors.gray100} label="종료 시간" value={endTime} onTap={onPickEnd} />
    </div>
    {onDelete && (
      <button type="button" aria-label="시간대 삭제" onClick={onDelete} className="ml-2 pt-[18px] text-app-gray-500">
        <X size={20} />
      </button>
    )}
  </div>
);
