// 앱 features/academy/presentation/notification/academy_notifications_page.dart: 학원 알림 목록.
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import bellIcon from "@/assets/app/common/bell.png";
import orientationIcon from "@/assets/app/common/orientation.png";
import reservationIcon from "@/assets/app/common/reservation.png";
import { formatChatListTime } from "@/components/app/chat/chatFormat";
import {
  fetchAcademyNotifications,
  markAcademyNotificationRead,
  markAllAcademyNotificationsRead,
  type AcademyNotification,
} from "@/lib/api/academyNotifications";
import { apiErrorMessage } from "@/lib/api/client";
import { logError } from "@/lib/errorLogger";
import { cn } from "@/lib/utils";
import {
  ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  AcademyAsync,
  AcademyErrorRetryView,
  AcademyFillScrollView,
  AcademyPageFrame,
  AcademyPalette,
  AcademyTitleBar,
  AcademyUnreadSegmentFilter,
  acaText,
  academyKeys,
} from "../shared";
import { academyNotificationTargetPath, parseAcademyNotificationLink } from "./academyNotificationLink";
import { AcademyEmptyMessage, academyMyKeys } from "./parts";

const TYPE_ICON_SIZE_PX = 20;
const HEADER_SIDE_WIDTH_PX = 64;

const TYPE_ICON_ASSETS: Readonly<Record<string, string>> = {
  RESERVATION: reservationIcon,
  CONSULTATION: reservationIcon,
  SEMINAR: orientationIcon,
};

/** 알림 유형 아이콘 (40px 원형 배경) */
const TypeIcon = ({ type }: { type: string }) => (
  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-gray-50">
    {type === "CHAT" ? (
      <MessageCircle size={TYPE_ICON_SIZE_PX} color={AcademyPalette.accent} />
    ) : (
      <img src={TYPE_ICON_ASSETS[type] ?? bellIcon} alt="" className="h-5 w-5 object-contain" />
    )}
  </span>
);

interface NotificationTileProps {
  notification: AcademyNotification;
  isRead: boolean;
  onTap: () => void;
}

/** 알림 한 줄 */
const NotificationTile = ({ notification, isRead, onTap }: NotificationTileProps) => {
  const time = notification.createdAt === null ? "" : formatChatListTime(new Date(notification.createdAt));

  return (
    <button
      type="button"
      onClick={onTap}
      className={cn(
        "flex w-full items-start gap-3 border-b border-app-gray-100 px-4 py-3.5 text-left",
        isRead ? "bg-white" : "bg-app-mint",
      )}
    >
      <TypeIcon type={notification.type} />
      <span className="flex min-w-0 flex-1 flex-col items-stretch">
        <span className="flex items-center">
          <span className="flex min-w-0 flex-1 items-center">
            <span className="min-w-0 truncate" style={acaText(14, 700, AcademyPalette.text)}>
              {notification.title}
            </span>
            {!isRead && <span aria-label="안 읽음" className="ml-1 h-1.5 w-1.5 shrink-0 rounded-full bg-app-error" />}
          </span>
          {time !== "" && (
            <span className="ml-2 shrink-0" style={acaText(11, 400, AcademyPalette.textMuted)}>
              {time}
            </span>
          )}
        </span>
        {notification.body !== "" && (
          <span className="mt-1 line-clamp-2" style={acaText(12.5, 400, AcademyPalette.textSub)}>
            {notification.body}
          </span>
        )}
      </span>
    </button>
  );
};

