// 학원 채팅방 메시지 상태(첫 로드·이전 메시지·주기적 갱신·실시간 수신·전송)를 관리한다.
// 앱 `core/chat/chat_room_controller.dart` 를 실시간 부분까지 옮긴 것.
// (학부모 채팅의 `chatRoomController.ts` 는 실시간 부분을 뺀 판이라, 실시간이 필요한 학원용을 따로 둔다.)
//
// 만들면 화면이 보이는 동안 POLL_INTERVAL_MS 마다 최신 메시지를 받고, 탭이 가려지면 멈췄다가
// 다시 보이면 바로 한 번 받는다. 실시간 통로를 주면 화면이 보이는 동안 연결해 두고, 방에 들어가
// 빠진 메시지를 한 번 받아 채운 뒤에는 주기적 갱신을 멈추고 새 메시지를 실시간으로 받는다.
// 연결이 끊기면 다시 주기적으로 받는다. dispose 하면 타이머·연결을 모두 정리한다.
import type { ChatRealtimeEvent, ChatRoomRealtime } from "@/lib/api/academyChatSocket";
import {
  CHAT_IMAGE_MESSAGE_CONTENT,
  mergeChatMessages,
  type ChatImageUpload,
  type ChatMessage,
  type ChatMessagesPage,
} from "@/lib/api/chatMessages";
import {
  INITIAL_CHAT_ROOM_STATE,
  POLL_INTERVAL_MS,
  canSendIn,
  type ChatRoomDataSource,
  type ChatRoomState,
} from "@/pages/api/chat/chatRoomController";
import { droppedTempIds, mergePolledPage, mergeReceivedMessage, sameMessages } from "./chatRoomMessages";

export interface ChatScrollBridge {
  isNearBottom: () => boolean;
  scrollToBottom: () => void;
}

type OptimisticFields = Pick<ChatMessage, "type" | "content" | "fileUrl" | "fileName" | "fileSize">;

const isVisible = (): boolean => document.visibilityState === "visible";

export class AcademyChatRoomController {
  private current: ChatRoomState = INITIAL_CHAT_ROOM_STATE;
  private readonly listeners = new Set<() => void>();
  private disposed = false;
  private isPolling = false;
  private nextCursor: string | null = null;
  private hasMore = false;
  private tempIdSeq = -1;
  /** 전송 응답을 기다리는 임시 메시지 id */
  private sendingTempId: number | null = null;
  /** 이전 메시지를 한 페이지 붙인 뒤 화면에 그려질 때까지 다시 부르지 않는다. */
  private loadMoreCooldown = false;
  /** 목록을 최신 페이지로 새로 시작할 때마다 올린다. 그 전에 출발한 이전 메시지 요청 결과는 버린다. */
  private listGen = 0;
  /** 전송은 됐지만 응답을 해석하지 못한 임시 메시지 id → 등록 순번 */
  private unconfirmedTemps: ReadonlyMap<number, number> = new Map();
  private unconfirmedSeq = 0;
  private pollTimer: number | null = null;
  private isForeground = isVisible();
  private scroll: ChatScrollBridge | null = null;

  private readonly unsubscribeRealtime: (() => void) | null = null;
  /** 실시간으로 방에 들어가 있는지 */
  private realtimeJoined = false;
  /** 탭이 가려져 실시간 연결을 끊어 둔 상태. 다시 보이면 연결한다. */
  private realtimeSuspended = false;
  /** 방에 들어간 뒤 빠진 메시지를 아직 받아 채우지 못했는지. 채울 때까지는 주기적 갱신을 멈추지 않는다. */
  private catchUpPending = false;
  /** 방에 들어갈 때마다 올린다. 이전 입장 때 시작한 조회로 채운 것으로 보지 않는다. */
  private joinGen = 0;

