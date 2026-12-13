// 앱 widgets/academy_form_widgets.dart 중 폼 틀·칩·입력 부품.
import { useLayoutEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { AcademyDashedBorder } from "./AcademyDashedBorder";
import { AcademyPalette, AppColors, acaText, type AcaFontWeight } from "./tokens";

type InputMode = HTMLAttributes<HTMLInputElement>["inputMode"];

interface AcademyFormSectionProps {
  title: string;
  children: ReactNode;
  /** 제목과 내용 사이 간격(px). 설명회 폼 8, 그 밖의 폼 10 */
  gap?: number;
}

/** 폼 항목 묶음: 제목(13 · w600) + gap + children */
export const AcademyFormSection = ({ title, children, gap = 10 }: AcademyFormSectionProps) => (
  <div className="flex flex-col items-stretch">
    <span style={{ ...acaText(13, 600, AcademyPalette.text), marginBottom: gap }}>{title}</span>
    {children}
  </div>
);

type FieldBoxAlignment = "centerLeft" | "center" | "centerRight";

const FIELD_BOX_ALIGNMENT_CLASS: Record<FieldBoxAlignment, string> = {
  centerLeft: "items-center justify-start",
  center: "items-center justify-center",
  centerRight: "items-center justify-end",
};

interface AcademyFieldBoxProps {
  children: ReactNode;
  /** 상자 높이(px). 기본 46 */
  height?: number;
  /** 좌우 여백(px). 기본 14 */
  horizontalPadding?: number;
  /** 자식 정렬. 생략하면 자식이 박스를 그대로 채운다. */
  alignment?: FieldBoxAlignment;
  /** 주면 탭 가능한 선택 필드가 된다. */
  onTap?: () => void;
  /** 테두리 색(hex). 기본 AcademyPalette.dragHandle */
  borderColor?: string;
}

/** 입력 요소를 감싸는 테두리 박스 (radius 4). 설명회 폼 46/14, 기본정보 편집은 AcademyFieldBoxCompact. */
export const AcademyFieldBox = ({
  children,
  height = 46,
  horizontalPadding = 14,
  alignment,
  onTap,
  borderColor = AcademyPalette.dragHandle,
}: AcademyFieldBoxProps) => (
  <div
    role={onTap ? "button" : undefined}
    tabIndex={onTap ? 0 : undefined}
    onClick={onTap}
    onKeyDown={onTap ? (event) => event.key === "Enter" && onTap() : undefined}
    className={cn(
      "box-border flex w-full rounded border",
      alignment ? FIELD_BOX_ALIGNMENT_CLASS[alignment] : "items-stretch [&>*]:min-w-0 [&>*]:flex-1",
      onTap && "cursor-pointer",
    )}
    style={{ height, paddingLeft: horizontalPadding, paddingRight: horizontalPadding, borderColor }}
  >
    {children}
  </div>
);

/** 앱 AcademyFieldBox.compact: 기본정보 편집 시안 규격 (높이 44 · 좌우 12 · 왼쪽 정렬) */
export const AcademyFieldBoxCompact = ({
  children,
  onTap,
  borderColor,
}: Pick<AcademyFieldBoxProps, "children" | "onTap" | "borderColor">) => (
  <AcademyFieldBox height={44} horizontalPadding={12} alignment="centerLeft" onTap={onTap} borderColor={borderColor}>
    {children}
  </AcademyFieldBox>
);

interface AcademyDashedButtonProps {
  label: string;
  onTap: () => void;
  /** 기본은 + 아이콘. 바꾸려면 iconSize·foreground 를 반영한 아이콘 노드를 준다. */
  icon?: ReactNode;
  height?: number;
  /** 아이콘/글자 색(hex) — 시안에 따라 민트 또는 회색 */
  foreground?: string;
  /** 점선 테두리 색(hex) */
  borderColor?: string;
  dashLength?: number;
  gapLength?: number;
  iconSize?: number;
  fontWeight?: AcaFontWeight;
  fontSize?: number;
}

/** 점선 테두리 추가 버튼 ('시간대 추가', '채널 추가' 등) */
export const AcademyDashedButton = ({
  label,
  onTap,
  icon,
  height = 44,
  foreground = AcademyPalette.accent,
  borderColor = AcademyPalette.dragHandle,
  dashLength = 4,
  gapLength = 4,
  iconSize = 15,
  fontWeight = 500,
  fontSize = 14,
}: AcademyDashedButtonProps) => (
  <AcademyDashedBorder color={borderColor} radius={10} strokeWidth={1.5} dashLength={dashLength} gapLength={gapLength}>
    <button type="button" onClick={onTap} className="flex w-full items-center justify-center gap-1.5" style={{ height }}>
      {icon ?? <Plus size={iconSize} color={foreground} />}
      <span style={acaText(fontSize, fontWeight, foreground)}>{label}</span>
    </button>
  </AcademyDashedBorder>
);

interface AcademySaveBarProps {
  label: string;
  onTap: () => void;
  /** false 면 회색 비활성 상태로 그리고 탭에 반응하지 않는다. */
  enabled?: boolean;
}

/** 하단 고정 저장 바 (높이 56 버튼 · 위 1px 선). 화면 틀(세로 flex)의 마지막에 두면 화면 아래에 붙는다. */
export const AcademySaveBar = ({ label, onTap, enabled = true }: AcademySaveBarProps) => (
  <div className="sticky bottom-0 z-30 mt-auto w-full border-t border-app-gray-100 bg-white px-4 pb-10 pt-3">
    <button
      type="button"
      disabled={!enabled}
      onClick={onTap}
      className={cn(
        "flex h-14 w-full items-center justify-center rounded-lg text-[18px] font-semibold tracking-[-0.4px]",
        enabled ? "bg-app-main text-white" : "bg-app-gray-100 text-app-gray-500",
      )}
    >
      {label}
    </button>
  </div>
);

/**
 * 앱 academyBorderlessDecoration: 테두리·배경이 없는 입력 클래스. 감싸는 박스(AcademyFieldBox)가 테두리를 그린다.
 * 글자 크기·색은 함께 쓰는 클래스나 style 로 정한다.
 */
export const ACADEMY_BORDERLESS_INPUT_CLASS =
  "w-full min-w-0 border-0 bg-transparent p-0 outline-none placeholder:text-app-gray-500 focus:outline-none focus:ring-0";

interface AcademySmallChipProps {
  label: string;
  labelStyle: CSSProperties;
  /** 배경색(hex) */
  color: string;
  /** 테두리 색(hex). 없으면 테두리 없음 */
  borderColor?: string;
  onTap: () => void;
}

/** 높이 20px 작은 칩의 공통 틀. 배경·테두리·글자 스타일만 시안마다 다르다. */
export const AcademySmallChip = ({ label, labelStyle, color, borderColor, onTap }: AcademySmallChipProps) => (
  <button
    type="button"
    onClick={onTap}
    className="box-border inline-flex h-5 shrink-0 items-center justify-center whitespace-nowrap rounded px-2"
    style={{ backgroundColor: color, border: borderColor ? `1px solid ${borderColor}` : undefined }}
  >
    <span style={labelStyle}>{label}</span>
  </button>
);

interface AcademyFormChipProps {
  label: string;
  isSelected: boolean;
  onTap: () => void;
  /** 선택 시 테두리 색(hex). 기본 green2 */
  selectedBorderColor?: string;
  /** 선택 시 글자 색(hex). 기본 gray800 */
  selectedLabelColor?: string;
}

/** 선택형 작은 칩 (선택 시 민트 배경 + 테두리) */
export const AcademyFormChip = ({
  label,
  isSelected,
  onTap,
  selectedBorderColor = AppColors.green2,
  selectedLabelColor = AppColors.gray800,
}: AcademyFormChipProps) => (
  <AcademySmallChip
    label={label}
    onTap={onTap}
    color={isSelected ? AppColors.mint : AppColors.gray50}
    borderColor={isSelected ? selectedBorderColor : undefined}
    labelStyle={acaText(11, 500, isSelected ? selectedLabelColor : AcademyPalette.textSub)}
  />
);

/** `+ 직접 입력` 같은 흰 배경 액션 칩 */
export const AcademyActionChip = ({ label, onTap }: { label: string; onTap: () => void }) => (
  <AcademySmallChip
    label={label}
    onTap={onTap}
    color={AppColors.white}
    borderColor={AppColors.gray200}
    labelStyle={acaText(11, 500, AcademyPalette.textSub)}
  />
);

interface AcademyTextBoxProps {
  /** 앱의 controller 대신 값과 변경 콜백을 받는다. 입력 제한(inputFormatters)은 onChange 에서 걸러 넣는다. */
  value: string;
  onChange: (value: string) => void;
  hintText: string;
  /** 앱 keyboardType 에 해당 (numeric · tel · url · email 등) */
  inputMode?: InputMode;
  maxLength?: number;
  id?: string;
}

/** 테두리 박스(높이 46 · gray100) 안의 한 줄 텍스트 입력 (14px) */
export const AcademyTextBox = ({ value, onChange, hintText, inputMode, maxLength, id }: AcademyTextBoxProps) => (
  <AcademyFieldBox borderColor={AppColors.gray100} alignment="centerLeft">
    <input
      id={id}
      type="text"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={hintText}
      inputMode={inputMode}
      maxLength={maxLength}
      className={ACADEMY_BORDERLESS_INPUT_CLASS}
      style={acaText(14, 400, AcademyPalette.text)}
    />
  </AcademyFieldBox>
);

const COMPACT_INPUT_FONT_SIZE = 13.5;

interface AcademyCompactInputProps {
  value: string;
  onChange: (value: string) => void;
  hintText: string;
  inputMode?: InputMode;
  /** 1(기본)이면 한 줄 입력. null 이면 줄 수 제한 없이 내용만큼 늘어난다. */
  maxLines?: number | null;
  /** 여러 줄 입력의 최소 줄 수 */
  minLines?: number;
  /** 줄 높이 배율. 여러 줄 입력에서만 지정한다. */
  height?: number;
  maxLength?: number;
  id?: string;
}

/** 프로필 폼 시안(13.5px) 테두리 없는 텍스트 입력. 감싸는 박스는 호출부가 정한다. */
export const AcademyCompactInput = ({
  value,
  onChange,
  hintText,
  inputMode,
  maxLines = 1,
  minLines,
  height,
  maxLength,
  id,
}: AcademyCompactInputProps) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const style = acaText(COMPACT_INPUT_FONT_SIZE, 400, AcademyPalette.text, { height });

  // 여러 줄 입력은 내용 높이에 맞춰 늘린다(앱 TextField 의 minLines~maxLines 동작).
  useLayoutEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }, [value]);

  if (maxLines === 1) {
    return (
      <input
        id={id}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={hintText}
        inputMode={inputMode}
        maxLength={maxLength}
        className={ACADEMY_BORDERLESS_INPUT_CLASS}
        style={style}
      />
    );
  }
  return (
    <textarea
      ref={textareaRef}
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={hintText}
      inputMode={inputMode}
      maxLength={maxLength}
      rows={minLines ?? 1}
      className={cn(ACADEMY_BORDERLESS_INPUT_CLASS, "block resize-none overflow-hidden")}
      style={style}
    />
  );
};
