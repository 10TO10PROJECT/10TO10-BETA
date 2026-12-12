// 채팅 목록 한 줄의 스와이프 동작 (앱 ChatSwipeTile).
// 오른쪽으로 밀면 알림·고정, 왼쪽으로 밀면 채팅방 나가기 버튼이 드러난다.
// 한 번에 하나만 열리도록 열림 여부(isOpen)는 목록 쪽에서 관리한다.
// 마우스를 쓰는 기기에서는 행 오른쪽 더보기(⋯) 버튼으로 같은 동작 메뉴를 연다.
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import alarmIcon from "@/assets/app/chat/alarm.png";
import pinIcon from "@/assets/app/chat/pin.png";
import { cn } from "@/lib/utils";

const ACTION_WIDTH = 60;
const LEAVE_WIDTH = 60;
const MAX_RIGHT = ACTION_WIDTH * 2;
const MAX_LEFT = LEAVE_WIDTH;
/** 이 비율 이상 밀면 열린 채로 붙는다 */
const SNAP_RATIO = 0.35;
/** 이만큼 움직여야 가로 끌기로 본다 */
const DRAG_START_PX = 8;

interface ChatSwipeRowProps {
  children: ReactNode;
  isOpen: boolean;
  isAlarmOn: boolean;
  isPinned: boolean;
  onOpen: () => void;
  onClose: () => void;
  onTap: () => void;
  onToggleAlarm: () => void;
  onTogglePin: () => void;
  onLeave: () => void;
}

interface DragState {
  startX: number;
  startY: number;
  startOffset: number;
  active: boolean;
}

const clampOffset = (value: number): number => Math.min(MAX_RIGHT, Math.max(-MAX_LEFT, value));

const ChatSwipeRow = (props: ChatSwipeRowProps) => {
  const { children, isOpen, isAlarmOn, isPinned, onOpen, onClose, onTap, onToggleAlarm, onTogglePin, onLeave } = props;
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<DragState | null>(null);
  const offsetRef = useRef(0);
  const suppressClickRef = useRef(false);

  const moveTo = (value: number) => {
    offsetRef.current = value;
    setOffset(value);
  };

  // 다른 줄이 열리거나 목록이 닫으라고 하면 제자리로 돌아간다.
  useEffect(() => {
    if (!isOpen && offsetRef.current !== 0) moveTo(0);
  }, [isOpen]);

  const snap = () => {
    const current = offsetRef.current;
    if (current > MAX_RIGHT * SNAP_RATIO) {
      onOpen();
      moveTo(MAX_RIGHT);
    } else if (current < -MAX_LEFT * SNAP_RATIO) {
      onOpen();
      moveTo(-MAX_LEFT);
    } else {
      onClose();
      moveTo(0);
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragRef.current = { startX: event.clientX, startY: event.clientY, startOffset: offsetRef.current, active: false };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.active) {
      if (Math.abs(dx) < DRAG_START_PX && Math.abs(dy) < DRAG_START_PX) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        // 세로 스크롤이면 끌기로 보지 않는다.
        dragRef.current = null;
        return;
      }
      dragRef.current = { ...drag, active: true };
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
      if (!isOpen) onOpen();
    }
    moveTo(clampOffset(drag.startOffset + dx));
  };

  const handlePointerEnd = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag?.active) return;
    setDragging(false);
    // 끌기를 끝내며 생기는 click 으로 방에 들어가지 않게 한다.
    suppressClickRef.current = true;
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);
    snap();
  };

  const handleTap = () => {
    if (suppressClickRef.current) return;
    if (offsetRef.current !== 0) {
      onClose();
      moveTo(0);
      return;
    }
    onTap();
  };

  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-0 flex">
        <button
          type="button"
          aria-label={isAlarmOn ? "알림 끄기" : "알림 켜기"}
          onClick={onToggleAlarm}
          className="flex h-full items-center justify-center bg-app-mint"
          style={{ width: ACTION_WIDTH }}
        >
          <img src={alarmIcon} alt="" className="h-6 w-6" />
        </button>
        <button
          type="button"
          aria-label={isPinned ? "고정 해제" : "상단 고정"}
          onClick={onTogglePin}
          className="flex h-full items-center justify-center bg-[#DFF5FF]"
          style={{ width: ACTION_WIDTH }}
        >
          <img src={pinIcon} alt="" className="h-6 w-6" />
        </button>
        <div className="flex-1" />
        <button
          type="button"
          onClick={onLeave}
          className="flex h-full items-center justify-center whitespace-pre-line bg-[#FFEFEF] text-center text-[12px] font-semibold leading-[1.3] text-[#FF7A66]"
          style={{ width: LEAVE_WIDTH }}
        >
          {"채팅방\n나가기"}
        </button>
      </div>

      <div
        className={cn("relative flex touch-pan-y select-none items-center bg-white", !dragging && "transition-transform duration-200 ease-out")}
        style={{ transform: `translateX(${offset}px)` }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        <div
          role="button"
          tabIndex={0}
          className="min-w-0 flex-1 cursor-pointer"
          onClick={handleTap}
          onKeyDown={(event) => {
            if (event.key === "Enter") handleTap();
          }}
        >
          {children}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="더보기"
              onPointerDown={(event) => event.stopPropagation()}
              className="mr-2 hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-app-gray-600 hover:bg-app-gray-50 [@media(hover:hover)]:flex"
            >
              <MoreHorizontal className="h-5 w-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onToggleAlarm}>{isAlarmOn ? "알림 끄기" : "알림 켜기"}</DropdownMenuItem>
            <DropdownMenuItem onSelect={onTogglePin}>{isPinned ? "고정 해제" : "상단 고정"}</DropdownMenuItem>
            <DropdownMenuItem className="text-app-error focus:text-app-error" onSelect={onLeave}>
              채팅방 나가기
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};

export default ChatSwipeRow;
