// 학원 채팅 탭의 고정·알림 끄기·나가기 (앱 academy_chat_tab_page.dart 의 _updateSetting · _leaveRoom ·
// _onRoomsChanged). 먼저 화면에 반영하고 실패하면 되돌린다.
//
// 방 목록 응답에는 고정·알림 끔 값이 아직 없어, 로컬 값(overrides)을 서버가 그 값을 보내 줄 때까지 유지한다.
// 웹은 채팅방이 별도 경로라 탭 화면이 다시 만들어지므로, 앱처럼 들어갔다 나와도 표시가 남도록
// overrides 를 react-query 캐시에 둔다.
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  leaveAcademyChatRoom,
  updateAcademyChatRoomSettings,
  type AcademyChatRoomSummary,
} from "@/lib/api/academyChat";
import { apiErrorMessage } from "@/lib/api/client";
import { academyChatKeys } from "./useAcademyChatRoom";

type SettingKind = "pin" | "mute";
type BoolById = Readonly<Record<number, boolean>>;

/** 서버 값 대신 보여 줄 고정·알림 끔 값(낙관적 반영) */
interface RoomOverrides {
  pin: BoolById;
  mute: BoolById;
}

const EMPTY_OVERRIDES: RoomOverrides = { pin: {}, mute: {} };
const OVERRIDES_KEY = ["academyChatRoomOverrides"] as const;
const OVERRIDES_QUERY_OPTIONS = { staleTime: Infinity, gcTime: Infinity, retry: false } as const;

function withValue(map: BoolById, roomId: number, value: boolean | undefined): BoolById {
  const { [roomId]: _removed, ...rest } = map;
  return value === undefined ? rest : { ...rest, [roomId]: value };
}

const withOverride = (
  overrides: RoomOverrides,
  kind: SettingKind,
  roomId: number,
  value: boolean | undefined,
): RoomOverrides => ({ ...overrides, [kind]: withValue(overrides[kind], roomId, value) });

/** 서버가 그 값을 보내 준 방의 로컬 값만 버린다. */
function withoutSynced(
  overrides: RoomOverrides,
  syncedIds: readonly number[],
  serverRooms: ReadonlyMap<number, AcademyChatRoomSummary>,
): RoomOverrides {
  return syncedIds.reduce<RoomOverrides>((current, id) => {
    const room = serverRooms.get(id);
    const pinDropped = room?.isPinned != null ? withOverride(current, "pin", id, undefined) : current;
    return room?.isMuted != null ? withOverride(pinDropped, "mute", id, undefined) : pinDropped;
  }, overrides);
}

const overriddenIds = (overrides: RoomOverrides): number[] =>
  [...Object.keys(overrides.pin), ...Object.keys(overrides.mute)].map(Number);

interface UseAcademyChatRoomActionsOptions {
  roomsQuery: UseQueryResult<AcademyChatRoomSummary[]>;
  /** 조회 조건이 바뀌면 달라지는 값. 새 조건의 목록은 그때부터 조회한 것으로 본다. */
  queryId: string;
  /** 나가기 확인 다이얼로그. `나가기`를 누르면 true */
  confirmLeave: () => Promise<boolean>;
  /** 열린 스와이프를 닫는다. */
  closeSwipe: () => void;
}

export interface AcademyChatRoomActions {
  isPinned: (room: AcademyChatRoomSummary) => boolean;
  isMuted: (room: AcademyChatRoomSummary) => boolean;
  /** 나가기를 요청 중이거나 마친 방. 목록에서 숨긴다. */
  hiddenRoomIds: ReadonlySet<number>;
  toggleMute: (room: AcademyChatRoomSummary) => Promise<void>;
  togglePin: (room: AcademyChatRoomSummary) => Promise<void>;
  leaveRoom: (room: AcademyChatRoomSummary) => Promise<void>;
}

