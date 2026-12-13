// 채팅방 메시지 상태(첫 로드·이전 메시지·주기적 갱신·전송)를 관리한다.
// 앱 `core/chat/chat_room_controller.dart` 를 옮긴 것. 학부모 채팅방은 실시간 통로 없이
// 주기적 갱신만 쓰므로 실시간 부분은 옮기지 않았다.
//
// 만들면 화면이 보이는 동안 POLL_INTERVAL_MS 마다 최신 메시지를 받고, 탭이 가려지면 멈췄다가
// 다시 보이면 바로 한 번 받는다. dispose 하면 멈춘다.
import {
  CHAT_IMAGE_MESSAGE_CONTENT,
  mergeChatMessages,
  type ChatImageUpload,
  type ChatMessage,
  type ChatMessagesPage,
} from "@/lib/api/chatMessages";

/** 최신 메시지를 다시 받는 주기 (앱 pollInterval 5초) */
export const POLL_INTERVAL_MS = 5000;

/** 채팅방 하나의 메시지를 주고받는 통로 (앱 ChatRoomDataSource) */
export interface ChatRoomDataSource {
  /** cursor 가 없으면 최신 페이지, 있으면 그보다 이전 페이지 */
  fetchMessages: (cursor?: string | null) => Promise<ChatMessagesPage>;
  sendText: (text: string) => Promise<ChatMessage | null>;
  sendImage: (image: ChatImageUpload) => Promise<ChatMessage | null>;
}

export interface ChatRoomState {
  /** 시간 오름차순 메시지(전송 중인 임시 메시지 포함) */
  messages: readonly ChatMessage[];
  /** 첫 로드(또는 다시 시도) 중 */
  isLoading: boolean;
  /** 이전 메시지를 불러오는 중 */
  isLoadingMore: boolean;
  /** 전송 응답을 기다리는 중 */
  isSending: boolean;
  /** 첫 로드 오류. 다시 시도하면 지워진다. */
  error: unknown;
}

export const INITIAL_CHAT_ROOM_STATE: ChatRoomState = {
  messages: [],
  isLoading: true,
  isLoadingMore: false,
  isSending: false,
  error: null,
};

/** 첫 로드가 끝난 방에서 전송 중이 아닐 때만 보낼 수 있다. */
export const canSendIn = (state: ChatRoomState): boolean =>
  !state.isSending && !state.isLoading && state.error === null;

interface ScrollBridge {
  isNearBottom: () => boolean;
  scrollToBottom: () => void;
}

type OptimisticFields = Pick<ChatMessage, "type" | "content" | "fileUrl" | "fileName" | "fileSize">;

/** 임시 메시지와 서버가 돌려준 내 메시지가 같은지 보는 값. 사진은 파일 주소로 비교한다. */
const echoKey = (message: ChatMessage): string =>
  message.type === "IMAGE" ? `IMAGE|${message.fileUrl ?? ""}` : `${message.type}|${message.content?.trim() ?? ""}`;

function sameMessages(a: readonly ChatMessage[], b: readonly ChatMessage[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((message, index) => message.id === b[index].id && message.content === b[index].content);
}

const isVisible = (): boolean => document.visibilityState === "visible";

export class ChatRoomController {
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
  private scroll: ScrollBridge | null = null;

  constructor(private readonly dataSource: ChatRoomDataSource) {
    document.addEventListener("visibilitychange", this.onVisibilityChange);
    if (this.isForeground) this.startPolling();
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
  attachScroll(bridge: ScrollBridge): void {
    this.scroll = bridge;
  }

  /** attachScroll 로 건넨 것을 뗀다. 다른 화면이 붙어 있으면 그대로 둔다. */
  detachScroll(bridge: ScrollBridge): void {
    if (this.scroll === bridge) this.scroll = null;
  }

  dispose(): void {
    this.disposed = true;
    this.stopPolling();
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
      this.startPolling();
      return;
    }
    this.isForeground = false;
    this.stopPolling();
  };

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
    try {
      const page = await this.dataSource.fetchMessages();
      if (!this.disposed) this.applyPolledPage(page, startSeq);
    } catch {
      // 주기적 갱신 실패는 조용히 넘긴다(앱과 같음). 다음 주기에 다시 받는다.
    } finally {
      this.isPolling = false;
    }
  }

  /**
   * 서버에 같은 내용이 보여 지워도 되는 임시 메시지 id.
   * 이 갱신이 시작되기 전에 확정된 전송이거나, 같은 내용의 새 내 메시지가 왔으면 지운다.
   */
  private droppedTempIds(page: ChatMessagesPage, startSeq: number): Set<number> {
    const before = this.current.messages;
    // 이미 아는 메시지는 제외해야 예전에 보낸 같은 문구와 헷갈리지 않는다.
    const existingIds = new Set(before.map((message) => message.id));
    const mineKeys = new Set(
      page.messages.filter((message) => message.isMine && !existingIds.has(message.id)).map(echoKey),
    );
    const dropped = new Set<number>();
    for (const message of before) {
      const seq = this.unconfirmedTemps.get(message.id);
      const echoed = mineKeys.has(echoKey(message));
      const unconfirmedDone = seq !== undefined && (seq <= startSeq || echoed);
      if (unconfirmedDone || (message.id === this.sendingTempId && echoed)) dropped.add(message.id);
    }
    return dropped;
  }

  private applyPolledPage(page: ChatMessagesPage, startSeq: number): void {
    const wasNearBottom = this.nearBottom();
    const before = this.current.messages;
    const dropped = this.droppedTempIds(page, startSeq);
    const kept = before.filter((message) => !dropped.has(message.id));
    const knownIds = new Set(kept.filter((message) => message.id > 0).map((message) => message.id));
    // 최신 페이지가 아는 메시지와 이어지지 않으면 사이가 비므로
    // 최신 페이지로 새로 시작하고 커서도 그 페이지를 따른다.
    const hasGap =
      knownIds.size > 0 && page.messages.length > 0 && !page.messages.some((message) => knownIds.has(message.id));
    this.unconfirmedTemps = new Map([...this.unconfirmedTemps].filter(([id]) => !dropped.has(id)));

    if (hasGap) {
      this.listGen += 1;
      this.nextCursor = page.nextCursor;
      this.hasMore = page.hasMore;
    }
    const base = hasGap ? kept.filter((message) => message.id < 0) : kept;
    const messages = mergeChatMessages(base, page.messages);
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
    await this.sendOptimistic(
      { type: "IMAGE", content: CHAT_IMAGE_MESSAGE_CONTENT, ...image },
      () => this.dataSource.sendImage(image),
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
      // 응답 전에 갱신이 서버의 같은 메시지를 받아 임시 메시지를 지웠다면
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
