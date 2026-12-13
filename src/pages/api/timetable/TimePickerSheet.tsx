// 앱 커스텀 휠 시간 선택기(오전/오후 · 시 · 분)의 웹 버전.
// 각 열을 세로로 굴리면 가운데 줄에 걸린 값이 선택되고, 값을 눌러도 선택된다.
import { useLayoutEffect, useRef, useState, type UIEvent } from "react";
import { cn } from "@/lib/utils";
import { BottomSheetFrame } from "./parts";
import { twoDigits, type TimeValue } from "./timeUtils";

const ITEM_HEIGHT_PX = 44;
const VISIBLE_ITEMS = 5;
const WHEEL_HEIGHT_PX = ITEM_HEIGHT_PX * VISIBLE_ITEMS;
/** 첫·마지막 값도 가운데 줄에 올 수 있게 두는 위아래 여백 */
const WHEEL_PADDING_PX = (WHEEL_HEIGHT_PX - ITEM_HEIGHT_PX) / 2;

const HOURS_PER_HALF_DAY = 12;
const MINUTES_PER_HOUR = 60;
const AM_INDEX = 0;
const PM_INDEX = 1;
/** 시 목록(01~12)에서 12가 있는 자리 */
const TWELVE_INDEX = HOURS_PER_HALF_DAY - 1;

const PERIOD_ITEMS: readonly string[] = ["오전", "오후"];
const HOUR_ITEMS: readonly string[] = Array.from({ length: HOURS_PER_HALF_DAY }, (_, index) => twoDigits(index + 1));
const MINUTE_ITEMS: readonly string[] = Array.from({ length: MINUTES_PER_HOUR }, (_, index) => twoDigits(index));

interface WheelSelection {
  periodIndex: number;
  hourIndex: number;
  minuteIndex: number;
}

function toSelection(time: TimeValue): WheelSelection {
  const hour12 = time.hour % HOURS_PER_HALF_DAY;
  return {
    periodIndex: time.hour >= HOURS_PER_HALF_DAY ? PM_INDEX : AM_INDEX,
    hourIndex: hour12 === 0 ? TWELVE_INDEX : hour12 - 1,
    minuteIndex: Math.min(Math.max(time.minute, 0), MINUTES_PER_HOUR - 1),
  };
}

function toTimeValue(selection: WheelSelection): TimeValue {
  const hour12 = selection.hourIndex === TWELVE_INDEX ? 0 : selection.hourIndex + 1;
  const hour = selection.periodIndex === AM_INDEX ? hour12 : hour12 + HOURS_PER_HALF_DAY;
  return { hour, minute: selection.minuteIndex };
}

interface WheelColumnProps {
  label: string;
  items: readonly string[];
  selectedIndex: number;
  onChange: (index: number) => void;
}

const WheelColumn = ({ label, items, selectedIndex, onChange }: WheelColumnProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const initialIndexRef = useRef(selectedIndex);

  // 처음 열릴 때 선택된 값을 가운데 줄에 맞춘다.
  useLayoutEffect(() => {
    if (containerRef.current) containerRef.current.scrollTop = initialIndexRef.current * ITEM_HEIGHT_PX;
  }, []);

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    const rawIndex = Math.round(event.currentTarget.scrollTop / ITEM_HEIGHT_PX);
    const index = Math.min(Math.max(rawIndex, 0), items.length - 1);
    if (index !== selectedIndex) onChange(index);
  };

  const scrollToIndex = (index: number) => {
    containerRef.current?.scrollTo({ top: index * ITEM_HEIGHT_PX, behavior: "smooth" });
  };

  return (
    <div
      ref={containerRef}
      role="listbox"
      aria-label={label}
      onScroll={handleScroll}
      className="flex-1 snap-y snap-mandatory overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{ height: WHEEL_HEIGHT_PX, paddingTop: WHEEL_PADDING_PX, paddingBottom: WHEEL_PADDING_PX }}
    >
      {items.map((item, index) => (
        <button
          key={item}
          type="button"
          role="option"
          aria-selected={index === selectedIndex}
          onClick={() => scrollToIndex(index)}
          className={cn(
            "flex w-full snap-center items-center justify-center text-title-md font-medium",
            index === selectedIndex ? "text-app-green2" : "text-app-gray-300",
          )}
          style={{ height: ITEM_HEIGHT_PX }}
        >
          {item}
        </button>
      ))}
    </div>
  );
};

interface TimePickerBodyProps {
  initialTime: TimeValue;
  onConfirm: (time: TimeValue) => void;
}

const TimePickerBody = ({ initialTime, onConfirm }: TimePickerBodyProps) => {
  const [selection, setSelection] = useState<WheelSelection>(() => toSelection(initialTime));

  return (
    <>
      <div className="relative mt-4" style={{ height: WHEEL_HEIGHT_PX }}>
        {/* 선택 영역: 가운데 줄 전체를 감싸는 테두리 */}
        <div
          className="pointer-events-none absolute inset-x-0 rounded-lg border border-app-green2"
          style={{ top: WHEEL_PADDING_PX, height: ITEM_HEIGHT_PX }}
        />
        <div className="relative flex">
          <WheelColumn
            label="오전/오후"
            items={PERIOD_ITEMS}
            selectedIndex={selection.periodIndex}
            onChange={(periodIndex) => setSelection((prev) => ({ ...prev, periodIndex }))}
          />
          <WheelColumn
            label="시"
            items={HOUR_ITEMS}
            selectedIndex={selection.hourIndex}
            onChange={(hourIndex) => setSelection((prev) => ({ ...prev, hourIndex }))}
          />
          <div className="flex w-6 items-center justify-center text-headline font-semibold text-app-green2">:</div>
          <WheelColumn
            label="분"
            items={MINUTE_ITEMS}
            selectedIndex={selection.minuteIndex}
            onChange={(minuteIndex) => setSelection((prev) => ({ ...prev, minuteIndex }))}
          />
        </div>
      </div>
      <button
        type="button"
        onClick={() => onConfirm(toTimeValue(selection))}
        className="mt-6 h-[52px] w-full rounded-lg bg-app-green2 text-title-md font-semibold text-white"
      >
        확인
      </button>
    </>
  );
};

interface TimePickerSheetProps {
  /** null 이면 닫힌 상태 */
  initialTime: TimeValue | null;
  onConfirm: (time: TimeValue) => void;
  onClose: () => void;
}

const TimePickerSheet = ({ initialTime, onConfirm, onClose }: TimePickerSheetProps) => (
  <BottomSheetFrame
    open={initialTime !== null}
    onOpenChange={(open) => !open && onClose()}
    label="시간 선택"
    showHandle={false}
    className="rounded-t-[20px] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-0"
  >
    {initialTime && <TimePickerBody initialTime={initialTime} onConfirm={onConfirm} />}
  </BottomSheetFrame>
);

export default TimePickerSheet;