export function useAcademyChatRoomActions(options: UseAcademyChatRoomActionsOptions): AcademyChatRoomActions {
  const { roomsQuery, queryId, confirmLeave, closeSwipe } = options;
  const queryClient = useQueryClient();
  const { data: overrides } = useQuery({
    queryKey: OVERRIDES_KEY,
    queryFn: () => queryClient.getQueryData<RoomOverrides>(OVERRIDES_KEY) ?? EMPTY_OVERRIDES,
    initialData: EMPTY_OVERRIDES,
    ...OVERRIDES_QUERY_OPTIONS,
  });
  const [hiddenRoomIds, setHiddenRoomIds] = useState<ReadonlySet<number>>(new Set());
  /** 설정·나가기 요청 중인 방. 같은 방에 요청을 겹쳐 보내지 않는다. */
  const busyRoomIds = useRef(new Set<number>());
  /**
   * 로컬 변경 순번. 방별로 요청이 끝난 순번(changedAt)과 지금 목록을 조회하기 시작한 순번(fetchSeq)을
   * 비교해, 변경 뒤에 조회한 목록만 로컬 값을 덮게 한다.
   */
  const changeSeq = useRef(0);
  const fetchSeq = useRef(0);
  const changedAt = useRef<Map<number, number> | null>(null);
  // 이전에 남겨 둔 로컬 값은 이 화면이 처음 받는 목록부터 서버 값과 맞춰 볼 수 있다.
  changedAt.current ??= new Map(overriddenIds(overrides).map((id) => [id, 0]));

  const setOverride = useCallback(
    (kind: SettingKind, roomId: number, value: boolean | undefined) => {
      queryClient.setQueryData<RoomOverrides>(OVERRIDES_KEY, (current) =>
        withOverride(current ?? EMPTY_OVERRIDES, kind, roomId, value),
      );
    },
    [queryClient],
  );

  const unhide = useCallback((roomIds: readonly number[]) => {
    setHiddenRoomIds((current) => new Set([...current].filter((id) => !roomIds.includes(id))));
  }, []);

  const markChanged = (roomId: number) => {
    changeSeq.current += 1;
    changedAt.current?.set(roomId, changeSeq.current);
    busyRoomIds.current.delete(roomId);
  };

  const { data: rooms, isFetching, isError } = roomsQuery;

  // 서버 목록이 새로 오면, 요청 중이 아니고 조회 전에 끝난 로컬 변경을 버린다.
  useEffect(() => {
    if (isFetching) {
      fetchSeq.current = changeSeq.current;
      return;
    }
    const changes = changedAt.current;
    if (rooms === undefined || isError || changes === null) return;
    const synced = [...changes.entries()]
      .filter(([id, seq]) => !busyRoomIds.current.has(id) && seq <= fetchSeq.current)
      .map(([id]) => id);
    if (synced.length === 0) return;

    const serverRooms = new Map(rooms.map((room) => [room.id, room]));
    const current = queryClient.getQueryData<RoomOverrides>(OVERRIDES_KEY) ?? EMPTY_OVERRIDES;
    const next = withoutSynced(current, synced, serverRooms);
    queryClient.setQueryData<RoomOverrides>(OVERRIDES_KEY, next);
    unhide(synced);
    for (const id of synced) {
      if (!(id in next.pin) && !(id in next.mute)) changes.delete(id);
    }
  }, [isFetching, rooms, isError, queryId, queryClient, unhide]);

  const isPinned = (room: AcademyChatRoomSummary): boolean => overrides.pin[room.id] ?? room.isPinned ?? false;
  const isMuted = (room: AcademyChatRoomSummary): boolean => overrides.mute[room.id] ?? room.isMuted ?? false;

  /** 고정·알림 끔을 먼저 화면에 반영하고, 실패하면 되돌린다. */
  const updateSetting = async (
    room: AcademyChatRoomSummary,
    kind: SettingKind,
    value: boolean,
    fallback: string,
  ): Promise<void> => {
    closeSwipe();
    if (busyRoomIds.current.has(room.id)) return;
    busyRoomIds.current.add(room.id);
    const previous = overrides[kind][room.id];
    setOverride(kind, room.id, value);
    try {
      await updateAcademyChatRoomSettings(room.id, kind === "pin" ? { isPinned: value } : { isMuted: value });
    } catch (error) {
      setOverride(kind, room.id, previous);
      toast.error(apiErrorMessage(error, fallback));
    } finally {
      markChanged(room.id);
    }
  };

  const toggleMute = (room: AcademyChatRoomSummary) =>
    updateSetting(room, "mute", !isMuted(room), "알림 설정을 바꾸지 못했어요.");

  const togglePin = (room: AcademyChatRoomSummary) =>
    updateSetting(room, "pin", !isPinned(room), "고정 설정을 바꾸지 못했어요.");

  const leaveRoom = async (room: AcademyChatRoomSummary): Promise<void> => {
    closeSwipe();
    if (busyRoomIds.current.has(room.id)) return;
    const confirmed = await confirmLeave();
    if (!confirmed) return;
    // 다이얼로그가 떠 있는 동안 다른 요청이 시작됐을 수 있다.
    if (busyRoomIds.current.has(room.id)) {
      toast("설정을 바꾸는 중이에요. 잠시 후 다시 시도해 주세요.");
      return;
    }
    busyRoomIds.current.add(room.id);
    setHiddenRoomIds((current) => new Set([...current, room.id]));
    try {
      await leaveAcademyChatRoom(room.id);
      markChanged(room.id);
      void queryClient.invalidateQueries({ queryKey: academyChatKeys.rooms });
    } catch (error) {
      unhide([room.id]);
      markChanged(room.id);
      toast.error(apiErrorMessage(error, "채팅방에서 나가지 못했어요."));
    }
  };

  return { isPinned, isMuted, hiddenRoomIds, toggleMute, togglePin, leaveRoom };
}
