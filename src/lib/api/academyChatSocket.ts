// 학원 채팅방 하나의 Socket.IO 실시간 수신 (`/academy/chat` 네임스페이스).
// 앱 `features/academy/data/academy_chat_socket.dart` 와 `core/chat/chat_room_realtime.dart` 를 옮긴 것.
//
// 연결할 때마다 저장된 최신 access token 을 `auth.token` 으로 보내고, 연결되면 `chat:join` 으로 방에 들어간다.
// 재연결되면 다시 들어간다. 서버가 연결을 끊거나 거절하면(토큰 만료 등) 자동 재연결되지 않으므로
// RETRY_DELAY_MS 뒤에 다시 연결한다. 그사이 주기적 조회(REST)가 토큰을 새로 받아 둔다.
import { io, type Socket } from "socket.io-client";
import { z } from "zod";
import { ACADEMY_CHAT_SENDER_TYPE } from "./academyChat";
import { tryParseChatMessage, type ChatViewer } from "./academyChatMessages";
import { readInt } from "./chat";
import type { ChatMessage } from "./chatMessages";
import { API_ORIGIN } from "./config";
import { tokenStorage } from "./tokenStorage";

const NAMESPACE = "/academy/chat";
/** 서버가 끊은 뒤 다시 연결하기까지 기다리는 시간 (앱 retryDelay 15초) */
const RETRY_DELAY_MS = 15_000;
const SERVER_DISCONNECT_REASON = "io server disconnect";

const EVENT_JOIN = "chat:join";
const EVENT_JOINED = "chat:joined";
const EVENT_MESSAGE = "chat:message";
const EVENT_READ = "chat:read";
const EVENT_EXCEPTION = "exception";

/**
 * 실시간 통로가 알리는 일.
 *  - joined: 방에 들어갔다(처음 연결·재연결 모두). 끊긴 사이의 메시지는 오지 않는다.
 *  - left: 연결이 끊겼거나 방에 들어가지 못했다.
 *  - message: 방에 새 메시지가 왔다(내가 보낸 메시지 포함).
 */
export type ChatRealtimeEvent = { type: "joined" } | { type: "left" } | { type: "message"; message: ChatMessage };

/** 채팅방 하나의 실시간 수신 통로 (앱 ChatRoomRealtime). 컨트롤러가 받아 쓰고 dispose 할 때 함께 닫는다. */
export interface ChatRoomRealtime {
  /** 이벤트를 받는다. 돌려준 함수를 부르면 그만 받는다. */
  subscribe: (listener: (event: ChatRealtimeEvent) => void) => () => void;
  /** 연결(또는 다시 연결)한다. 이미 연결돼 있으면 무시한다. */
  connect: () => void;
  /** 연결을 끊고 다시 연결하려던 것도 멈춘다. connect 로 다시 연결할 수 있다. */
  disconnect: () => void;
  dispose: () => void;
}

/** 서버가 메시지마다 수신자 기준 `isMine` 을 주므로 발신자 유형만 넘긴다. */
const SOCKET_VIEWER: ChatViewer = { senderType: ACADEMY_CHAT_SENDER_TYPE, userId: null };

const roomEventSchema = z.object({ roomId: z.unknown() }).passthrough();

/** 연결할 때 보낼 access token. 못 읽어도 연결 요청은 보낸다(서버가 거절하면 다시 시도한다). */
function readAccessToken(): string {
  try {
    return tokenStorage.accessToken ?? "";
  } catch {
    return "";
  }
}

export class AcademyChatRoomSocket implements ChatRoomRealtime {
  private readonly listeners = new Set<(event: ChatRealtimeEvent) => void>();
  private socket: Socket | null = null;
  private retryTimer: number | null = null;
  private disposed = false;
  /**
   * `chat:join` 을 보내고 `chat:joined` 를 기다리는 중. 이때 온 `exception` 만
   * 입장 실패로 본다(서버는 모든 소켓 오류를 같은 이벤트로 보낸다).
   */
  private joining = false;

  constructor(private readonly roomId: number) {}

  subscribe(listener: (event: ChatRealtimeEvent) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  connect(): void {
    if (this.disposed) return;
    this.clearRetry();
    if (this.socket) {
      this.socket.connect();
      return;
    }
    const socket = io(`${API_ORIGIN}${NAMESPACE}`, {
      transports: ["websocket"],
      autoConnect: false,
      forceNew: true,
      auth: (send) => send({ token: readAccessToken() }),
    });
    this.socket = socket;
    this.bind(socket);
    socket.connect();
  }

  disconnect(): void {
    this.clearRetry();
    this.socket?.disconnect();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.clearRetry();
    this.socket?.off();
    this.socket?.disconnect();
    this.socket = null;
    this.listeners.clear();
  }

  private bind(socket: Socket): void {
    socket.on("connect", () => {
      this.joining = true;
      socket.emit(EVENT_JOIN, { roomId: this.roomId });
    });
    socket.on(EVENT_JOINED, (data: unknown) => {
      if (!this.isThisRoom(data)) return;
      this.joining = false;
      this.emit({ type: "joined" });
    });
    socket.on(EVENT_MESSAGE, (data: unknown) => this.onMessage(data));
    socket.on(EVENT_EXCEPTION, () => {
      // 방에 들어가지 못했다(멤버가 아님 등). 주기적 조회로 계속 받는다.
      if (!this.joining) return;
      this.joining = false;
      this.emit({ type: "left" });
    });
    socket.on("connect_error", () => {
      this.emit({ type: "left" });
      // 서버가 거절하면 소켓이 스스로 다시 연결하지 않는다.
      if (!socket.active) this.scheduleRetry();
    });
    socket.on("disconnect", (reason) => {
      this.joining = false;
      this.emit({ type: "left" });
      if (reason === SERVER_DISCONNECT_REASON) this.scheduleRetry();
    });
  }

  private isThisRoom(data: unknown): boolean {
    const parsed = roomEventSchema.safeParse(data);
    return parsed.success && readInt(parsed.data.roomId) === this.roomId;
  }

  private onMessage(data: unknown): void {
    if (!this.isThisRoom(data)) return;
    const message = tryParseChatMessage(data, SOCKET_VIEWER);
    if (message === null) return;
    this.emit({ type: "message", message });
    // 방을 보고 있는 동안 받은 메시지는 읽은 것으로 남긴다.
    if (!message.isMine) this.socket?.emit(EVENT_READ, { roomId: this.roomId });
  }

  private scheduleRetry(): void {
    this.clearRetry();
    if (this.disposed) return;
    this.retryTimer = window.setTimeout(() => {
      this.retryTimer = null;
      if (!this.disposed) this.socket?.connect();
    }, RETRY_DELAY_MS);
  }

  private clearRetry(): void {
    if (this.retryTimer === null) return;
    window.clearTimeout(this.retryTimer);
    this.retryTimer = null;
  }

  private emit(event: ChatRealtimeEvent): void {
    if (this.disposed) return;
    this.listeners.forEach((listener) => listener(event));
  }
}

/** 채팅방 id 로 실시간 수신 통로를 만든다 (앱 academyChatRealtimeProvider). */
export function createAcademyChatRealtime(roomId: number): ChatRoomRealtime {
  return new AcademyChatRoomSocket(roomId);
}