/** 읽음 처리(단건·전체)와 이 화면에서 눌러 읽은 알림 */
function useNotificationReadState() {
  const queryClient = useQueryClient();
  /** 이 화면에서 눌러 읽은 알림 id — 다시 불러오기 전에도 바로 읽음으로 보여 준다. */
  const [locallyRead, setLocallyRead] = useState<ReadonlySet<number>>(new Set());
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  const isRead = (notification: AcademyNotification) => notification.isRead || locallyRead.has(notification.id);

  /** 단건 읽음 요청. 실패해도 이동은 진행하고, 다음 조회에서 서버 값에 맞춰진다. */
  const markRead = (id: number) => {
    setLocallyRead((ids) => new Set([...ids, id]));
    markAcademyNotificationRead(id)
      // 홈의 안 읽은 알림 배지를 맞춘다(앱은 홈으로 돌아올 때 다시 불러온다).
      .then(() => queryClient.invalidateQueries({ queryKey: academyKeys.home }))
      .catch((error: unknown) => logError("ApiAcademyNotificationsPage.markRead", error));
  };

  const markAllRead = async () => {
    if (isMarkingAll) return;
    setIsMarkingAll(true);
    try {
      await markAllAcademyNotificationsRead();
      void queryClient.invalidateQueries({ queryKey: academyMyKeys.notificationsAll });
      void queryClient.invalidateQueries({ queryKey: academyKeys.home });
    } catch (error) {
      toast(apiErrorMessage(error, "알림을 읽음 처리하지 못했어요."));
    } finally {
      setIsMarkingAll(false);
    }
  };

  return { isRead, markRead, markAllRead, isMarkingAll };
}

const ApiAcademyNotificationsPage = () => {
  const navigate = useNavigate();
  /** 안 읽은 알림만 보기 */
  const [unreadOnly, setUnreadOnly] = useState(false);
  const listQuery = useQuery({
    queryKey: academyMyKeys.notifications(unreadOnly),
    queryFn: () => fetchAcademyNotifications(unreadOnly),
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });
  const { isRead, markRead, markAllRead, isMarkingAll } = useNotificationReadState();
  const hasUnread = listQuery.data?.some((notification) => !isRead(notification)) ?? false;
  const canMarkAll = hasUnread && !isMarkingAll;

  const handleTap = (notification: AcademyNotification) => {
    if (!isRead(notification)) markRead(notification.id);
    const target = parseAcademyNotificationLink(notification.deepLink);
    if (target === null) return;
    // 채팅방 제목은 알림 제목으로 먼저 보여 주고(앱 parentName), 그 밖의 화면은 스스로 불러온다.
    const state = target.kind === "chatRoom" ? { parentName: notification.title } : undefined;
    navigate(academyNotificationTargetPath(target), { state });
  };

  return (
    <AcademyPageFrame>
      <AcademyTitleBar
        title="알림"
        sideWidth={HEADER_SIDE_WIDTH_PX}
        backAlignment="centerLeft"
        trailing={
          <button
            type="button"
            disabled={!canMarkAll}
            onClick={() => void markAllRead()}
            className="h-9 shrink-0"
            style={{
              width: HEADER_SIDE_WIDTH_PX,
              ...acaText(12.5, 500, canMarkAll ? AcademyPalette.accent : AcademyPalette.textMuted),
            }}
          >
            모두 읽음
          </button>
        }
      />
      <AcademyUnreadSegmentFilter
        unreadLabel="안 읽음"
        unreadOnly={unreadOnly}
        onChanged={setUnreadOnly}
        className="px-4 pb-1.5 pt-2.5"
      />
      <AcademyFillScrollView>
        <AcademyAsync
          query={listQuery}
          error={(error) => (
            <AcademyErrorRetryView
              message={apiErrorMessage(error, "알림을 불러오지 못했어요.")}
              onRetry={() => void listQuery.refetch()}
            />
          )}
        >
          {(notifications) =>
            notifications.length === 0 ? (
              <AcademyEmptyMessage
                message={unreadOnly ? "안 읽은 알림이 없어요" : "새로운 알림이 없어요"}
                className="text-[13.5px] font-medium"
              />
            ) : (
              <ul className="pb-4">
                {notifications.map((notification) => (
                  <li key={notification.id}>
                    <NotificationTile
                      notification={notification}
                      isRead={isRead(notification)}
                      onTap={() => handleTap(notification)}
                    />
                  </li>
                ))}
              </ul>
            )
          }
        </AcademyAsync>
      </AcademyFillScrollView>
    </AcademyPageFrame>
  );
};

export default ApiAcademyNotificationsPage;
