// 채팅방 상세 (앱 features/chat/presentation/chat_room_page.dart)
import { useEffect, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { CHAT_ROOMS_ALL, getChatRooms, readInt, type ChatRoomRouteState } from "@/lib/api/chat";
import { apiErrorMessage } from "@/lib/api/client";
import { uploadImage } from "@/lib/api/files";
import { logError } from "@/lib/errorLogger";
import ChatInputArea from "./ChatInputArea";
import ChatMessageList from "./ChatMessageList";
import { canSendIn } from "./chatRoomController";
import { CenteredSpinner, EmptyMessageText, ErrorRetryView } from "./parts";
import { useChatRoom } from "./useChatRoom";

const routeStateSchema = z.object({
  academyName: z.string(),
  instructorName: z.string().catch(""),
  organizationLogoUrl: z.string().nullish(),
});

const EMPTY_ROOM_INFO: ChatRoomRouteState = { academyName: "", instructorName: "", organizationLogoUrl: null };

/**
 * 헤더에 보일 학원명·담당자. 목록에서 들어오면 state 로 받고,
 * 새로고침·직접 진입이면 채팅방 목록에서 id 로 다시 찾는다.
 */
function useRoomInfo(roomId: number | null, routeState: unknown): ChatRoomRouteState {
  const fromState = routeStateSchema.safeParse(routeState);
  const [fetched, setFetched] = useState<ChatRoomRouteState | null>(null);
  const hasState = fromState.success;

  useEffect(() => {
    if (hasState || roomId === null) return;
    let cancelled = false;
    getChatRooms(CHAT_ROOMS_ALL)
      .then((rooms) => {
        const room = rooms.find((item) => item.id === roomId);
        if (cancelled || !room) return;
        setFetched({
          academyName: room.organizationName,
          instructorName: room.staffName ?? "",
          organizationLogoUrl: room.organizationLogoUrl,
        });
      })
      .catch((error: unknown) => logError("chat.room.info", error));
    return () => {
      cancelled = true;
    };
  }, [hasState, roomId]);

  if (!fromState.success) return fetched ?? EMPTY_ROOM_INFO;
  return {
    academyName: fromState.data.academyName ?? "",
    instructorName: fromState.data.instructorName ?? "",
    organizationLogoUrl: fromState.data.organizationLogoUrl ?? null,
  };
}

const ApiChatRoomPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const roomId = readInt(id);
  const roomInfo = useRoomInfo(roomId, location.state);
  const { controller, state } = useChatRoom(roomId);
  const [text, setText] = useState("");
  const [isAttachOpen, setIsAttachOpen] = useState(false);
  const canSend = controller !== null && canSendIn(state);

  const sendText = async () => {
    const trimmed = text.trim();
    if (trimmed.length === 0 || !controller || !canSend) return;
    setText("");
    setIsAttachOpen(false);
    try {
      await controller.sendText(trimmed);
    } catch (error) {
      // 보내지 못한 문구를 입력창에 되돌린다.
      setText(trimmed);
      toast.error(apiErrorMessage(error, "메시지를 보내지 못했어요."));
    }
  };

  /** 고른 사진을 올려 보낸다. 올리는 동안 전송 중으로 보인다. */
  const sendImage = async (file: File) => {
    if (!controller || !canSend) return;
    try {
      await controller.sendImage(async () => ({
        fileUrl: await uploadImage(file),
        fileName: file.name,
        fileSize: file.size,
      }));
    } catch (error) {
      toast.error(apiErrorMessage(error, "사진을 보내지 못했어요."));
    }
  };

  const renderMessageArea = () => {
    if (roomId === null) return <ErrorRetryView message="요청한 정보를 찾을 수 없습니다." />;
    if (!controller || (state.isLoading && state.messages.length === 0)) return <CenteredSpinner />;
    if (state.error !== null && state.messages.length === 0) {
      return (
        <ErrorRetryView
          message={apiErrorMessage(state.error, "메시지를 불러오지 못했어요.")}
          onRetry={() => void controller.loadInitial()}
        />
      );
    }
    if (state.messages.length === 0) {
      return <EmptyMessageText className="text-[16px] leading-[21px] text-app-gray-600">대화를 시작해보세요!</EmptyMessageText>;
    }
    return (
      <ChatMessageList
        controller={controller}
        messages={state.messages}
        isLoadingMore={state.isLoadingMore}
        fallbackSenderName={roomInfo.academyName}
        logoUrl={roomInfo.organizationLogoUrl || null}
        onTap={() => setIsAttachOpen(false)}
      />
    );
  };

  return (
    <div className="bg-app-shell">
      <div className="mx-auto flex h-screen h-dvh max-w-lg flex-col bg-app-gray-100">
        <header className="flex shrink-0 items-center border-b border-app-gray-200 bg-app-gray-100 pb-2.5 pl-2 pr-5 pt-2">
          <button type="button" aria-label="뒤로가기" onClick={() => navigate(-1)} className="p-2 text-app-gray-700">
            <ChevronLeft className="h-7 w-7" strokeWidth={1.75} />
          </button>
          <div className="ml-0.5 min-w-0 flex-1">
            <h1 className="truncate text-title-lg font-semibold text-app-gray-900">{roomInfo.academyName}</h1>
            {roomInfo.instructorName.trim() && (
              <p className="mt-0.5 truncate text-body-sm font-medium text-app-gray-600">{roomInfo.instructorName}</p>
            )}
          </div>
        </header>

        <main className="flex min-h-0 flex-1 flex-col">{renderMessageArea()}</main>

        <ChatInputArea
          value={text}
          onChange={setText}
          canSend={canSend}
          isSending={state.isSending}
          isAttachOpen={isAttachOpen}
          onAttachOpenChange={setIsAttachOpen}
          onSendText={() => void sendText()}
          onPickImage={(file) => void sendImage(file)}
        />
      </div>
    </div>
  );
};

export default ApiChatRoomPage;
