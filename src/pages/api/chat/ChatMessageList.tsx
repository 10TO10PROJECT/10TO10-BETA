// 채팅방 메시지 목록 (앱 ChatMessageListView). 최신이 아래에 오고, 맨 위 근처로 올리거나
// 위로 끌면 이전 메시지를 불러와 보던 위치를 유지한 채 위에 붙인다.
// 상태는 controller 가 갖고, 이 부품은 스크롤과 그리기만 맡는다.
import { useEffect, useLayoutEffect, useRef, type TouchEvent, type WheelEvent } from "react";
import type { ChatMessage } from "@/lib/api/chatMessages";
import type { ChatRoomController } from "./chatRoomController";
import ChatMessageItem from "./ChatMessageItem";
import { SmallSpinner } from "./parts";

/** 이 거리 안에 들어오면 맨 위(이전 메시지)·맨 아래(새 메시지)로 본다. */
const EDGE_THRESHOLD_PX = 80;

interface ChatMessageListProps {
  controller: ChatRoomController;
  messages: readonly ChatMessage[];
  isLoadingMore: boolean;
  fallbackSenderName: string;
  logoUrl: string | null;
  onTap: () => void;
}

const ChatMessageList = ({ controller, messages, isLoadingMore, fallbackSenderName, logoUrl, onTap }: ChatMessageListProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  /** 다음에 그려진 뒤 맨 아래로 옮길지. 처음에는 맨 아래에서 시작한다. */
  const pendingBottom = useRef(true);
  const previous = useRef<{ firstId: number | null; scrollHeight: number }>({ firstId: null, scrollHeight: 0 });
  const touchStartY = useRef<number | null>(null);

  useEffect(() => {
    const jumpToBottom = () => {
      const element = scrollRef.current;
      if (element) element.scrollTop = element.scrollHeight;
    };
    const bridge = {
      isNearBottom: () => {
        const element = scrollRef.current;
        if (!element) return true;
        return element.scrollHeight - element.clientHeight - element.scrollTop <= EDGE_THRESHOLD_PX;
      },
      // 새 메시지가 그려진 뒤에 옮겨야 하므로 표시만 해 두고, 이미 그려졌을 때를 위해 다음 프레임에도 옮긴다.
      scrollToBottom: () => {
        pendingBottom.current = true;
        window.requestAnimationFrame(jumpToBottom);
      },
    };
    controller.attachScroll(bridge);
    return () => controller.detachScroll(bridge);
  }, [controller]);

  // 그려진 직후: 맨 아래로 옮기거나, 이전 메시지가 위에 붙었으면 보던 위치를 유지한다.
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const firstId = messages[0]?.id ?? null;
    if (pendingBottom.current) {
      pendingBottom.current = false;
      element.scrollTop = element.scrollHeight;
    } else if (previous.current.firstId !== null && firstId !== previous.current.firstId) {
      element.scrollTop += element.scrollHeight - previous.current.scrollHeight;
    }
    previous.current = { firstId, scrollHeight: element.scrollHeight };
  }, [messages]);

  const handleScroll = () => {
    const element = scrollRef.current;
    if (!element) return;
    const scrollable = element.scrollHeight > element.clientHeight;
    if (scrollable && element.scrollTop <= EDGE_THRESHOLD_PX) void controller.loadMore();
  };

  // 내용이 화면보다 짧아 스크롤되지 않을 때도 위로 끌면(휠·터치) 이전 메시지를 부른다.
  const isAtTop = () => (scrollRef.current?.scrollTop ?? 0) <= 0;
  const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (event.deltaY < 0 && isAtTop()) void controller.loadMore();
  };
  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartY.current = event.touches[0]?.clientY ?? null;
  };
  const handleTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    const startY = touchStartY.current;
    const currentY = event.touches[0]?.clientY;
    if (startY === null || currentY === undefined) return;
    if (currentY - startY > EDGE_THRESHOLD_PX && isAtTop()) void controller.loadMore();
  };

  return (
    <div className="relative min-h-0 flex-1">
      {isLoadingMore && (
        <div className="pointer-events-none absolute inset-x-0 top-2 z-10 flex justify-center">
          <SmallSpinner />
        </div>
      )}
      <div
        ref={scrollRef}
        className="flex h-full flex-col overflow-y-auto overscroll-contain p-4"
        onScroll={handleScroll}
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onClick={onTap}
      >
        {/* 메시지가 적으면 앱처럼 아래쪽부터 쌓이도록 위를 채운다. */}
        <div className="flex-1" />
        <div className="flex shrink-0 flex-col gap-4">
          {messages.map((message) => (
            <ChatMessageItem
              key={message.id}
              message={message}
              fallbackSenderName={fallbackSenderName}
              logoUrl={logoUrl}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default ChatMessageList;
