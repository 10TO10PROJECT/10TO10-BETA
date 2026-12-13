// 학원 계정 채팅방 (앱 features/academy/presentation/chat/academy_chat_room_page.dart, Figma: 5 · ACA-CT · 채팅방)
import { useEffect, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { fetchAcademyChatRoom } from "@/lib/api/academyChat";
import { readInt } from "@/lib/api/chat";
import { apiErrorMessage } from "@/lib/api/client";
import { uploadImage } from "@/lib/api/files";
import { canSendIn } from "@/pages/api/chat/chatRoomController";
import { AcademyErrorRetryView, AcademyLoadingView } from "@/pages/api/academy/shared";
import AcademyChatInputBar from "./AcademyChatInputBar";
import AcademyChatMessageList from "./AcademyChatMessageList";
import { academyChatRoomRouteStateSchema } from "./roomRoute";
import { useAcademyChatRoom } from "./useAcademyChatRoom";

interface RoomHeaderInfo {
  parentName: string;
  subtitle: string;
}

/**
 * 헤더 이름·부제. 목록에서 넘겨받은 값으로 시작해 채팅방 단건 조회로 보강한다
 * (알림·새로고침처럼 학부모 이름 없이 열린 경우). 단건에는 지점이 없어, 넘겨받은 부제가
 * 없을 때만 담당자로 채운다. 조회 실패는 무시한다(앱과 같음).
 */
function useRoomHeaderInfo(roomId: number | null, routeState: unknown): RoomHeaderInfo {
  const fromState = academyChatRoomRouteStateSchema.safeParse(routeState);
  const initialName = fromState.success ? fromState.data.parentName : "";
  const initialSubtitle = fromState.success ? (fromState.data.subtitle ?? "") : "";
  const [info, setInfo] = useState<RoomHeaderInfo>({ parentName: initialName, subtitle: initialSubtitle });

  useEffect(() => {
    if (roomId === null) return;
    let cancelled = false;
    fetchAcademyChatRoom(roomId)
      .then((room) => {
        if (cancelled) return;
        const name = room.parentName.trim();
        setInfo((current) => ({
          parentName: name.length > 0 ? name : current.parentName,
          subtitle:
            current.subtitle.trim().length === 0 && room.staffName.length > 0
              ? `담당 ${room.staffName}`
              : current.subtitle,
        }));
      })
      .catch(() => {
        // 헤더 보강 실패는 화면을 막지 않는다. 넘겨받은 값을 그대로 둔다.
      });
    return () => {
      cancelled = true;
    };
  }, [roomId]);

  return info;
}

const ApiAcademyChatRoomPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const roomId = readInt(id);
  const header = useRoomHeaderInfo(roomId, location.state);
  const { controller, state } = useAcademyChatRoom(roomId);
  const [text, setText] = useState("");
  /** 전송 실패 때 "그 사이 새로 입력했는지"를 보려고 최신 입력값을 따로 둔다. */
  const latestText = useRef("");
  const canSend = controller !== null && canSendIn(state);
  const subtitle = header.subtitle.trim();

  const changeText = (value: string) => {
    latestText.current = value;
    setText(value);
  };

  const sendText = async () => {
    const trimmed = text.trim();
    if (trimmed.length === 0 || !controller || !canSend) return;
    changeText("");
    try {
      await controller.sendText(trimmed);
    } catch (error) {
      // 그 사이 새로 입력했다면 덮어쓰지 않는다.
      if (latestText.current.length === 0) changeText(trimmed);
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
    if (roomId === null) return <AcademyErrorRetryView message="요청한 정보를 찾을 수 없습니다." />;
    if (!controller || (state.isLoading && state.messages.length === 0)) return <AcademyLoadingView />;
    if (state.error !== null && state.messages.length === 0) {
      // 참여하지 않은 방이면 여기에 서버 오류 메시지가 보인다.
      return (
        <AcademyErrorRetryView
          message={apiErrorMessage(state.error, "메시지를 불러오지 못했어요.")}
          onRetry={() => void controller.loadInitial()}
        />
      );
    }
    return (
      <AcademyChatMessageList
        controller={controller}
        messages={state.messages}
        isLoadingMore={state.isLoadingMore}
        fallbackSenderName={header.parentName}
      />
    );
  };

  return (
    <div className="bg-app-shell">
      <div className="mx-auto flex h-screen h-dvh max-w-lg flex-col bg-app-gray-50">
        <header className="box-border flex h-16 shrink-0 items-center border-b border-app-gray-100 bg-white px-3">
          <button
            type="button"
            aria-label="뒤로가기"
            onClick={() => navigate(-1)}
            className="flex h-9 w-9 shrink-0 items-center justify-center text-app-text"
          >
            <ChevronLeft size={24} />
          </button>
          <div className="ml-2 min-w-0 flex-1">
            <h1 className="truncate text-[18px] font-medium leading-normal tracking-[-0.4px] text-app-gray-900">
              {header.parentName}
            </h1>
            {subtitle.length > 0 && (
              <p className="mt-px truncate text-[13px] leading-normal text-app-gray-600">{subtitle}</p>
            )}
          </div>
        </header>

        <main className="flex min-h-0 flex-1 flex-col">{renderMessageArea()}</main>

        <AcademyChatInputBar
          value={text}
          onChange={changeText}
          canSend={canSend}
          isSending={state.isSending}
          onSendText={() => void sendText()}
          onPickImage={(file) => void sendImage(file)}
        />
      </div>
    </div>
  );
};

export default ApiAcademyChatRoomPage;