  constructor(
    private readonly dataSource: ChatRoomDataSource,
    private readonly realtime: ChatRoomRealtime | null = null,
  ) {
    document.addEventListener("visibilitychange", this.onVisibilityChange);
    if (this.isForeground) this.startPolling();
    if (realtime === null) return;
    this.unsubscribeRealtime = realtime.subscribe(this.onRealtimeEvent);
    if (this.isForeground) {
      realtime.connect();
    } else {
      this.realtimeSuspended = true;
    }
  }

  get state(): ChatRoomState {
    return this.current;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** 목록 화면이 맨 아래 근처인지 묻는 함수와 맨 아래로 옮기는 함수를 건넨다. */
  attachScroll(bridge: ChatScrollBridge): void {
    this.scroll = bridge;
  }

  /** attachScroll 로 건넨 것을 뗀다. 다른 화면이 붙어 있으면 그대로 둔다. */
  detachScroll(bridge: ChatScrollBridge): void {
    if (this.scroll === bridge) this.scroll = null;
  }

  /** 주기적 갱신 타이머를 멈추고 실시간 연결을 닫는다. */
  dispose(): void {
    this.disposed = true;
    this.stopPolling();
    this.unsubscribeRealtime?.();
    this.realtime?.dispose();
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
    this.listeners.clear();
    this.scroll = null;
  }

  private update(patch: Partial<ChatRoomState>): void {
    if (this.disposed) return;
    this.current = { ...this.current, ...patch };
    this.listeners.forEach((listener) => listener());
  }

  private nearBottom(): boolean {
    return this.scroll?.isNearBottom() ?? true;
  }

  private startPolling(): void {
    this.stopPolling();
    this.pollTimer = window.setInterval(() => void this.poll(), POLL_INTERVAL_MS);
  }

  private stopPolling(): void {
    if (this.pollTimer === null) return;
    window.clearInterval(this.pollTimer);
    this.pollTimer = null;
  }

  private readonly onVisibilityChange = (): void => {
    if (this.disposed) return;
    if (isVisible()) {
      if (this.isForeground) return;
      this.isForeground = true;
      void this.poll();
      if (!this.realtimeJoined || this.catchUpPending) this.startPolling();
      if (this.realtimeSuspended) {
        this.realtimeSuspended = false;
        this.realtime?.connect();
      }
      return;
    }
    this.isForeground = false;
    this.stopPolling();
    // 가려진 동안 받은 메시지를 읽음 처리하지 않도록 끊고, 다시 보이면 연결한다.
    if (this.realtime !== null && !this.realtimeSuspended) {
      this.realtimeSuspended = true;
      this.realtimeJoined = false;
      this.catchUpPending = false;
      this.realtime.disconnect();
    }
  };

  private readonly onRealtimeEvent = (event: ChatRealtimeEvent): void => {
    if (this.disposed) return;
    if (event.type === "message") {
      this.receive(event.message);
      return;
    }
    if (event.type === "left") {
      this.realtimeJoined = false;
      this.catchUpPending = false;
      if (this.isForeground && this.pollTimer === null) this.startPolling();
      return;
    }
    if (this.realtimeSuspended) return;
    this.realtimeJoined = true;
    // 연결 전·끊긴 사이에 온 메시지는 실시간으로 오지 않으니 한 번 받아 채운다.
    this.joinGen += 1;
    this.catchUpPending = true;
    if (this.isForeground && this.pollTimer === null) this.startPolling();
    void this.poll();
  };

  /** 실시간으로 받은 메시지 하나를 붙인다. */
  private receive(message: ChatMessage): void {
    const wasNearBottom = this.nearBottom();
    const merged = mergeReceivedMessage(this.current.messages, message, {
      sendingTempId: this.sendingTempId,
      unconfirmedTemps: this.unconfirmedTemps,
    });
    if (merged.replacedTempId !== null) {
      const replaced = merged.replacedTempId;
      this.unconfirmedTemps = new Map([...this.unconfirmedTemps].filter(([id]) => id !== replaced));
    }
    this.update({ messages: merged.messages });
    if (wasNearBottom) this.scroll?.scrollToBottom();
  }

  /** 최신 페이지를 받아 목록을 시작한다. 실패하면 error 에 남는다. */
  async loadInitial(): Promise<void> {
    if (this.disposed) return;
    this.update({ isLoading: true, error: null });
    try {
      const page = await this.dataSource.fetchMessages();
      if (this.disposed) return;
      this.nextCursor = page.nextCursor;
      this.hasMore = page.hasMore;
      this.update({ messages: mergeChatMessages(this.current.messages, page.messages), isLoading: false });
      // 첫 로드 중에 방에 들어갔으면 그 사이 메시지를 바로 받아 채운다.
      if (this.catchUpPending) void this.poll();
    } catch (error) {
      this.update({ isLoading: false, error: error ?? new Error("load failed") });
    }
  }

  /** 이전 메시지를 한 페이지 붙인다. 이미 부르는 중이거나 더 없으면 무시한다. */
  async loadMore(): Promise<void> {
    const { isLoading, error, isLoadingMore } = this.current;
    if (isLoading || error !== null || isLoadingMore || this.loadMoreCooldown) return;
    if (!this.hasMore || this.nextCursor === null) return;

    this.loadMoreCooldown = true;
    const gen = this.listGen;
    this.update({ isLoadingMore: true });
    try {
      const page = await this.dataSource.fetchMessages(this.nextCursor);
      if (this.disposed) return;
      if (gen !== this.listGen) {
        // 그사이 목록을 새로 시작했으니 이 결과(옛 커서 기준)는 버린다.
        this.loadMoreCooldown = false;
        this.update({ isLoadingMore: false });
        return;
      }
      this.nextCursor = page.nextCursor;
      this.hasMore = page.hasMore;
      this.update({ messages: mergeChatMessages(this.current.messages, page.messages), isLoadingMore: false });
      // 새 페이지가 그려져 스크롤 범위가 늘어난 뒤에야 다음 페이지를 허용한다.
      window.requestAnimationFrame(() => {
        this.loadMoreCooldown = false;
      });
    } catch {
      this.loadMoreCooldown = false;
      this.update({ isLoadingMore: false });
    }
  }

  /** cursor 없이 최신 메시지를 다시 받아 합친다. 실패는 다음 주기에 재시도한다. */
  async poll(): Promise<void> {
    if (this.disposed || !this.isForeground || this.isPolling) return;
    if (this.current.isLoading || this.current.error !== null) return;
    this.isPolling = true;
    const startSeq = this.unconfirmedSeq;
    // 방에 들어간 뒤 시작한 조회여야 빠진 메시지를 채운다.
    const catchUpGen = this.catchUpPending ? this.joinGen : null;
    try {
      const page = await this.dataSource.fetchMessages();
      if (this.disposed) return;
      if (catchUpGen === this.joinGen && this.catchUpPending && this.realtimeJoined) {
        // 빠진 메시지를 채웠으니 이제 실시간으로만 받는다.
        this.catchUpPending = false;
        this.stopPolling();
      }
      this.applyPolledPage(page, startSeq);
    } catch {
      // 주기적 갱신 실패는 조용히 넘긴다(앱과 같음). 다음 주기에 다시 받는다.
    } finally {
      this.isPolling = false;
    }
  }

  private applyPolledPage(page: ChatMessagesPage, startSeq: number): void {
    const wasNearBottom = this.nearBottom();
    const before = this.current.messages;
    const dropped = droppedTempIds(
      before,
      page,
      { sendingTempId: this.sendingTempId, unconfirmedTemps: this.unconfirmedTemps },
      startSeq,
    );
    const { messages, hasGap } = mergePolledPage(before, page, dropped);
    this.unconfirmedTemps = new Map([...this.unconfirmedTemps].filter(([id]) => !dropped.has(id)));
    if (hasGap) {
      // 사이가 비므로 최신 페이지로 새로 시작하고 커서도 그 페이지를 따른다.
      this.listGen += 1;
      this.nextCursor = page.nextCursor;
      this.hasMore = page.hasMore;
    }
    // 바뀐 것이 없으면 다시 그리거나 스크롤하지 않는다.
    if (!hasGap && sameMessages(before, messages)) return;
    this.update({ messages });
    if (hasGap || wasNearBottom) this.scroll?.scrollToBottom();
  }

  /** text 를 임시 메시지로 바로 보여 주고 보낸다. 실패하면 임시 메시지를 지우고 오류를 다시 던진다. */
  async sendText(text: string): Promise<void> {
    if (text.length === 0 || !canSendIn(this.current)) return;
    await this.sendOptimistic({ type: "TEXT", content: text, fileUrl: null, fileName: null, fileSize: null }, () =>
      this.dataSource.sendText(text),
    );
  }

  /** upload 로 사진을 올린 뒤 임시 메시지로 보여 주고 보낸다. 올리는 동안에도 isSending 이다. */
  async sendImage(upload: () => Promise<ChatImageUpload>): Promise<void> {
    if (!canSendIn(this.current)) return;
    this.update({ isSending: true });
    let image: ChatImageUpload;
    try {
      image = await upload();
    } catch (error) {
      if (this.disposed) return;
      this.update({ isSending: false });
      throw error;
    }
    if (this.disposed) return;
    await this.sendOptimistic({ type: "IMAGE", content: CHAT_IMAGE_MESSAGE_CONTENT, ...image }, () =>
      this.dataSource.sendImage(image),
    );
  }

  private buildOptimistic(fields: OptimisticFields): ChatMessage {
    // 기기 시계가 서버보다 늦어도 임시 메시지가 맨 아래에 오게 한다.
    const newestAt = this.current.messages[this.current.messages.length - 1]?.createdAt ?? null;
    const now = new Date();
    const createdAt = newestAt && now.getTime() <= newestAt.getTime() ? new Date(newestAt.getTime() + 1) : now;
    const id = this.tempIdSeq;
    this.tempIdSeq -= 1;
    return { ...fields, id, createdAt, isMine: true, senderName: null, senderId: null };
  }

  private async sendOptimistic(fields: OptimisticFields, send: () => Promise<ChatMessage | null>): Promise<void> {
    const optimistic = this.buildOptimistic(fields);
    this.sendingTempId = optimistic.id;
    this.update({ isSending: true, messages: [...this.current.messages, optimistic] });
    this.scroll?.scrollToBottom();

    const withoutOptimistic = (): ChatMessage[] =>
      this.current.messages.filter((message) => message.id !== optimistic.id);
    try {
      const sent = await send();
      if (this.disposed) return;
      const wasNearBottom = this.nearBottom();
      this.sendingTempId = null;
      if (sent) {
        this.update({ isSending: false, messages: mergeChatMessages(withoutOptimistic(), [{ ...sent, isMine: true }]) });
      } else {
        // 응답을 해석하지 못하면 다음 갱신에서 서버 메시지로 맞춘다.
        this.unconfirmedSeq += 1;
        this.unconfirmedTemps = new Map([...this.unconfirmedTemps, [optimistic.id, this.unconfirmedSeq]]);
        this.update({ isSending: false });
      }
      if (wasNearBottom) this.scroll?.scrollToBottom();
    } catch (error) {
      if (this.disposed) return;
      this.sendingTempId = null;
      // 응답 전에 갱신·실시간이 서버의 같은 메시지를 받아 임시 메시지를 지웠다면
      // 이미 전송된 것이므로 실패로 보지 않는다(다시 보내 중복되는 것을 막는다).
      if (!this.current.messages.some((message) => message.id === optimistic.id)) {
        this.update({ isSending: false });
        return;
      }
      this.update({ isSending: false, messages: withoutOptimistic() });
      throw error;
    }
  }
}
